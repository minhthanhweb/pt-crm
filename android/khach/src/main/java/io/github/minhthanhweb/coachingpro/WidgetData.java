package io.github.minhthanhweb.coachingpro;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

import org.json.JSONObject;

import java.util.Calendar;

/** App khách không có widget. Lớp này chỉ có vài hàm mà phần dùng chung (TimerBar, TimerPill, Updater) gọi tới. */
final class WidgetData {
    static PendingIntent open(Context c) {
        return PendingIntent.getActivity(c, 1, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    static JSONObject load(Context c, Calendar now) { return null; }
    static boolean en(JSONObject d) { return false; }
}
