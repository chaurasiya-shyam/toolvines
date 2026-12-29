package com.neelstack.toolvines;

import android.os.Bundle;
import android.content.Intent;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ToolVinesSavePlugin.class);
        registerPlugin(ToolVinesImportPlugin.class);
        registerPlugin(ToolVinesCapturePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
    }
}
