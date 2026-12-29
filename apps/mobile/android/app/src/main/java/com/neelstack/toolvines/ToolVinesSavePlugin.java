package com.neelstack.toolvines;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.OutputStream;
import java.util.Set;
import java.util.HashSet;
import java.util.Arrays;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

@CapacitorPlugin(name = "ToolVinesSave")
public class ToolVinesSavePlugin extends Plugin {
    private final AtomicBoolean saving = new AtomicBoolean(false);
    private static final long MAX_BYTES = 60L * 1024 * 1024;
    private static final Set<String> MIMES = new HashSet<>(Arrays.asList("application/pdf", "image/jpeg", "image/png", "image/webp", "text/plain",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"));
    /** Letters of any script, so a Hindi file name survives. No slashes and no leading dot. */
    private static final String NAME = "[\\p{L}\\p{N}][\\p{L}\\p{M}\\p{N} ()_-]{0,90}\\.(pdf|jpg|png|webp|txt|docx)";

    private File validatedSource(PluginCall call) throws Exception {
        String path = call.getString("path");
        String name = call.getString("filename");
        String mime = call.getString("mime");
        if (path == null || name == null || mime == null || !MIMES.contains(mime) ||
            !name.matches(NAME) ||
            !path.matches("toolvines-exports/[a-f0-9-]{36}/" + NAME) ||
            !path.endsWith("/" + name)) throw new IllegalArgumentException();
        File root = new File(getContext().getCacheDir(), "toolvines-exports").getCanonicalFile();
        File source = new File(getContext().getCacheDir(), path).getCanonicalFile();
        if (!source.getPath().startsWith(root.getPath() + File.separator) || !source.isFile() ||
            source.length() <= 0 || source.length() > MAX_BYTES) throw new IllegalArgumentException();
        return source;
    }

    @PluginMethod
    public void save(PluginCall call) {
        if (!saving.compareAndSet(false,true)) { call.reject("Save already in progress"); return; }
        try {
            validatedSource(call);
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType(call.getString("mime"));
            intent.putExtra(Intent.EXTRA_TITLE, call.getString("filename"));
            startActivityForResult(call, intent, "onSaveResult");
        } catch (Exception ex) {
            saving.set(false);
            call.reject("Unable to open destination");
        }
    }

    @ActivityCallback
    private void onSaveResult(PluginCall call, ActivityResult result) {
        if (call == null) { saving.set(false); return; }
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            saving.set(false);
            call.reject("Cancelled");
            return;
        }
        Uri uri = result.getData().getData();
        if (uri == null || !"content".equals(uri.getScheme())) { saving.set(false); call.reject("Invalid destination"); return; }
        AtomicBoolean complete = new AtomicBoolean(false);
        CancellationSignal signal = new CancellationSignal();
        AtomicReference<ParcelFileDescriptor> descriptor = new AtomicReference<>();
        Handler handler = new Handler(Looper.getMainLooper());
        Runnable timeout = () -> {
            if (complete.compareAndSet(false,true)) {
                call.reject("Save timed out; destination may contain partial data");
                Thread cancel = new Thread(() -> {
                    try { signal.cancel(); } catch (Exception ignored) {}
                    ParcelFileDescriptor fd = descriptor.get();
                    if (fd != null) try { fd.close(); } catch (Exception ignored) {}
                }, "toolvines-save-cancel");
                cancel.setDaemon(true);
                cancel.start();
            }
        };
        handler.postDelayed(timeout,60_000);
        Thread worker = new Thread(() -> {
            try {
                File source = validatedSource(call);
                long expected = source.length();
                ParcelFileDescriptor fd = getContext().getContentResolver().openFileDescriptor(uri,"w",signal);
                if (fd == null) throw new IllegalStateException();
                descriptor.set(fd);
                try (FileInputStream input = new FileInputStream(source);
                     OutputStream out = new ParcelFileDescriptor.AutoCloseOutputStream(fd)) {
                    byte[] buffer = new byte[64 * 1024];
                    long total = 0;
                    int n;
                    while ((n = input.read(buffer)) != -1) {
                        total += n;
                        if (total > MAX_BYTES || complete.get()) throw new IllegalStateException();
                        out.write(buffer,0,n);
                    }
                    out.flush();
                    if (total != expected) throw new IllegalStateException();
                }
                if (complete.compareAndSet(false,true)) call.resolve();
            } catch (Exception ex) {
                if (complete.compareAndSet(false,true)) call.reject("Unable to save complete copy; destination may contain partial data");
            } finally { handler.removeCallbacks(timeout); saving.set(false); }
        },"toolvines-save");
        worker.setDaemon(true);
        worker.start();
    }
}
