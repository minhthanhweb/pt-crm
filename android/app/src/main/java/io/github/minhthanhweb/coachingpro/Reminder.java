package io.github.minhthanhweb.coachingpro;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;

/** Nhắc trước giờ dạy, chạy ngay trên máy từ bản chụp lịch 14 ngày, không cần máy chủ. */
final class Reminder {
    static final int LEAD_MIN = 30;                    // nhắc trước bao nhiêu phút
    private static final long LATE = 10 * 60000L;      // máy ngủ, báo trễ quá 10 phút thì bỏ
    static final String CHANNEL = "lich_day";

    /** Lần nhắc kế tiếp: giờ nhắc + các buổi bắt đầu cùng lúc. */
    static final class Next { long at; List<WidgetData.Ses> list = new ArrayList<>(); }

    static Next next(Context c, long now) {
        Calendar cal = Calendar.getInstance(); cal.setTimeInMillis(now);
        JSONObject d = WidgetData.load(c, cal);
        long after = Math.max(now - LATE, c.getSharedPreferences("w", 0).getLong("reminded", 0) + 1);
        Next n = null;
        for (int k = 0; d != null && k < 14; k++) {
            Calendar day = (Calendar) cal.clone(); day.add(Calendar.DATE, k);
            for (WidgetData.Ses s : WidgetData.day(d, day)) {
                if (!s.open() || s.start < 0) continue;
                Calendar t = (Calendar) day.clone();
                t.set(Calendar.HOUR_OF_DAY, s.start / 60); t.set(Calendar.MINUTE, s.start % 60); t.set(Calendar.SECOND, 0); t.set(Calendar.MILLISECOND, 0);
                long at = t.getTimeInMillis() - LEAD_MIN * 60000L;
                if (at < after || (n != null && at > n.at)) continue;
                if (n == null || at < n.at) { n = new Next(); n.at = at; }
                n.list.add(s);
            }
        }
        return n;
    }

    private static PendingIntent alarm(Context c) {
        return PendingIntent.getBroadcast(c, 3, new Intent(c, ReminderReceiver.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void schedule(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        Next n = next(c, System.currentTimeMillis());
        if (n == null) { am.cancel(alarm(c)); return; }
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, n.at, alarm(c));
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, n.at, alarm(c));
    }

    static void fire(Context c, long now) {
        Next n = next(c, now);
        if (n != null && n.at <= now) {
            c.getSharedPreferences("w", 0).edit().putLong("reminded", n.at).commit();
            Calendar cal = Calendar.getInstance(); cal.setTimeInMillis(now);
            boolean en = WidgetData.en(WidgetData.load(c, cal));
            StringBuilder names = new StringBuilder();
            for (WidgetData.Ses s : n.list) names.append(names.length() > 0 ? ", " : "").append(s.name).append(en ? " (session " : " (buổi ").append(s.num).append(")");
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            nm.createNotificationChannel(new NotificationChannel(CHANNEL, en ? "Session reminders" : "Nhắc giờ dạy", NotificationManager.IMPORTANCE_HIGH));
            nm.notify((int) (n.at / 60000), new Notification.Builder(c, CHANNEL)
                    .setSmallIcon(R.drawable.ic_notify).setColor(0xFF0F8A70)
                    .setContentTitle((en ? "Session at " : "Buổi dạy lúc ") + n.list.get(0).time)
                    .setContentText(names).setStyle(new Notification.BigTextStyle().bigText(names))
                    .setCategory(Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PRIVATE)
                    .setContentIntent(WidgetData.open(c)).setAutoCancel(true).build());
        }
        schedule(c);
    }
}
