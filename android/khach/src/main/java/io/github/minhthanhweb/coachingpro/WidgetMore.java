package io.github.minhthanhweb.coachingpro;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

/** 3 widget thêm ở bản 1.14: vòng calo (ring), ăn uống + bước chân (food), cả ngày (day). Dữ liệu lấy từ WidgetData. */
final class WidgetMore {
    static void refresh(Context c, AppWidgetManager m, JSONObject d, Calendar now) {
        m.updateAppWidget(new ComponentName(c, WidgetRing.class), ring(c, d, now));
        m.updateAppWidget(new ComponentName(c, WidgetFood.class), food(c, d, now));
        m.updateAppWidget(new ComponentName(c, WidgetDay.class), day(c, d, now));
    }

    private static final String[] VI = {"Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"}, EN = {"Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"};
    private static final String[] MEAL = {"Sáng", "Trưa", "Tối", "Phụ"}, MEAL_EN = {"Breakfast", "Lunch", "Dinner", "Snack"};     // đúng thứ tự SLOTS trong client.html
    private static final int[] ORDER = {0, 1, 3, 2};                                                                             // hiện bữa phụ trước bữa tối

    private static int n(JSONObject d, String k, int i, boolean on) { return WidgetData.num(d, k, i, on); }
    private static String f(int x, boolean en) { return WidgetData.fmt(x, en); }
    private static void show(RemoteViews v, int id, boolean on) { v.setViewVisibility(id, on ? View.VISIBLE : View.GONE); }
    private static int pct(int a, int b) { return b > 0 ? Math.min(100, Math.round(a * 100f / b)) : 0; }

    /** Phần chung: chưa mở plan lần nào thì hiện lời nhắc, trả về null. */
    private static RemoteViews start(Context c, int layout, JSONObject d) {
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        v.setOnClickPendingIntent(R.id.root, WidgetData.open(c));
        show(v, R.id.w_empty, d == null); show(v, R.id.w_full, d != null);
        return v;
    }
    private static void left(RemoteViews v, int left, boolean en, String ok) {
        show(v, R.id.w_left, left >= 0); show(v, R.id.w_over, left < 0);
        v.setTextViewText(R.id.w_left, ok); v.setTextViewText(R.id.w_over, en ? f(-left, true) + " kcal over" : "Dư " + f(-left, false) + " kcal");
    }
    /** Vẽ cung tròn màu trắng, layout tự nhuộm màu (android:tint) nên đổi sáng / tối không phải vẽ lại. Khớp w_ring_bg.xml. */
    private static Bitmap arc(int pct) {
        int S = 426; float k = S / 100f; Bitmap b = Bitmap.createBitmap(S, S, Bitmap.Config.ARGB_8888); if (pct <= 0) return b;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeWidth(9 * k); p.setColor(0xFFFFFFFF);
        new Canvas(b).drawArc(6 * k, 6 * k, 94 * k, 94 * k, -90, 3.6f * pct, false, p);
        return b;
    }
    private static void macros(RemoteViews v, JSONObject d, boolean today, boolean en) {
        one(v, d, "p", today, R.id.w_p0, R.id.w_p, R.id.w_p2, R.id.b_p, en ? "Protein" : "Đạm");
        one(v, d, "c", today, R.id.w_c0, R.id.w_c, R.id.w_c2, R.id.b_c, en ? "Carbs" : "Bột");
        one(v, d, "f", today, R.id.w_f0, R.id.w_f, R.id.w_f2, R.id.b_f, en ? "Fat" : "Mỡ");
    }
    private static void one(RemoteViews v, JSONObject d, String k, boolean today, int name, int now, int goal, int bar, String t) {
        int a = n(d, k, 0, today), b = n(d, k, 1, true);
        v.setTextViewText(name, t); v.setTextViewText(now, "" + a); v.setTextViewText(goal, " / " + b + "g"); v.setProgressBar(bar, 100, pct(a, b), false);
    }

    static RemoteViews ring(Context c, JSONObject d, Calendar now) {
        RemoteViews v = start(c, R.layout.w_ring, d); if (d == null) return v;
        boolean en = WidgetData.en(d); int k = n(d, "k", 0, WidgetData.today(d, now)), goal = n(d, "k", 1, true);
        v.setImageViewBitmap(R.id.ring_ok, arc(pct(k, goal)));
        v.setTextViewText(R.id.w_kcal, f(k, en)); left(v, goal - k, en, "/ " + f(goal, en) + " kcal");
        return v;
    }

    static RemoteViews food(Context c, JSONObject d, Calendar now) {
        RemoteViews v = start(c, R.layout.w_food, d); if (d == null) return v;
        boolean en = WidgetData.en(d), today = WidgetData.today(d, now); int k = n(d, "k", 0, today), goal = n(d, "k", 1, true), left = goal - k;
        v.setImageViewBitmap(R.id.ring_ok, arc(pct(k, goal)));
        v.setTextViewText(R.id.w_kcal, f(Math.abs(left), en)); show(v, R.id.w_left, left >= 0); show(v, R.id.w_over, left < 0);
        v.setTextViewText(R.id.w_left, en ? "kcal left" : "kcal còn lại"); v.setTextViewText(R.id.w_over, en ? "kcal over" : "kcal dư");
        macros(v, d, today, en);
        show(v, R.id.w_st, d.has("s")); v.setTextViewText(R.id.w_steps, f(today ? d.optInt("s") : 0, en) + (en ? " steps" : " bước"));
        return v;
    }

    static RemoteViews day(Context c, JSONObject d, Calendar now) {
        RemoteViews v = start(c, R.layout.w_day, d); if (d == null) return v;
        boolean en = WidgetData.en(d), today = WidgetData.today(d, now); int k = n(d, "k", 0, today), goal = n(d, "k", 1, true);
        int a = now.get(Calendar.DATE), b = now.get(Calendar.MONTH) + 1;
        v.setTextViewText(R.id.date, (en ? EN : VI)[now.get(Calendar.DAY_OF_WEEK) - 1] + ", " + (en ? b + "/" + a : a + "/" + b));
        left(v, goal - k, en, en ? f(goal - k, true) + " kcal left" : "Còn " + f(goal - k, false) + " kcal");
        v.setTextViewText(R.id.w_kcal, f(k, en)); v.setTextViewText(R.id.w_goal, " / " + f(goal, en) + " kcal"); v.setProgressBar(R.id.w_bar, 100, pct(k, goal), false);
        macros(v, d, today, en);
        // 4 bữa: kcal đã ghi. Web cũ chưa gửi mục này thì để trống chỗ đó
        JSONArray m = d.optJSONArray("m"); v.removeAllViews(R.id.meals);
        if (m != null) for (int i : ORDER) {
            int x = today ? m.optInt(i) : 0; RemoteViews r = new RemoteViews(c.getPackageName(), R.layout.w_meal_row);
            r.setTextViewText(R.id.m_name, (en ? MEAL_EN : MEAL)[i]); show(r, R.id.m_kcal, x > 0); show(r, R.id.m_none, x <= 0);
            r.setTextViewText(R.id.m_kcal, f(x, en) + " kcal"); r.setTextViewText(R.id.m_none, en ? "Not logged" : "Chưa ghi");
            v.addView(R.id.meals, r);
        }
        String w = d.optString("w");
        v.setViewVisibility(R.id.w_gym, w.isEmpty() ? View.INVISIBLE : View.VISIBLE); v.setTextViewText(R.id.w_work, w);
        show(v, R.id.w_st, d.has("s")); v.setTextViewText(R.id.w_steps, f(today ? d.optInt("s") : 0, en));
        int sl = today ? (int) Math.round(d.optDouble("sl", 0) * 60) : 0;
        show(v, R.id.w_sl, sl > 0); v.setTextViewText(R.id.w_sleep, sl / 60 + (en ? "h " : "g ") + sl % 60 + (en ? "m" : "p"));
        return v;
    }
}
