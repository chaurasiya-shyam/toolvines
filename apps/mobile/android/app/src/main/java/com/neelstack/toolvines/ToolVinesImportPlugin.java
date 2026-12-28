package com.neelstack.toolvines;

import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/** Reads only a content URI passed to this activity via an explicit Android share/open action. */
@CapacitorPlugin(name = "ToolVinesImport")
public class ToolVinesImportPlugin extends Plugin {
    private static final int MAX = 8 * 1024 * 1024;
    private Intent consumed;
    private Intent pendingIntent() {
        Intent intent = getActivity().getIntent();
        if (intent == null || intent == consumed) return null;
        String action = intent.getAction();
        return Intent.ACTION_VIEW.equals(action) || Intent.ACTION_SEND.equals(action) ? intent : null;
    }
    @PluginMethod
    public void pending(PluginCall call) {
        JSObject data = new JSObject();
        data.put("pending", pendingIntent() != null);
        call.resolve(data);
    }
    @PluginMethod
    public void read(PluginCall call) {
        Intent intent = pendingIntent();
        if (intent == null) { call.reject("No shared file"); return; }
        consumed = intent;
        try {
            Uri uri = Intent.ACTION_VIEW.equals(intent.getAction()) ? intent.getData() : intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (uri == null || !"content".equals(uri.getScheme())) throw new IllegalArgumentException();
            String mime = getContext().getContentResolver().getType(uri);
            if (mime == null) mime = intent.getType();
            if (!"application/pdf".equals(mime) && !"image/jpeg".equals(mime) && !"image/png".equals(mime) && !"image/webp".equals(mime))
                throw new IllegalArgumentException();
            try (InputStream input = getContext().getContentResolver().openInputStream(uri);
                 ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                if (input == null) throw new IllegalArgumentException();
                byte[] buffer = new byte[64 * 1024];
                int n, total = 0;
                while ((n = input.read(buffer)) != -1) {
                    total += n;
                    if (total > MAX) throw new IllegalArgumentException();
                    output.write(buffer, 0, n);
                }
                if (total == 0) throw new IllegalArgumentException();
                JSObject data = new JSObject();
                data.put("mime", mime);
                data.put("data", Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP));
                call.resolve(data);
            }
        } catch (Exception e) { call.reject("Unsupported or oversized shared file"); }
    }
    @PluginMethod
    public void discard(PluginCall call) {
        consumed = pendingIntent();
        call.resolve();
    }
}
