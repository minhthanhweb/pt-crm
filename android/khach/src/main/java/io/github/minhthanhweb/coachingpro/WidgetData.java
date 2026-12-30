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
import java.util.Calendar;
import java.util.Locale;

/**
 * Giữ số "Đã ăn hôm nay" lấy từ trang khách (assets/khach.js) và vẽ widget ô vuông.
 * Bản lưu: {day, lang, k:[đã ăn, mục tiêu], p:[..], c:[..], f:[..], s: số bước, m: kcal đã ghi theo bữa [Sáng, Trưa, Tối, Phụ], w: tên buổi tập, sl: số giờ ngủ (4 mục sau có thể thiếu)}. Sang ngày mới thì đã ăn = 0, giữ mục tiêu.
 */
final class WidgetData {
    static void save(Context c, String json, Calendar now) {
        String s = "";
        if (!json.isEmpty()) try { s = new JSONObject(json).put("day", ymd(now)).toString(); } catch (Exception e) { return; }
        c.getSharedPreferences("w", 0).edit().putString("d", s).commit();
        refreshAll(c);
    }
    /** null = chưa mở plan lần nào. */
    static JSONObject load(Context c, Calendar now) {
        try { return new JSONObject(c.getSharedPreferences("w", 0).getString("d", "")); } catch (Exception e) { return null; }
    }
    static boolean en(JSONObject d) { return d != null && "en".equals(d.optString("lang")); }
    private static String ymd(Calendar x) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(x.getTime()); }

    static void refreshAll(Context c) {
        Calendar now = Calendar.getInstance();
        AppWidgetManager m = AppWidgetManager.getInstance(c); JSONObject d = load(c, now);
        m.updateAppWidget(new ComponentName(c, WidgetEaten.class), eaten(c, d, now));
        WidgetMore.refresh(c, m, d, now);
        // Qua nửa đêm thì vẽ lại về 0
        Calendar at = (Calendar) now.clone();
        at.add(Calendar.DATE, 1); at.set(Calendar.HOUR_OF_DAY, 0); at.set(Calendar.MINUTE, 1); at.set(Calendar.SECOND, 0);
        c.getSystemService(AlarmManager.class).set(AlarmManager.RTC, at.getTimeInMillis(), PendingIntent.getBroadcast(c, 2, new Intent(c, RefreshReceiver.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    }

    static RemoteViews eaten(Context c, JSONObject d, Calendar now) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_eaten);
        v.setOnClickPendingIntent(R.id.root, open(c));
        v.setViewVisibility(R.id.w_empty, d == null ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.w_full, d == null ? View.GONE : View.VISIBLE);
        if (d == null) return v;
        boolean en = en(d), today = ymd(now).equals(d.optString("day"));
        int k = num(d, "k", 0, today), goal = num(d, "k", 1, true), left = goal - k;
        v.setTextViewText(R.id.w_kcal, fmt(k, en));
        v.setProgressBar(R.id.w_bar, 100, goal > 0 ? Math.min(100, Math.round(k * 100f / goal)) : 0, false);
        v.setViewVisibility(R.id.w_left, left >= 0 ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.w_over, left < 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.w_left, en ? fmt(left, true) + " kcal left" : "Còn " + fmt(left, false) + " kcal");
        v.setTextViewText(R.id.w_over, en ? fmt(-left, true) + " kcal over" : "Dư " + fmt(-left, false) + " kcal");
        macro(v, d, today, "p", R.id.w_p, R.id.w_p2, R.id.w_p0, en ? "Protein" : "Đạm");
        macro(v, d, today, "c", R.id.w_c, R.id.w_c2, R.id.w_c0, en ? "Carbs" : "Bột");
        macro(v, d, today, "f", R.id.w_f, R.id.w_f2, R.id.w_f0, en ? "Fat" : "Mỡ");
        boolean st = d.has("s"); int s = today ? d.optInt("s") : 0;
        v.setViewVisibility(R.id.w_st, st ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.w_steps, fmt(s, en) + (en ? " steps" : " bước"));
        v.setTextViewTextSize(R.id.w_kcal, android.util.TypedValue.COMPLEX_UNIT_DIP, st ? 27 : 33);      // có dòng số bước thì nhường chỗ
        return v;
    }
    private static void macro(RemoteViews v, JSONObject d, boolean today, String key, int now, int goal, int label, String name) {
        v.setTextViewText(label, name); v.setTextViewText(now, "" + num(d, key, 0, today)); v.setTextViewText(goal, "/ " + num(d, key, 1, true) + "g");
    }
    static boolean today(JSONObject d, Calendar now) { return ymd(now).equals(d.optString("day")); }
    static int num(JSONObject d, String key, int i, boolean on) { JSONArray a = d.optJSONArray(key); return a == null || !on ? 0 : a.optInt(i); }
    static String fmt(int n, boolean en) { return String.format(en ? Locale.US : Locale.GERMANY, "%,d", n); }     // 1.104 hoặc 1,104

    static PendingIntent open(Context c) {
        return PendingIntent.getActivity(c, 1, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
