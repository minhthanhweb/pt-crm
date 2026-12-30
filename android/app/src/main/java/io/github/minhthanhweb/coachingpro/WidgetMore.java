package io.github.minhthanhweb.coachingpro;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.os.SystemClock;
import android.text.SpannableString;
import android.text.style.StrikethroughSpan;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.util.Calendar;
import java.util.List;

/** 3 widget thêm ở bản 1.11: đếm ngược (count), hôm nay + ngày mai (days), lịch cả tuần (week). Dữ liệu lấy từ WidgetData. */
final class WidgetMore {
    static void refresh(Context c, AppWidgetManager m, JSONObject d, Calendar now) {
        m.updateAppWidget(new ComponentName(c, WidgetCount.class), count(c, d, now));
        m.updateAppWidget(new ComponentName(c, WidgetDays.class), days(c, d, now));
        m.updateAppWidget(new ComponentName(c, WidgetWeek.class), week(c, d, now));
    }

    private static int nowMin(Calendar n) { return n.get(Calendar.HOUR_OF_DAY) * 60 + n.get(Calendar.MINUTE); }
    private static Calendar plus(Calendar x, int days) { Calendar r = (Calendar) x.clone(); r.add(Calendar.DATE, days); return r; }
    private static void show(RemoteViews v, int id, boolean on) { v.setViewVisibility(id, on ? View.VISIBLE : View.GONE); }

    /* ---------- Đếm ngược: đang dạy thì đếm tới giờ hết buổi, chưa dạy thì đếm tới buổi sau; buổi ngày khác thì chỉ hiện giờ ---------- */
    static RemoteViews count(Context c, JSONObject d, Calendar now) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_count);
        v.setOnClickPendingIntent(R.id.root, WidgetData.open(c));
        boolean en = WidgetData.en(d);
        WidgetData.Ses s = null; int day = 0, n = nowMin(now);
        for (int k = 0; d != null && k < 7 && s == null; k++)
            for (WidgetData.Ses x : WidgetData.day(d, plus(now, k))) if (x.open() && x.start >= 0 && (k > 0 || x.end > n)) { s = x; day = k; break; }
        boolean live = s != null && day == 0, busy = live && s.start <= n;
        show(v, R.id.clock, live); show(v, R.id.to, live); show(v, R.id.time, !live); show(v, R.id.num, s != null && !s.num.isEmpty());
        v.setTextViewText(R.id.label, s == null ? (en ? "Next session" : "Buổi tiếp theo") : busy ? (en ? "In session, left" : "Đang dạy, còn") : live ? (en ? "Starts in" : "Còn")
                : day == 1 ? (en ? "Tomorrow" : "Ngày mai") : WidgetData.dayName(plus(now, day), en));
        v.setTextViewText(R.id.name, s != null ? s.name : d == null ? "Mở app để hiện lịch" : en ? "No sessions in the next 7 days" : "7 ngày tới không có buổi");
        v.setTextViewText(R.id.time, s == null ? "--:--" : s.time);
        if (s == null) return v;
        v.setTextViewText(R.id.num, (en ? "Session " : "Buổi ") + s.num);
        if (live) {
            Calendar at = (Calendar) now.clone(); int m = busy ? s.end : s.start;
            at.set(Calendar.HOUR_OF_DAY, 0); at.set(Calendar.MINUTE, m); at.set(Calendar.SECOND, 0); at.set(Calendar.MILLISECOND, 0);
            v.setChronometer(R.id.clock, SystemClock.elapsedRealtime() + at.getTimeInMillis() - now.getTimeInMillis(), null, true);
            v.setChronometerCountDown(R.id.clock, true);
            v.setTextViewText(R.id.to, busy ? (en ? "until " : "tới ") + hm(m) : (en ? "until " + s.time : "tới buổi " + s.time));
        }
        return v;
    }
    private static String hm(int m) { return String.format(java.util.Locale.US, "%02d:%02d", m / 60 % 24, m % 60); }

    /* ---------- Hôm nay (buổi chưa dạy) + ngày mai ---------- */
    static RemoteViews days(Context c, JSONObject d, Calendar now) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_days);
        v.setOnClickPendingIntent(R.id.root, WidgetData.open(c));
        boolean en = WidgetData.en(d);
        v.setTextViewText(R.id.d1, en ? "Today" : "Hôm nay");
        List<WidgetData.Ses> a = new java.util.ArrayList<>(), b = new java.util.ArrayList<>(); int all = 0;
        if (d != null) {
            for (WidgetData.Ses s : WidgetData.day(d, now)) { all++; if (s.open() && s.end > nowMin(now)) a.add(s); }
            for (WidgetData.Ses s : WidgetData.day(d, plus(now, 1))) if (s.open()) b.add(s);
        }
        v.setTextViewText(R.id.d2, (en ? "Tomorrow" : "Ngày mai") + (b.isEmpty() ? "" : ", " + b.size() + (en ? "" : " buổi")));
        col(c, v, a, R.id.rows1, R.id.more1, true, en, d == null ? "Mở app để hiện lịch" : all > 0 ? (en ? "All done" : "Đã dạy xong") : en ? "No sessions" : "Không có buổi");
        col(c, v, b, R.id.rows2, R.id.more2, false, en, d == null ? "" : en ? "No sessions" : "Không có buổi");
        return v;
    }
    private static void col(Context c, RemoteViews v, List<WidgetData.Ses> L, int rows, int more, boolean today, boolean en, String none) {
        v.removeAllViews(rows);
        for (int i = 0; i < Math.min(3, L.size()); i++) {
            RemoteViews r = new RemoteViews(c.getPackageName(), today && i == 0 ? R.layout.w_day_next : R.layout.w_day_row);
            r.setTextViewText(R.id.r_time, L.get(i).time); r.setTextViewText(R.id.r_name, shortName(L.get(i).name));
            v.addView(rows, r);
        }
        int left = L.size() - 3;
        show(v, more, L.isEmpty() || left > 0);
        v.setTextViewText(more, L.isEmpty() ? none : en ? "and " + left + " more" : "và " + left + " buổi nữa");
    }
    /** Cột hẹp: tên từ 3 chữ trở lên chỉ giữ 2 chữ cuối (Lê Minh Anh thành Minh Anh). */
    static String shortName(String n) {
        String[] p = n.trim().split("\\s+");
        return p.length < 3 ? n : p[p.length - 2] + " " + p[p.length - 1];
    }

    /* ---------- Lịch cả tuần, Thứ 2 tới Chủ nhật ---------- */
    private static final String[] VI = {"T2", "T3", "T4", "T5", "T6", "T7", "CN"}, EN = {"Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"};
    private static final int MAX = 6;      // số ô giờ mỗi ngày, bằng weightSum trong w_week_row.xml
    static RemoteViews week(Context c, JSONObject d, Calendar now) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_week);
        v.setOnClickPendingIntent(R.id.root, WidgetData.open(c));
        boolean en = WidgetData.en(d); int today = (now.get(Calendar.DAY_OF_WEEK) + 5) % 7, done = 0, all = 0; boolean marked = false;
        Calendar mon = plus(now, -today);
        v.setTextViewText(R.id.date, dm(mon, en) + " - " + dm(plus(mon, 6), en));
        v.removeAllViews(R.id.rows); show(v, R.id.empty, d == null); show(v, R.id.rows, d != null);
        for (int i = 0; d != null && i < 7; i++) {
            List<WidgetData.Ses> L = WidgetData.day(d, plus(mon, i));
            RemoteViews r = new RemoteViews(c.getPackageName(), R.layout.w_week_row);
            if (i == 0) r.setViewVisibility(R.id.line, View.INVISIBLE);
            show(r, R.id.day, i != today); show(r, R.id.day_on, i == today);
            r.setTextViewText(i == today ? R.id.day_on : R.id.day, (en ? EN : VI)[i]);
            int next = -1;
            for (int k = 0; k < L.size(); k++) {
                WidgetData.Ses s = L.get(k); all++; if ("done".equals(s.st)) done++;
                if (!marked && i >= today && s.open() && (i > today || s.end > nowMin(now))) { marked = true; next = k; }
            }
            int from = L.size() > MAX && next > 1 ? Math.min(next - 1, L.size() - MAX) : 0, room = L.size() - from > MAX ? MAX - 1 : MAX;
            for (int k = from; k < Math.min(L.size(), from + room); k++) {
                WidgetData.Ses s = L.get(k); boolean past = !s.open() || i < today || (i == today && s.end <= nowMin(now));
                SpannableString t = new SpannableString(s.time); if ("done".equals(s.st)) t.setSpan(new StrikethroughSpan(), 0, t.length(), 0);
                chip(c, r, k == next ? R.layout.w_chip_next : past ? R.layout.w_chip_past : R.layout.w_chip, t);
            }
            if (L.size() - from > MAX) chip(c, r, R.layout.w_chip_past, "+" + (L.size() - from - room));
            if (L.isEmpty()) chip(c, r, R.layout.w_chip_past, en ? "Off" : "Nghỉ");
            v.addView(R.id.rows, r);
        }
        v.setTextViewText(R.id.count, all == 0 ? "" : en ? done + " of " + all + " done" : "Đã dạy " + done + "/" + all + " buổi");
        return v;
    }
    private static void chip(Context c, RemoteViews row, int layout, CharSequence t) { RemoteViews x = new RemoteViews(c.getPackageName(), layout); x.setTextViewText(R.id.chip, t); row.addView(R.id.chips, x); }
    private static String dm(Calendar x, boolean en) { int a = x.get(Calendar.DATE), b = x.get(Calendar.MONTH) + 1; return en ? b + "/" + a : a + "/" + b; }
}
