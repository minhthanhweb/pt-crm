package io.github.minhthanhweb.coachingpro;

import static org.junit.Assert.*;

import android.app.Application;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.view.View;
import android.widget.TextView;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

import java.io.File;
import java.io.FileOutputStream;
import java.util.Calendar;
import java.util.Locale;

@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = 35, qualifiers = "w400dp-h800dp-xhdpi")
public class WidgetTest {
    final Application app = RuntimeEnvironment.getApplication();

    @org.junit.After public void quiet() { Buzz.stop(app); }

    static String ymd(int add) { Calendar c = Calendar.getInstance(); c.add(Calendar.DATE, add); return String.format(Locale.US, "%tF", c); }
    static String ses(String slot, String n, String b, String st) { return "{\"s\":\"" + slot + "\",\"n\":\"" + n + "\",\"b\":\"" + b + "\",\"st\":\"" + st + "\"}"; }
    static String data() {
        return "{\"from\":\"" + ymd(0) + "\",\"to\":\"" + ymd(13) + "\",\"lang\":\"vi\",\"alertDay\":\"" + ymd(0) + "\",\"alerts\":[\"Trần Văn Hùng: Gói còn 1 buổi\",\"Nguyễn Thị Lan: 1 check-in mới chưa xem\"],\"days\":{\"" + ymd(0) + "\":["
                + ses("06:00 - 07:00", "Nguyễn Thị Lan", "5/12", "done") + "," + ses("09:30 - 10:30", "Trần Văn Hùng", "", "absent") + ","
                + ses("17:00 - 18:00", "Lê Minh Anh", "3/24", "scheduled") + "," + ses("18:00 - 19:00", "Phạm Quốc Bảo", "8/12", "scheduled") + "],\""
                + ymd(1) + "\":[" + ses("06:00 - 07:00", "Đỗ Thu Hà", "1/12", "scheduled") + "]}}";
    }
    View draw(int layout, int w, int h, String file) throws Exception {
        Calendar now = Calendar.getInstance(); now.set(Calendar.HOUR_OF_DAY, 14); now.set(Calendar.MINUTE, 20);
        org.json.JSONObject d = WidgetData.load(app, now);
        View v = (layout == R.layout.w_small ? WidgetData.small(app, d, now) : WidgetData.list(app, d, now, layout == R.layout.w_large)).apply(app, new android.widget.FrameLayout(app));
        int W = w * 2, H = h * 2;
        v.measure(View.MeasureSpec.makeMeasureSpec(W, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(H, View.MeasureSpec.EXACTLY));
        v.layout(0, 0, W, H);
        Bitmap b = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888); v.draw(new Canvas(b));
        File f = new File("build/widget/" + file + ".png"); f.getParentFile().mkdirs();
        try (FileOutputStream o = new FileOutputStream(f)) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
        return v;
    }
    static String t(View v, int id) { return ((TextView) v.findViewById(id)).getText().toString(); }

    void three(String suffix) throws Exception {
        WidgetData.save(app, data());
        View s = draw(R.layout.w_small, 165, 165, "nho" + suffix);
        assertEquals("Lê Minh Anh", t(s, R.id.name)); assertEquals("17:00", t(s, R.id.time));
        View m = draw(R.layout.w_medium, 340, 180, "vua" + suffix);
        assertEquals("Còn 2 / 4 buổi", t(m, R.id.count));
        assertEquals(2, ((android.view.ViewGroup) m.findViewById(R.id.rows)).getChildCount());
        View l = draw(R.layout.w_large, 340, 360, "lon" + suffix);
        assertEquals(4, ((android.view.ViewGroup) l.findViewById(R.id.rows)).getChildCount());
        assertEquals(View.VISIBLE, l.findViewById(R.id.alerts).getVisibility());
    }
    @Test public void light() throws Exception { three("-sang"); }
    @Test @Config(qualifiers = "w400dp-h800dp-night-xhdpi") public void dark() throws Exception { three("-toi"); }

    @Test public void emptyAndLogout() throws Exception {
        WidgetData.save(app, data()); WidgetData.save(app, "");
        View m = draw(R.layout.w_medium, 340, 180, "trong");
        assertEquals("Mở app một lần để hiện lịch dạy", t(m, R.id.empty));
        assertEquals(0, ((android.view.ViewGroup) m.findViewById(R.id.rows)).getChildCount());
    }
    @Test public void activityStarts() { Robolectric.buildActivity(MainActivity.class).setup().pause().stop().destroy(); }

    static long at(int day, int h, int m) { Calendar c = Calendar.getInstance(); c.add(Calendar.DATE, day); c.set(Calendar.HOUR_OF_DAY, h); c.set(Calendar.MINUTE, m); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0); return c.getTimeInMillis(); }
    @Test public void reminders() {
        android.app.NotificationManager nm = app.getSystemService(android.app.NotificationManager.class);
        app.getSharedPreferences("w", 0).edit().putString("d", data()).commit();
        assertEquals(at(0, 16, 30), Reminder.next(app, at(0, 14, 20)).at);
        Reminder.fire(app, at(0, 16, 29)); assertEquals(0, nm.getActiveNotifications().length);           // chưa tới giờ
        Reminder.fire(app, at(0, 16, 30)); Reminder.fire(app, at(0, 16, 31));                              // chỉ báo một lần
        assertEquals(1, nm.getActiveNotifications().length);
        android.os.Bundle x = nm.getActiveNotifications()[0].getNotification().extras;
        assertEquals("Buổi dạy lúc 17:00", x.getString("android.title"));
        assertEquals("Lê Minh Anh (buổi 3/24)", x.getCharSequence("android.text").toString());
        assertEquals(at(0, 17, 30), Reminder.next(app, at(0, 16, 31)).at);
        assertEquals(at(1, 5, 30), Reminder.next(app, at(0, 17, 41)).at);                                  // trễ quá 10 phút thì bỏ
        app.getSharedPreferences("w", 0).edit().putString("d", "").commit();
        assertNull(Reminder.next(app, at(0, 14, 0)));                                                     // đăng xuất thì thôi nhắc
    }

    @Test @Config(sdk = 36) public void timerBar() {
        android.app.NotificationManager nm = app.getSystemService(android.app.NotificationManager.class);
        long now = System.currentTimeMillis();
        TimerBar.show(app, "{\"at\":" + now + ",\"sw\":65000,\"cd\":90000,\"vib\":true,\"lang\":\"vi\"}");
        assertEquals(2, nm.getActiveNotifications().length);
        for (android.service.notification.StatusBarNotification b : nm.getActiveNotifications()) {
            android.app.Notification n = b.getNotification();
            assertTrue(n.hasPromotableCharacteristics());                       // đủ điều kiện lên thanh của Android 16
            assertEquals(b.getId() == TimerBar.ID_CD ? now + 90000 : now - 65000, n.when);
        }
        TimerBar.action(app, "stop_sw", now + 5000);
        assertEquals(70000, TimerBar.stopped(app, "sw_ms")); assertEquals(1, nm.getActiveNotifications().length);
        TimerBar.action(app, "done", now + 90000); TimerBar.action(app, "done", now + 90001);
        assertEquals(1, nm.getActiveNotifications().length);
        assertEquals(TimerBar.DONE_VIB, nm.getActiveNotifications()[0].getNotification().getChannelId());
        TimerBar.action(app, "quiet", now); TimerBar.hide(app); assertEquals(0, nm.getActiveNotifications().length); assertEquals(-1, TimerBar.stopped(app, "sw_ms"));
    }

    @Test public void updateInfo() throws Exception {
        String j = "{\"code\":5,\"name\":\"1.4\",\"notes\":\"Thử\"}";
        assertEquals("1.4", Updater.newer(j, 4).name);
        assertNull(Updater.newer(j, 5)); assertNull(Updater.newer("<html>404", 1));
        // Bản đặt trên web không được mới hơn mã nguồn
        String web = new String(java.nio.file.Files.readAllBytes(new File("../../apk/version.json").toPath()), "UTF-8");
        assertTrue(new org.json.JSONObject(web).getInt("code") <= app.getPackageManager().getPackageInfo(app.getPackageName(), 0).versionCode);
    }

    org.robolectric.shadows.ShadowVibrator vib() { return org.robolectric.Shadows.shadowOf(app.getSystemService(android.os.Vibrator.class)); }
    @Test public void buzz() {
        long sum = 0; for (long x : Buzz.pattern()) sum += x; assertEquals(60000, sum);
        android.app.NotificationManager nm = app.getSystemService(android.app.NotificationManager.class);
        long now = System.currentTimeMillis(); String j = "{\"at\":" + now + ",\"sw\":-1,\"cd\":1000}";
        TimerBar.show(app, j); assertFalse(vib().isVibrating());
        TimerBar.action(app, "done", now + 1000); assertTrue(vib().isVibrating());
        android.app.Notification n = nm.getActiveNotifications()[0].getNotification();
        assertEquals("Dừng", n.actions[0].title.toString()); assertNotNull(n.deleteIntent); assertArrayEquals(TimerBar.ONCE, nm.getNotificationChannel(n.getChannelId()).getVibrationPattern());
        TimerBar.action(app, "quiet", now + 5000); assertTrue(vib().isCancelled()); assertEquals(0, nm.getActiveNotifications().length);
        TimerBar.show(app, j); TimerBar.action(app, "done", now + 1000); assertTrue(vib().isVibrating());
        n = nm.getActiveNotifications()[0].getNotification();       // lên thanh của máy + màn hình khóa, không gạt mất
        assertTrue(n.extras.getBoolean("android.requestPromotedOngoing")); assertTrue((n.flags & android.app.Notification.FLAG_ONGOING_EVENT) != 0); assertEquals(android.app.Notification.VISIBILITY_PUBLIC, n.visibility);
        TimerBar.hide(app); assertTrue(Buzz.ringing()); assertEquals(1, nm.getActiveNotifications().length);       // mở app: vẫn rung, vẫn có nút Dừng
        TimerBar.action(app, "quiet", now); assertFalse(Buzz.ringing()); assertEquals(0, nm.getActiveNotifications().length);
    }

    /** Máy đóng băng app ẩn: dịch vụ không chạy được, chỉ còn báo thức của máy. */
    @Test public void frozen() {
        android.app.AlarmManager am = app.getSystemService(android.app.AlarmManager.class); org.robolectric.shadows.ShadowAlarmManager.setCanScheduleExactAlarms(true);
        long now = System.currentTimeMillis(); String j = "{\"at\":" + now + ",\"sw\":-1,\"cd\":90000}";
        TimerBar.show(app, j); assertEquals(now + 90000, am.getNextAlarmClock().getTriggerTime());
        android.content.Intent i = org.robolectric.Shadows.shadowOf(org.robolectric.Shadows.shadowOf(am).peekNextScheduledAlarm().operation).getSavedIntent();
        assertEquals("done", i.getAction()); assertTrue((i.getFlags() & android.content.Intent.FLAG_RECEIVER_FOREGROUND) != 0);
        new TimerReceiver().onReceive(app, i); assertTrue(vib().isVibrating()); assertNull(am.getNextAlarmClock());
        TimerBar.action(app, "stop_cd", now + 95000); assertFalse(Buzz.ringing()); assertTrue(vib().isCancelled());       // bấm Dừng lúc 00:00: không được bắt đầu rung
        TimerBar.show(app, j); TimerBar.action(app, "stop_cd", now + 5000); assertNull(am.getNextAlarmClock()); assertFalse(Buzz.ringing());
        TimerBar.show(app, j); TimerBar.hide(app); assertNull(am.getNextAlarmClock());
    }

    @Test public void service() {
        long now = System.currentTimeMillis(); android.app.NotificationManager nm = app.getSystemService(android.app.NotificationManager.class);
        TimerBar.show(app, "{\"at\":" + now + ",\"sw\":-1,\"cd\":90000}");
        android.content.Intent i = org.robolectric.Shadows.shadowOf(app).getNextStartedService(); assertEquals(TimerService.class.getName(), i.getComponent().getClassName());
        org.robolectric.android.controller.ServiceController<TimerService> s = Robolectric.buildService(TimerService.class, i).create().startCommand(0, 1);
        org.robolectric.shadows.ShadowService ss = org.robolectric.Shadows.shadowOf(s.get());
        assertEquals(TimerBar.ID_CD, ss.getLastForegroundNotificationId());
        idle(80000); assertFalse(vib().isVibrating());
        idle(11000); assertTrue("hết giờ phải rung", vib().isVibrating()); assertEquals(TimerBar.ID_DONE, ss.getLastForegroundNotificationId());      // không cần báo thức của máy
        assertEquals(0, TimerBar.sp(app).getLong("end", 0)); assertFalse(ss.isStoppedBySelf());
        // bật từ dịch vụ, tắt từ nút thông báo / app: phải cùng một bộ rung, khác bộ thì máy thật không tắt
        // (Robolectric dùng chung một bộ cho mọi nơi nên chỉ kiểm được là luôn hỏi Application)
        android.content.Context other = new android.content.ContextWrapper(s.get()) { @Override public Object getSystemService(String n) { throw new AssertionError("phải lấy từ Application: " + n); } };
        assertSame(Buzz.vib(app), Buzz.vib(other)); Buzz.stop(other); assertTrue(vib().isCancelled()); assertFalse(Buzz.ringing());
        idle(62000); assertTrue(ss.isStoppedBySelf());
        s.destroy(); TimerBar.action(app, "quiet", now); TimerBar.hide(app); assertEquals(0, nm.getActiveNotifications().length);
    }

    static java.util.List<View> overlays() { return android.view.inspector.WindowInspector.getGlobalWindowViews(); }
    static void idle(long ms) { org.robolectric.Shadows.shadowOf(android.os.Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(ms)); }
    @Test public void pill() throws Exception {
        assertEquals("01:30", TimerPill.text(0, 90000, 0)); assertEquals("01:05", TimerPill.text(1, 0, 65900)); assertEquals("1:00:00", TimerPill.text(1, 0, 3600001));
        long now = System.currentTimeMillis(); String j = "{\"at\":" + now + ",\"sw\":-1,\"cd\":90000}";
        org.robolectric.shadows.ShadowSettings.setCanDrawOverlays(false);
        TimerBar.show(app, j); idle(10); assertEquals(0, overlays().size());                 // chưa cho phép thì không vẽ
        org.robolectric.shadows.ShadowSettings.setCanDrawOverlays(true);
        TimerBar.show(app, j); idle(10); assertEquals(1, overlays().size());
        View v = overlays().get(0); assertTrue(t(v, R.id.p_time).startsWith("01:"));
        v.measure(0, 0); v.layout(0, 0, v.getMeasuredWidth(), v.getMeasuredHeight());
        Bitmap b = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888); v.draw(new Canvas(b));
        new File("build/widget").mkdirs(); try (FileOutputStream o = new FileOutputStream("build/widget/pill.png")) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
        TimerBar.action(app, "done", now + 90000); idle(10); assertEquals("Hết giờ nghỉ", t(v, R.id.p_time));
        assertTrue(vib().isVibrating()); idle(30000); assertEquals(1, overlays().size());       // vẫn đang báo
        v.findViewById(R.id.p_stop).performClick(); idle(10); assertEquals(0, overlays().size()); assertTrue(vib().isCancelled());
        TimerBar.show(app, j); idle(10); TimerBar.action(app, "done", now + 90000); idle(61000); assertEquals(0, overlays().size());
        TimerBar.show(app, "{\"at\":" + now + ",\"sw\":5000,\"cd\":-1}"); idle(10); assertEquals(1, overlays().size());
        overlays().get(0).findViewById(R.id.p_stop).performClick(); idle(10);
        assertEquals(0, overlays().size()); assertTrue(TimerBar.stopped(app, "sw_ms") >= 5000);
    }
}
