package com.neelstack.toolvines;

import android.app.Activity;
import android.content.Intent;
import android.content.ClipData;
import android.net.Uri;
import android.provider.MediaStore;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

/** User-chosen camera capture; the page deletes the temporary private file after reading it. */
@CapacitorPlugin(name = "ToolVinesCapture")
public class ToolVinesCapturePlugin extends Plugin {
    private static final int MAX = 50 * 1024 * 1024;
    private File pending;

    @PluginMethod
    public void capture(PluginCall call) {
        if (pending != null) { call.reject("Capture already active"); return; }
        try {
            File folder = new File(getContext().getCacheDir(), "toolvines-capture");
            if (!folder.isDirectory() && !folder.mkdirs()) throw new IllegalStateException();
            // Only this dedicated directory contains camera intermediates.
            File[] stale = folder.listFiles();
            if (stale != null) for (File file : stale) file.delete();
            pending = File.createTempFile("capture-", ".jpg", folder);
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", pending);
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, uri);
            intent.setClipData(ClipData.newRawUri("ToolVines camera", uri));
            intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(call, intent, "onCaptureResult");
        } catch (Exception ex) {
            clean();
            call.reject("Camera unavailable");
        }
    }

    @ActivityCallback
    private void onCaptureResult(PluginCall call, ActivityResult result) {
        if (call == null) { clean(); return; }
        try {
            if (result.getResultCode() != Activity.RESULT_OK || pending == null || !pending.isFile() ||
                pending.length() <= 0 || pending.length() > MAX) throw new IllegalArgumentException();
            // The page reads the photo from this private file, then calls clear().
            JSObject data = new JSObject();
            data.put("path", pending.getAbsolutePath());
            pending = null;
            call.resolve(data);
        } catch (Exception ex) { call.reject("Cancelled or unsupported capture"); }
        finally { clean(); }
    }

    private void clean() {
        if (pending != null) pending.delete();
        pending = null;
    }

    @PluginMethod
    public void clear(PluginCall call) {
        if (pending == null) {
            File folder = new File(getContext().getCacheDir(), "toolvines-capture");
            File[] files = folder.listFiles();
            if (files != null) for (File file : files) file.delete();
        }
        call.resolve();
    }
}
