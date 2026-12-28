package com.neelstack.toolvines;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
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

@CapacitorPlugin(name = "ToolVinesSave")
public class ToolVinesSavePlugin extends Plugin {
    private static final long MAX_BYTES = 20L * 1024 * 1024;
    private static final Set<String> MIMES = new HashSet<>(Arrays.asList("application/pdf", "image/jpeg", "image/png", "image/webp", "text/plain"));

    private File validatedSource(PluginCall call) throws Exception {
        String path = call.getString("path");
        String name = call.getString("filename");
        String mime = call.getString("mime");
        if (path == null || name == null || mime == null || !MIMES.contains(mime) ||
            !name.matches("toolvines-[a-z0-9-]+\\.(pdf|jpg|png|webp|txt)") ||
            !path.matches("toolvines-exports/[a-f0-9-]{36}/toolvines-[a-z0-9-]+\\.(pdf|jpg|png|webp|txt)") ||
            !path.endsWith("/" + name)) throw new IllegalArgumentException();
        File root = new File(getContext().getCacheDir(), "toolvines-exports").getCanonicalFile();
        File source = new File(getContext().getCacheDir(), path).getCanonicalFile();
        if (!source.getPath().startsWith(root.getPath() + File.separator) || !source.isFile() ||
            source.length() <= 0 || source.length() > MAX_BYTES) throw new IllegalArgumentException();
        return source;
    }

    @PluginMethod
    public void save(PluginCall call) {
        try {
            validatedSource(call);
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType(call.getString("mime"));
            intent.putExtra(Intent.EXTRA_TITLE, call.getString("filename"));
            startActivityForResult(call, intent, "onSaveResult");
        } catch (Exception ex) {
            call.reject("Unable to open destination");
        }
    }

    @ActivityCallback
    private void onSaveResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.reject("Cancelled");
            return;
        }
        Uri uri = result.getData().getData();
        if (uri == null || !"content".equals(uri.getScheme())) { call.reject("Invalid destination"); return; }
        try {
            File source = validatedSource(call);
            try (FileInputStream input = new FileInputStream(source);
                 OutputStream out = getContext().getContentResolver().openOutputStream(uri, "w")) {
                if (out == null) throw new IllegalStateException();
                byte[] buffer = new byte[64 * 1024];
                long total = 0;
                int n;
                while ((n = input.read(buffer)) != -1) {
                    total += n;
                    if (total > MAX_BYTES) throw new IllegalStateException();
                    out.write(buffer, 0, n);
                }
                out.flush();
                if (total != source.length()) throw new IllegalStateException();
            }
            call.resolve();
        } catch (Exception ex) { call.reject("Unable to save complete copy"); }
    }
}
