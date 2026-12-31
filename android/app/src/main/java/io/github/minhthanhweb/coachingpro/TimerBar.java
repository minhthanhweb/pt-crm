package io.github.minhthanhweb.coachingpro;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;

import org.json.JSONObject;

/** Thanh thời gian khi app ẩn: Android 16 hiện ở thanh trạng thái, máy cũ hơn là thông báo đếm giờ. Hết giờ thì kêu / rung. */
final class TimerBar {
    static final int ID_CD = 1, ID_SW = 2, ID_DONE = 3;
    static final String RUN = "dong_ho", DONE = "het_gio_4", DONE_VIB = "het_gio_im_4";
    /** Thông báo chỉ tự rung một nhịp; rung 1 phút là việc của Buzz, để bấm Dừng là tắt hẳn. */
    static final long[] ONCE = {0, 700};

    static SharedPreferences sp(Context c) { return c.getSharedPreferences("timer", 0); }
    private static NotificationManager nm(Context c) { return c.getSystemService(NotificationManager.class); }

    /** s = kết quả của timer-take.js. Giờ kết thúc và giờ bắt đầu tính theo đồng hồ máy. */
    static void show(Context c, String s) {
        try {
            JSONObject o = new JSONObject(s);
            long at = o.getLong("at"), sw = o.getLong("sw"), cd = o.getLong("cd");
            sp(c).edit().clear().putLong("start", sw < 0 ? 0 : at - sw).putLong("end", cd < 0 ? 0 : at + cd)
                    .putBoolean("vib", o.optBoolean("vib")).putBoolean("en", "en".equals(o.optString("lang"))).commit();
            channels(c); Buzz.stop(c);
            if (cd >= 0) { nm(c).cancel(ID_DONE); nm(c).notify(ID_CD, bar(c, true, at + cd)); alarm(c, at + cd); TimerService.start(c); }
            if (sw >= 0) nm(c).notify(ID_SW, bar(c, false, at - sw));
            TimerPill.sync(c);
        } catch (Exception e) { /* không có đồng hồ đang chạy */ }
    }

    /** App hiện lại. Đang rung thì để yên nút Dừng trên thông báo, RingBar hiện thêm nút trong app. */
    static void hide(Context c) {
        if (!Buzz.ringing()) { Buzz.stop(c); TimerService.stop(c); nm(c).cancel(ID_DONE); }
        c.getSystemService(AlarmManager.class).cancel(send(c, "done"));
        nm(c).cancel(ID_CD); nm(c).cancel(ID_SW);
        sp(c).edit().clear().commit();
        TimerPill.sync(c);
    }
    static long stopped(Context c, String k) { return sp(c).getLong(k, -1); }

    static void action(Context c, String a, long now) {
        SharedPreferences p = sp(c);
        long start = p.getLong("start", 0), end = p.getLong("end", 0);
        if ("stop_sw".equals(a) && start > 0) { p.edit().putLong("start", 0).putLong("sw_ms", now - start).commit(); nm(c).cancel(ID_SW); TimerPill.sync(c); }
        if ("stop_cd".equals(a) && end > 0) {
            p.edit().putLong("end", 0).putLong("cd_ms", Math.max(0, end - now)).commit();
            c.getSystemService(AlarmManager.class).cancel(send(c, "done")); TimerService.stop(c); nm(c).cancel(ID_CD); TimerPill.sync(c);
        }
        // Máy vừa mở băng app: báo hết giờ bị dồn lại chạy ngay trước lệnh Dừng này, nên Dừng phải tắt luôn cả rung
        if ("quiet".equals(a) || ("stop_cd".equals(a) && Buzz.ringing())) { Buzz.stop(c); TimerService.stop(c); nm(c).cancel(ID_DONE); TimerPill.sync(c); }      // bấm Dừng hoặc gạt thông báo hết giờ
        if ("done".equals(a) && end > 0) {
            p.edit().putLong("end", 0).commit();
            c.getSystemService(AlarmManager.class).cancel(send(c, "done"));
            ring(c, false);
        }
    }

    /** Hết giờ: rung 1 phút, trong lúc đó đồng hồ nằm trên thanh của máy và màn hình khóa với nút Dừng. front = app đang mở (đã có RingBar nên không bật bảng thông báo). */
    static void ring(Context c, boolean front) {
        channels(c);
        Notification n = ringing(c, front ? RUN : sp(c).getBoolean("vib", false) ? DONE_VIB : DONE);
        if (!TimerService.done(n)) nm(c).notify(ID_DONE, n);
        nm(c).cancel(ID_CD);
        Buzz.start(c);
        if (!front) TimerPill.done(c);
    }
    /** Đếm lên từ lúc hết giờ: cùng kiểu với bấm giờ, kiểu này đã thấy lên được thanh của máy. */
    private static Notification ringing(Context c, String channel) {
        boolean en = sp(c).getBoolean("en", false);
        Bundle x = new Bundle(); x.putBoolean("android.requestPromotedOngoing", true);
        return promote(new Notification.Builder(c, channel).setSmallIcon(R.drawable.ic_timer).setColor(0xFF0F8A70).addExtras(x)
                .setContentTitle(en ? "Rest is over" : "Hết giờ nghỉ").setContentText(en ? "Start the next set." : "Vào hiệp tiếp theo.")
                .setWhen(System.currentTimeMillis()).setShowWhen(true).setUsesChronometer(true).setOngoing(true)
                .setCategory(Notification.CATEGORY_ALARM).setVisibility(Notification.VISIBILITY_PUBLIC).setContentIntent(WidgetData.open(c)).setTimeoutAfter(Buzz.TOTAL + 1000)
                .setDeleteIntent(send(c, "quiet")).addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_timer), en ? "Stop" : "Dừng", send(c, "quiet")).build()));
    }

    static Notification bar(Context c, boolean down, long when) {
        boolean en = sp(c).getBoolean("en", false);
        Bundle x = new Bundle();
        x.putBoolean("android.requestPromotedOngoing", true);     // Android 16: xin hiện thành thanh trên màn hình
        Notification.Builder b = new Notification.Builder(c, RUN).setSmallIcon(R.drawable.ic_timer).setColor(0xFF0F8A70).addExtras(x)
                .setContentTitle(down ? (en ? "Resting" : "Đang nghỉ") : (en ? "Stopwatch" : "Đang bấm giờ"))
                .setContentText(en ? "Tap to open the app" : "Chạm để mở app")
                .setWhen(when).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(down)
                .setOngoing(true).setOnlyAlertOnce(true).setCategory(down ? Notification.CATEGORY_ALARM : Notification.CATEGORY_STOPWATCH)
                .setVisibility(Notification.VISIBILITY_PUBLIC).setContentIntent(WidgetData.open(c))
                .addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_timer), en ? "Stop" : "Dừng", send(c, down ? "stop_cd" : "stop_sw")).build());
        return promote(b);
    }
    private static Notification promote(Notification.Builder b) {
        if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        Notification n = b.build();
        // Android 16 bản đầu đòi setColorized(true) mới cho lên thanh, từ bản 16 QPR1 thì ngược lại: để máy tự trả lời
        if (Build.VERSION.SDK_INT >= 36 && !n.hasPromotableCharacteristics()) n = b.setColorized(true).build();
        return n;
    }

    private static PendingIntent send(Context c, String a) {
        return PendingIntent.getBroadcast(c, 5, new Intent(c, TimerReceiver.class).setAction(a).addFlags(Intent.FLAG_RECEIVER_FOREGROUND), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    /** Kiểu "đồng hồ báo thức": loại duy nhất OPPO / OnePlus ít dời khi app ẩn bị đóng băng (hiện hình chuông nhỏ trên thanh trạng thái). */
    private static void alarm(Context c, long at) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, WidgetData.open(c)), send(c, "done"));
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, send(c, "done"));
    }
    private static void channels(Context c) {
        NotificationChannel r = new NotificationChannel(RUN, "Đồng hồ đang chạy", NotificationManager.IMPORTANCE_DEFAULT);
        r.setSound(null, null); r.enableVibration(false);
        NotificationChannel d = new NotificationChannel(DONE, "Hết giờ nghỉ (kêu + rung)", NotificationManager.IMPORTANCE_HIGH);
        d.setSound(Settings.System.DEFAULT_NOTIFICATION_URI, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());
        d.enableVibration(true); d.setVibrationPattern(ONCE);
        NotificationChannel v = new NotificationChannel(DONE_VIB, "Hết giờ nghỉ (chỉ rung)", NotificationManager.IMPORTANCE_HIGH);
        v.setSound(null, null); v.enableVibration(true); v.setVibrationPattern(ONCE);
        for (String old : new String[]{"het_gio", "het_gio_rung", "het_gio_2", "het_gio_im", "het_gio_3", "het_gio_im_3"}) nm(c).deleteNotificationChannel(old);      // kênh đã tạo thì không đổi được kiểu rung
        nm(c).createNotificationChannel(r); nm(c).createNotificationChannel(d); nm(c).createNotificationChannel(v);
    }
}
