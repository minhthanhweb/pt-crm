package io.github.minhthanhweb.coachingpro;

import static org.junit.Assert.*;

import android.app.Application;
import android.app.NotificationManager;
import android.content.*;
import android.graphics.*;
import android.view.View;
import android.webkit.WebView;
import android.widget.TextView;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.*;

import java.io.*;

@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = 35, qualifiers = "w400dp-h800dp-xhdpi")
public class KhachTest {
    static final String K = "DEMOlanXk9pQ2rT7vW4y", P = PlanLink.PAGE + "?k=" + K;
    final Application app = RuntimeEnvironment.getApplication();

    @Test public void link() {
        assertEquals(P, PlanLink.parse("https://minhthanhweb.github.io/pt-crm/client.html#" + K));
        assertEquals(P + "&lang=en&pal=hp", PlanLink.parse("Plan của em nè https://minhthanhweb.github.io/pt-crm/client.html?lang=en&pal=hp#" + K + "\nmở thử nhé"));
        assertEquals(P, PlanLink.parse(P)); assertEquals(P, PlanLink.parse(" " + K + " "));
        assertEquals(P, PlanLink.parse("https://evil.test/client.html#" + K));          // luôn mở trang của mình
        for (String s : new String[]{null, "", "xin chào", "https://minhthanhweb.github.io/pt-crm/", "https://minhthanhweb.github.io/pt-crm/client.html"}) assertNull(s, PlanLink.parse(s));
    }

    void shot(View v, String n) throws Exception {
        Bitmap b = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888); v.draw(new Canvas(b));
        new File("build/shot").mkdirs(); try (FileOutputStream o = new FileOutputStream("build/shot/" + n + ".png")) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }
    static WebView web(android.view.ViewGroup g) { for (int i = 0; i < g.getChildCount(); i++) { View c = g.getChildAt(i); if (c instanceof WebView) return (WebView) c; if (c instanceof android.view.ViewGroup) { WebView w = web((android.view.ViewGroup) c); if (w != null) return w; } } return null; }

    void flow(String n) throws Exception {
        MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get();
        View paste = a.findViewById(R.id.k_paste); assertNotNull(paste);
        shot(a.getWindow().getDecorView(), n + "-1");
        ClipboardManager cb = a.getSystemService(ClipboardManager.class);
        paste.performClick(); assertEquals(a.getString(R.string.k_empty), ((TextView) a.findViewById(R.id.k_err)).getText().toString());
        cb.setPrimaryClip(ClipData.newPlainText("", "chào bạn")); paste.performClick();
        assertEquals(a.getString(R.string.k_bad), ((TextView) a.findViewById(R.id.k_err)).getText().toString());
        Shadows.shadowOf(android.os.Looper.getMainLooper()).idle(); shot(a.getWindow().getDecorView(), n + "-2");
        cb.setPrimaryClip(ClipData.newPlainText("", "Link nè: https://minhthanhweb.github.io/pt-crm/client.html#" + K)); paste.performClick();
        assertNull(a.findViewById(R.id.k_paste));
        assertEquals(P, Shadows.shadowOf(web((android.view.ViewGroup) a.getWindow().getDecorView())).getLastLoadedUrl());
        // Lần sau mở thẳng plan; giữ icon > Đổi link thì hiện lại màn dán, Quay lại thì về plan
        org.robolectric.android.controller.ActivityController<MainActivity> c = Robolectric.buildActivity(MainActivity.class).setup(); a = c.get();
        assertNull(a.findViewById(R.id.k_paste));
        assertEquals(P, Shadows.shadowOf(web((android.view.ViewGroup) a.getWindow().getDecorView())).getLastLoadedUrl());
        c.newIntent(new Intent("link")); assertNotNull(a.findViewById(R.id.k_paste));
        a.onBackPressed(); assertNull(a.findViewById(R.id.k_paste));
    }
    @Test public void flowLight() throws Exception { flow("sang"); }
    @Test @Config(qualifiers = "w800dp-h360dp-land-night-xhdpi") public void flowDark() throws Exception { flow("toi"); }

    @Test public void notifies() {
        NotificationManager nm = app.getSystemService(NotificationManager.class); long now = System.currentTimeMillis();
        TimerBar.show(app, "{\"at\":" + now + ",\"sw\":-1,\"cd\":90000,\"vib\":false,\"lang\":\"vi\"}");
        assertEquals(1, nm.getActiveNotifications().length);
        assertEquals("Đang nghỉ", nm.getActiveNotifications()[0].getNotification().extras.getString("android.title"));
        // Không còn đồng hồ nổi, kể cả khi máy đã cho quyền từ bản 1.0; thông báo đủ điều kiện lên thanh của máy
        org.robolectric.shadows.ShadowSettings.setCanDrawOverlays(true); Shadows.shadowOf(android.os.Looper.getMainLooper()).idle();
        assertEquals(0, android.view.inspector.WindowInspector.getGlobalWindowViews().size());
        android.app.Notification n = nm.getActiveNotifications()[0].getNotification();
        assertTrue(n.extras.getBoolean("android.requestPromotedOngoing")); assertTrue(n.extras.getBoolean("android.chronometerCountDown"));
        assertTrue((n.flags & android.app.Notification.FLAG_ONGOING_EVENT) != 0); assertFalse(n.extras.getBoolean("android.colorized"));
        TimerBar.action(app, "done", now + 90000);
        assertEquals("Hết giờ nghỉ", nm.getActiveNotifications()[0].getNotification().extras.getString("android.title"));
    }
}
