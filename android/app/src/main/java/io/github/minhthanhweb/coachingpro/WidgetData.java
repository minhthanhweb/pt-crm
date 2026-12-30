package io.github.minhthanhweb.coachingpro;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;

/** Giữ bản chụp lịch lấy từ app (assets/snapshot.js) và vẽ 3 cỡ widget. */
final class WidgetData {
    private static final String[] VI = {"Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"};
    private static final String[] EN = {"Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"};

    static final class Ses {
        String time, name, num, st;
        int start, end;                       // phút trong ngày
        boolean open() { return "scheduled".equals(st); }
    }

    static void save(Context c, String json) {
        String old = c.getSharedPreferences("w", 0).getString("d", "");
        if (old.equals(json)) return;
        c.getSharedPreferences("w", 0).edit().putString("d", json).commit();
        refreshAll(c);
    }

    private static int min(String hm) {
        try { String[] p = hm.trim().split(":"); return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]); }
        catch (Exception e) { return -1; }
    }

    static List<Ses> day(JSONObject d, Calendar cal) {
        List<Ses> out = new ArrayList<>();
        String key = ymd(cal);
        JSONObject days = d.optJSONObject("days");
        JSONArray a = days == null ? null : days.optJSONArray(key);
        for (int i = 0; a != null && i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            Ses s = new Ses();
            String[] p = o.optString("s").split("-");
            s.time = p[0].trim(); s.start = min(p[0]); s.end = p.length > 1 ? min(p[1]) : -1;
            if (s.end < 0) s.end = s.start < 0 ? 24 * 60 : s.start + 60;
            s.name = o.optString("n"); s.num = o.optString("b"); s.st = o.optString("st");
            out.add(s);
        }
        return out;
    }

    static void refreshAll(Context c) {
        Calendar now = Calendar.getInstance();
        JSONObject d = load(c, now);
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        m.updateAppWidget(new ComponentName(c, WidgetSmall.class), small(c, d, now));
        m.updateAppWidget(new ComponentName(c, WidgetMedium.class), list(c, d, now, false));
        m.updateAppWidget(new ComponentName(c, WidgetLarge.class), list(c, d, now, true));
        WidgetMore.refresh(c, m, d, now);
        schedule(c, d, now);
        Reminder.schedule(c);
    }

    private static String ymd(Calendar x) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(x.getTime()); }

    /** null = chưa có dữ liệu, hoặc đã quá 14 ngày chưa mở app (không đoán lịch nữa). */
    static JSONObject load(Context c, Calendar now) {
        try {
            JSONObject d = new JSONObject(c.getSharedPreferences("w", 0).getString("d", ""));
            String t = ymd(now);
            return t.compareTo(d.optString("to")) > 0 || t.compareTo(d.optString("from")) < 0 ? null : d;
        } catch (Exception e) { return null; }
    }

    static boolean en(JSONObject d) { return d != null && "en".equals(d.optString("lang")); }
    private static int nowMin(Calendar n) { return n.get(Calendar.HOUR_OF_DAY) * 60 + n.get(Calendar.MINUTE); }

    static RemoteViews small(Context c, JSONObject d, Calendar now) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_small);
        boolean en = en(d);
        String label = en ? "Next session" : "Buổi tiếp theo", time = "--:--", name = "Mở app để hiện lịch", num = "";
        if (d != null) {
            name = en ? "No sessions in the next 7 days" : "7 ngày tới không có buổi";
            search:
            for (int k = 0; k < 7; k++) {
                Calendar x = (Calendar) now.clone(); x.add(Calendar.DATE, k);
                for (Ses s : day(d, x)) {
                    if (!s.open() || (k == 0 && s.end <= nowMin(now))) continue;
                    time = s.time; name = s.name; num = (en ? "Session " : "Buổi ") + s.num;
                    if (k == 1) label = en ? "Tomorrow" : "Ngày mai";
                    else if (k > 1) label = dayName(x, en);
                    break search;
                }
            }
        }
        v.setTextViewText(R.id.label, label); v.setTextViewText(R.id.time, time);
        v.setTextViewText(R.id.name, name); v.setTextViewText(R.id.num, num);
        v.setOnClickPendingIntent(R.id.root, open(c));
        return v;
    }

    static String dayName(Calendar x, boolean en) {
        return (en ? EN : VI)[x.get(Calendar.DAY_OF_WEEK) - 1] + ", "
                + (en ? (x.get(Calendar.MONTH) + 1) + "/" + x.get(Calendar.DATE) : x.get(Calendar.DATE) + "/" + (x.get(Calendar.MONTH) + 1));
    }

    static RemoteViews list(Context c, JSONObject d, Calendar now, boolean large) {
        RemoteViews v = new RemoteViews(c.getPackageName(), large ? R.layout.w_large : R.layout.w_medium);
        boolean en = en(d);
        v.setOnClickPendingIntent(R.id.root, open(c));
        v.setTextViewText(R.id.date, dayName(now, en));
        v.removeAllViews(R.id.rows);
        if (large) v.setViewVisibility(R.id.alerts, View.GONE);
        if (d == null) {
            v.setTextViewText(R.id.count, "");
            v.setViewVisibility(R.id.empty, View.VISIBLE);
            v.setTextViewText(R.id.empty, "Mở app một lần để hiện lịch dạy");
            return v;
        }
        List<Ses> all = day(d, now), left = new ArrayList<>();
        for (Ses s : all) if (s.open() && s.end > nowMin(now)) left.add(s);
        Ses next = left.isEmpty() ? null : left.get(0);
        v.setTextViewText(R.id.count, all.isEmpty() ? "" : en ? left.size() + " of " + all.size() + " left" : "Còn " + left.size() + " / " + all.size() + " buổi");

        int max = large ? 5 : 3;
        List<Ses> show = large ? all : left;
        int from = 0;
        if (large && all.size() > max) {      // nhiều buổi: bỏ bớt buổi đã qua ở đầu
            int at = next == null ? all.size() : all.indexOf(next);
            from = Math.max(0, Math.min(at - 1, all.size() - max));
        }
        for (int i = from; i < Math.min(show.size(), from + max); i++) v.addView(R.id.rows, row(c, show.get(i), show.get(i) == next, nowMin(now), en));

        v.setViewVisibility(R.id.empty, show.isEmpty() ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.empty, all.isEmpty() ? (en ? "No sessions today" : "Hôm nay không có buổi dạy") : (en ? "All done for today" : "Đã hết buổi dạy hôm nay"));

        if (large) {
            JSONArray al = d.optJSONArray("alerts");
            if (al != null && al.length() > 0 && ymd(now).equals(d.optString("alertDay"))) {
                v.setViewVisibility(R.id.alerts, View.VISIBLE);
                v.setTextViewText(R.id.alerts_title, en ? "Needs attention" : "Cần chú ý");
                v.setTextViewText(R.id.alert1, al.optString(0));
                v.setViewVisibility(R.id.alert2, al.length() > 1 ? View.VISIBLE : View.GONE);
                v.setTextViewText(R.id.alert2, al.optString(1));
            }
        }
        return v;
    }

    private static RemoteViews row(Context c, Ses s, boolean next, int now, boolean en) {
        boolean past = !s.open() || s.end <= now;
        RemoteViews r = new RemoteViews(c.getPackageName(), next ? R.layout.w_row_next : past ? R.layout.w_row_done : R.layout.w_row);
        r.setTextViewText(R.id.r_time, s.time);
        r.setTextViewText(R.id.r_name, s.name);
        r.setTextViewText(R.id.r_num, "absent".equals(s.st) ? (en ? "Absent" : "Vắng") : (en ? "Session " : "Buổi ") + s.num);
        r.setViewVisibility(R.id.r_ok, "done".equals(s.st) ? View.VISIBLE : View.GONE);
        return r;
    }

    static PendingIntent open(Context c) {
        Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 1, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Hẹn vẽ lại lúc buổi kế tiếp bắt đầu, kết thúc, hoặc qua nửa đêm. Đúng giờ (quyền đã có từ Reminder) để widget đếm ngược không chạy quá 0. */
    private static void schedule(Context c, JSONObject d, Calendar now) {
        Calendar at = (Calendar) now.clone();
        at.add(Calendar.DATE, 1); at.set(Calendar.HOUR_OF_DAY, 0); at.set(Calendar.MINUTE, 1); at.set(Calendar.SECOND, 0);
        if (d != null) for (Ses s : day(d, now)) if (s.open()) for (int t : new int[]{s.start, s.end}) {
            if (t <= nowMin(now) || t >= 24 * 60) continue;
            Calendar e = (Calendar) now.clone();
            e.set(Calendar.HOUR_OF_DAY, t / 60); e.set(Calendar.MINUTE, t % 60); e.set(Calendar.SECOND, 0); e.set(Calendar.MILLISECOND, 500);
            if (e.before(at)) at = e;
        }
        PendingIntent p = PendingIntent.getBroadcast(c, 2, new Intent(c, RefreshReceiver.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (android.os.Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExact(AlarmManager.RTC, at.getTimeInMillis(), p);
        else am.set(AlarmManager.RTC, at.getTimeInMillis(), p);
    }
}
