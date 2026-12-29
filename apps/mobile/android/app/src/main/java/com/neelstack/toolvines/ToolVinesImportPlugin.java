package com.neelstack.toolvines;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

/** Reads only a content URI passed to this activity via an explicit Android share/open action. */
@CapacitorPlugin(name = "ToolVinesImport")
public class ToolVinesImportPlugin extends Plugin {
    private static final int MAX = 50 * 1024 * 1024;
    private static final String WORD = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    private static final Set<String> MIMES = new HashSet<>(Arrays.asList("application/pdf", "image/jpeg", "image/png", "image/webp", WORD));
    private Intent consumed;
    private final AtomicBoolean reading = new AtomicBoolean(false);
    /** The one private place a shared file is copied to. The page reads it once and then clears it. */
    private File copy() {
        return new File(new File(getContext().getCacheDir(), "toolvines-import"), "shared");
    }
    private String displayName(Uri uri) {
        try (Cursor cursor = getContext().getContentResolver().query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (cursor != null && cursor.moveToFirst() && !cursor.isNull(0)) return cursor.getString(0);
        } catch (Exception ignored) { /* A name is nice to have, not needed. */ }
        return "";
    }
    private static String typeFromName(String name) {
        String lower = name.toLowerCase(java.util.Locale.ROOT);
        if (lower.endsWith(".docx")) return WORD;
        if (lower.endsWith(".pdf")) return "application/pdf";
        return "";
    }
    private Intent pendingIntent() {
        Intent intent = getActivity().getIntent();
        if (intent == null || intent == consumed) return null;
        String action = intent.getAction();
        return Intent.ACTION_VIEW.equals(action) || Intent.ACTION_SEND.equals(action) ? intent : null;
    }
    /** Another app sent a file while this one was already open. */
    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        notifyListeners("file", new JSObject(), true);
    }
    @PluginMethod
    public void pending(PluginCall call) {
        JSObject data = new JSObject();
        data.put("pending", pendingIntent() != null && !reading.get());
        call.resolve(data);
    }
    @PluginMethod
    public void read(PluginCall call) {
        Intent intent = pendingIntent();
        if (intent == null || !reading.compareAndSet(false, true)) { call.reject("No shared file or import busy"); return; }
        consumed = intent;
        AtomicBoolean complete = new AtomicBoolean(false);
        CancellationSignal signal = new CancellationSignal();
        AtomicReference<ParcelFileDescriptor> descriptor = new AtomicReference<>();
        Handler handler = new Handler(Looper.getMainLooper());
        Runnable timeout = () -> {
            if (complete.compareAndSet(false, true)) {
                call.reject("Import timed out");
                // Content providers may block on cancellation too; never cancel on UI thread.
                Thread cancel = new Thread(() -> {
                    try { signal.cancel(); } catch (Exception ignored) {}
                    ParcelFileDescriptor fd = descriptor.get();
                    if (fd != null) try { fd.close(); } catch (Exception ignored) {}
                }, "toolvines-import-cancel");
                cancel.setDaemon(true);
                cancel.start();
            }
        };
        handler.postDelayed(timeout, 60_000);
        Thread worker = new Thread(() -> {
            try {
                Uri uri = Intent.ACTION_VIEW.equals(intent.getAction()) ? intent.getData() : intent.getParcelableExtra(Intent.EXTRA_STREAM);
                if (uri == null || !"content".equals(uri.getScheme())) throw new IllegalArgumentException();
                // Another app must not make us read our own private provider files on its behalf.
                if ((getContext().getPackageName() + ".fileprovider").equals(uri.getAuthority())) throw new IllegalArgumentException();
                String mime = intent.getType();
                if (mime == null) mime = getContext().getContentResolver().getType(uri);
                String name = displayName(uri);
                // Some chat apps send every document without its real type.
                if (!MIMES.contains(mime)) mime = typeFromName(name);
                if (!MIMES.contains(mime)) throw new IllegalArgumentException();
                File target = copy();
                File folder = target.getParentFile();
                if (folder == null || (!folder.isDirectory() && !folder.mkdirs())) throw new IllegalStateException();
                ParcelFileDescriptor fd = getContext().getContentResolver().openFileDescriptor(uri,"r",signal);
                if (fd == null) throw new IllegalArgumentException();
                descriptor.set(fd);
                try (InputStream input = new ParcelFileDescriptor.AutoCloseInputStream(fd);
                     OutputStream output = new FileOutputStream(target)) {
                    byte[] buffer = new byte[64 * 1024];
                    int n, total = 0;
                    while ((n = input.read(buffer)) != -1) {
                        total += n;
                        if (total > MAX || complete.get()) throw new IllegalArgumentException();
                        output.write(buffer, 0, n);
                    }
                    if (total == 0) throw new IllegalArgumentException();
                }
                JSObject data = new JSObject();
                data.put("mime", mime);
                data.put("name", name);
                data.put("path", target.getAbsolutePath());
                if (complete.compareAndSet(false,true)) call.resolve(data);
            } catch (Exception e) { copy().delete(); if (complete.compareAndSet(false,true)) call.reject("Unsupported or oversized shared file"); }
            finally { handler.removeCallbacks(timeout); reading.set(false); }
        },"toolvines-import");
        worker.setDaemon(true);
        worker.start();
    }
    @PluginMethod
    public void clear(PluginCall call) {
        copy().delete();
        call.resolve();
    }
}
