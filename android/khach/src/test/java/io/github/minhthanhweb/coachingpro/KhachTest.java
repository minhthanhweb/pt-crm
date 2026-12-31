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
    @org.junit.After public void quiet() { Buzz.stop(app); }

    @Test public void steps() throws Exception {
        java.time.ZoneId z = java.time.ZoneId.systemDefault(); long d = java.time.LocalDate.of(2026, 12, 30).atStartOfDay(z).toInstant().toEpochMilli(), h = 3600000;
        java.util.Map<String, Long> all = new java.util.TreeMap<>(); all.put("2026-12-29", 4000L); all.put("2026-12-30", 9000L);
        java.util.List<Steps.Rec> r = new java.util.ArrayList<>();
        r.add(new Steps.Rec("com.xiaomi.wearable", d + 8 * h, d + 10 * h, 1000)); r.add(new Steps.Rec("com.xiaomi.wearable", d + 7 * h, d + 9 * h, 2000));     // chồng 1 giờ: chỉ tính nửa sau
        org.json.JSONObject o = new org.json.JSONObject(Steps.json(all, r));
        assertEquals(2500, o.getJSONObject("days").getInt("2026-12-30")); assertEquals("Mi Fitness", o.getJSONObject("src").getString("2026-12-30"));
        assertEquals(4000, o.getJSONObject("days").getInt("2026-12-29")); assertEquals("", o.getJSONObject("src").getString("2026-12-29"));
    }

    @Test public void sleep() throws Exception {
        java.time.LocalDate d = java.time.LocalDate.of(2026, 12, 30); long t = d.atStartOfDay(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli(), h = 3600000; String mi = "com.xiaomi.wearable", op = "com.heytap.health";
        java.util.List<Sleep.Rec> r = new java.util.ArrayList<>();
        r.add(new Sleep.Rec(mi, t + 4 * h, t + 7 * h, 3 * h)); r.add(new Sleep.Rec(mi, t - h, t + 3 * h, 4 * h - h / 2));      // tỉnh 1 giờ giữa đêm: gộp một đêm
        r.add(new Sleep.Rec(mi, t - h, t + 3 * h, 4 * h - h / 2)); r.add(new Sleep.Rec(mi, t + 13 * h, t + 14 * h, h));          // bản ghi trùng: bỏ, ngủ trưa: cộng thêm 1 giờ
        r.add(new Sleep.Rec(op, t - 2 * h, t + 8 * h, 10 * h)); r.add(new Sleep.Rec(op, t - 25 * h, t - 18 * h, 7 * h));         // có vòng tay thì bỏ nguồn khác; hôm trước chỉ có nguồn khác
        r.add(new Sleep.Rec(mi, t - 7 * 24 * h, t - 7 * 24 * h + 7 * h, 7 * h));                                               // quá 7 ngày
        org.json.JSONObject o = new org.json.JSONObject(Sleep.json(r, d.minusDays(6))), n = o.getJSONObject("days");
        assertEquals(450, n.getInt("2026-12-30")); assertEquals("Mi Fitness", o.getJSONObject("src").getString("2026-12-30"));
        assertEquals(420, n.getInt("2026-12-29")); assertEquals("", o.getJSONObject("src").getString("2026-12-29")); assertEquals(2, n.length());
    }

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
        // Bấm logo: hỏi lại; Ở lại thì giữ plan, Đăng xuất thì quên link, xóa số trên widget, mở lại app vẫn ở màn dán
        WebView w = web((android.view.ViewGroup) a.getWindow().getDecorView()); Object js = Shadows.shadowOf(w).getJavascriptInterface("PTKhach");
        java.lang.reflect.Method out = js.getClass().getDeclaredMethod("logout", boolean.class); out.setAccessible(true);
        SharedPreferences p = app.getSharedPreferences("khach", 0);
        WidgetData.save(app, "{\"k\":[100,2000],\"p\":[1,2],\"c\":[1,2],\"f\":[1,2]}", java.util.Calendar.getInstance()); assertNotNull(WidgetData.load(app, java.util.Calendar.getInstance()));
        out.invoke(js, true); ui(); android.app.AlertDialog d = (android.app.AlertDialog) org.robolectric.shadows.ShadowDialog.getLatestDialog();
        assertEquals("Log out", d.getButton(-1).getText().toString()); d.getButton(-2).performClick(); ui(); assertEquals(P, p.getString("link", null)); assertNull(a.findViewById(R.id.k_paste));
        out.invoke(js, false); ui(); d = (android.app.AlertDialog) org.robolectric.shadows.ShadowDialog.getLatestDialog(); assertEquals("Đăng xuất", d.getButton(-1).getText().toString()); shot(d.getWindow().getDecorView(), n + "-dang-xuat");
        d.getButton(-1).performClick(); ui(); assertNull(p.getString("link", null)); assertNotNull(a.findViewById(R.id.k_paste)); assertEquals("about:blank", Shadows.shadowOf(w).getLastLoadedUrl());
        assertNull(WidgetData.load(app, java.util.Calendar.getInstance()));
        assertNotNull(Robolectric.buildActivity(MainActivity.class).setup().get().findViewById(R.id.k_paste));
        a.findViewById(R.id.k_paste).performClick(); assertEquals(P, p.getString("link", null)); assertEquals(P, Shadows.shadowOf(w).getLastLoadedUrl());
    }
    static void ui() { Shadows.shadowOf(android.os.Looper.getMainLooper()).idle(); }
    @Test public void flowLight() throws Exception { flow("sang"); }
    @Test @Config(qualifiers = "w800dp-h360dp-land-night-xhdpi") public void flowDark() throws Exception { flow("toi"); }

    View widget(java.util.Calendar now, String n) throws Exception {
        View v = WidgetData.eaten(app, WidgetData.load(app, now), now).apply(app, new android.widget.FrameLayout(app));
        int W = 2 * 146;      // cỡ nhỏ thường gặp của ô 2x2
        v.measure(View.MeasureSpec.makeMeasureSpec(W, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(W, View.MeasureSpec.EXACTLY)); v.layout(0, 0, W, W);
        shot(v, "widget-" + n);
        TextView cuoi = v.findViewById(R.id.w_c2); assertTrue("bị cắt chữ", v.findViewById(R.id.w_full).getVisibility() == View.GONE || cuoi.getHeight() >= cuoi.getLineHeight()); return v;
    }
    static String t(View v, int id) { return ((TextView) v.findViewById(id)).getText().toString(); }
    void widgets(String n) throws Exception {
        java.util.Calendar now = java.util.Calendar.getInstance(), mai = (java.util.Calendar) now.clone(); mai.add(java.util.Calendar.DATE, 1);
        assertEquals(View.VISIBLE, widget(now, n + "-trong").findViewById(R.id.w_empty).getVisibility());
        WidgetData.save(app, "{\"lang\":\"vi\",\"k\":[1104,3486],\"p\":[34,213],\"c\":[98,479],\"f\":[61,82]}", now);
        View v = widget(now, n);
        assertEquals("1.104", t(v, R.id.w_kcal)); assertEquals("Còn 2.382 kcal", t(v, R.id.w_left)); assertEquals("34", t(v, R.id.w_p)); assertEquals("/ 479g", t(v, R.id.w_c2));
        v = widget(mai, n + "-mai"); assertEquals("0", t(v, R.id.w_kcal)); assertEquals("Còn 3.486 kcal", t(v, R.id.w_left)); assertEquals("0", t(v, R.id.w_f)); assertEquals(View.GONE, v.findViewById(R.id.w_st).getVisibility());
        WidgetData.save(app, "{\"lang\":\"vi\",\"k\":[1104,3486],\"p\":[134,213],\"c\":[198,479],\"f\":[61,82],\"s\":12480}", now);
        v = widget(now, n + "-buoc"); assertEquals("12.480 bước", t(v, R.id.w_steps)); TextView b = v.findViewById(R.id.w_steps); int[] y = new int[2]; android.graphics.Rect r = new android.graphics.Rect(0, 0, b.getWidth(), b.getHeight()); ((android.view.ViewGroup) v).offsetDescendantRectToMyCoords(b, r);
        assertTrue("bị cắt chữ " + r, r.bottom <= 2 * 146 && b.getHeight() >= b.getLineHeight() - 2);
        v = widget(mai, n + "-buoc-mai"); assertEquals("0 bước", t(v, R.id.w_steps));
        WidgetData.save(app, "{\"lang\":\"en\",\"k\":[3600,3486],\"p\":[213,213],\"c\":[500,479],\"f\":[90,82]}", now);
        v = widget(now, n + "-du"); assertEquals("114 kcal over", t(v, R.id.w_over)); assertEquals(View.GONE, v.findViewById(R.id.w_left).getVisibility());
        WidgetData.save(app, "", now); assertNull(WidgetData.load(app, now));
    }
    @Test public void widgetLight() throws Exception { widgets("sang"); }
    @Test @Config(qualifiers = "w400dp-h800dp-night-xhdpi") public void widgetDark() throws Exception { widgets("toi"); }

    @Test public void buzzInApp() throws Exception {
        app.getSharedPreferences("khach", 0).edit().putString("link", P).commit();
        MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get();
        org.robolectric.shadows.ShadowVibrator v = Shadows.shadowOf(app.getSystemService(android.os.Vibrator.class));
        NotificationManager nm = app.getSystemService(NotificationManager.class);
        View bar = a.findViewById(R.id.ring); assertEquals(View.GONE, bar.getVisibility());
        for (int k = 0; k < 2; k++) {
            TimerBar.ring(app, true); Shadows.shadowOf(android.os.Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(3100));
            assertTrue(v.isVibrating()); assertEquals(View.VISIBLE, bar.getVisibility()); assertEquals("Hết giờ nghỉ  0:03", t(bar, R.id.ring_text)); assertEquals(1, nm.getActiveNotifications().length);
            if (k == 0) { shot(a.getWindow().getDecorView(), "dang-rung"); a.findViewById(R.id.ring_stop).performClick(); }
            else a.dispatchTouchEvent(android.view.MotionEvent.obtain(0, 0, android.view.MotionEvent.ACTION_DOWN, 5, 5, 0));
            Shadows.shadowOf(android.os.Looper.getMainLooper()).idle();
            assertTrue(v.isCancelled()); assertEquals(View.GONE, bar.getVisibility()); assertEquals(0, nm.getActiveNotifications().length);
        }
    }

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
