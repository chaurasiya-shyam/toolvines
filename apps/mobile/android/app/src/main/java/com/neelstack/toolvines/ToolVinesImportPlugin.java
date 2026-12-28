package com.neelstack.toolvines;

import android.content.Intent;
import android.net.Uri;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

/** Reads only a content URI passed to this activity via an explicit Android share/open action. */
@CapacitorPlugin(name = "ToolVinesImport")
public class ToolVinesImportPlugin extends Plugin {
    private static final int MAX = 8 * 1024 * 1024;
    private Intent consumed;
    private final AtomicBoolean reading = new AtomicBoolean(false);
    private Intent pendingIntent() {
        Intent intent = getActivity().getIntent();
        if (intent == null || intent == consumed) return null;
        String action = intent.getAction();
        return Intent.ACTION_VIEW.equals(action) || Intent.ACTION_SEND.equals(action) ? intent : null;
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
        handler.postDelayed(timeout, 20_000);
        Thread worker = new Thread(() -> {
            try {
                Uri uri = Intent.ACTION_VIEW.equals(intent.getAction()) ? intent.getData() : intent.getParcelableExtra(Intent.EXTRA_STREAM);
                if (uri == null || !"content".equals(uri.getScheme())) throw new IllegalArgumentException();
                // Another app must not make us read our own private provider files on its behalf.
                if ((getContext().getPackageName() + ".fileprovider").equals(uri.getAuthority())) throw new IllegalArgumentException();
                String mime = intent.getType();
                if (mime == null) mime = getContext().getContentResolver().getType(uri);
                if (!"application/pdf".equals(mime) && !"image/jpeg".equals(mime) && !"image/png".equals(mime) && !"image/webp".equals(mime))
                    throw new IllegalArgumentException();
                ParcelFileDescriptor fd = getContext().getContentResolver().openFileDescriptor(uri,"r",signal);
                if (fd == null) throw new IllegalArgumentException();
                descriptor.set(fd);
                try (InputStream input = new ParcelFileDescriptor.AutoCloseInputStream(fd);
                     ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                    byte[] buffer = new byte[64 * 1024];
                    int n, total = 0;
                    while ((n = input.read(buffer)) != -1) {
                        total += n;
                        if (total > MAX || complete.get()) throw new IllegalArgumentException();
                        output.write(buffer, 0, n);
                    }
                    if (total == 0) throw new IllegalArgumentException();
                    JSObject data = new JSObject();
                    data.put("mime", mime);
                    data.put("data", Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP));
                    if (complete.compareAndSet(false,true)) call.resolve(data);
                }
            } catch (Exception e) { if (complete.compareAndSet(false,true)) call.reject("Unsupported or oversized shared file"); }
            finally { handler.removeCallbacks(timeout); reading.set(false); }
        },"toolvines-import");
        worker.setDaemon(true);
        worker.start();
    }
    @PluginMethod
    public void discard(PluginCall call) {
        consumed = pendingIntent();
        call.resolve();
    }
}
