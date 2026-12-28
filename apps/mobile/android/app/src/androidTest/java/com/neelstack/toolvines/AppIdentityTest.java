package com.neelstack.toolvines;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class AppIdentityTest {
    @Test
    public void appIdentityAndBackup() {
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        assertEquals("com.neelstack.toolvines", context.getPackageName());
        assertFalse((context.getApplicationInfo().flags & ApplicationInfo.FLAG_ALLOW_BACKUP) != 0);
    }
}
