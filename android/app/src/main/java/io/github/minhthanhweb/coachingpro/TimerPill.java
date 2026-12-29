package io.github.minhthanhweb.coachingpro;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowManager;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.Locale;

/** Thanh đồng hồ nổi kiểu Dynamic Island, tự vẽ nên hãng máy nào cũng hiện. Chạm = mở app, kéo = dời chỗ, ô vuông = dừng. */
final class TimerPill {
    private static final Handler H = new Handler(Looper.getMainLooper());
    private static View pill;
    private static boolean over;          // đang báo hết giờ
    private static WindowManager.LayoutParams lp;

    static boolean allowed(Context c) { return Settings.canDrawOverlays(c); }

    static String text(long start, long end, long now) {
        long s = end > 0 ? Math.max(0, (end - now + 999) / 1000) : Math.max(0, (now - start) / 1000);
        return s >= 3600 ? String.format(Locale.US, "%d:%02d:%02d", s / 3600, s / 60 % 60, s % 60) : String.format(Locale.US, "%02d:%02d", s / 60, s % 60);
    }

    /** Vẽ theo trạng thái đang lưu của TimerBar. Gọi lại được nhiều lần. */
    static void sync(Context ctx) { Context c = ctx.getApplicationContext(); H.post(() -> { if (over) hideNow(c); if (running(c) && allowed(c)) show(c); else hideNow(c); }); }
    static void done(Context ctx) {
        Context c = ctx.getApplicationContext();
        H.post(() -> {
            if (pill == null) return;
            H.removeCallbacksAndMessages(null); over = true;
            ((TextView) pill.findViewById(R.id.p_time)).setText(TimerBar.sp(c).getBoolean("en", false) ? "Rest over" : "Hết giờ nghỉ");
            ((GradientDrawable) pill.getBackground()).setColor(0xFF0B8F63);
            H.postDelayed(() -> sync(c), Buzz.TOTAL);      // rung xong thì ẩn; bấm ô vuông hoặc chạm vào để tắt sớm
        });
    }

    private static boolean running(Context c) { return TimerBar.sp(c).getLong("start", 0) > 0 || TimerBar.sp(c).getLong("end", 0) > 0; }

    private static void show(Context c) {
        if (pill == null) {
            View v = build(c);
            SharedPreferences p = c.getSharedPreferences("pill", 0);
            lp = new WindowManager.LayoutParams(-2, -2, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN, PixelFormat.TRANSLUCENT);
            lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
            lp.x = p.getInt("x", 0); lp.y = p.getInt("y", statusBar(c) + dp(c, 6));
            try { c.getSystemService(WindowManager.class).addView(v, lp); pill = v; } catch (Exception e) { return; }
        }
        tick(c);
    }

    private static void tick(Context c) {
        H.removeCallbacksAndMessages(null);
        if (pill == null) return;
        if (!running(c)) { hideNow(c); return; }
        SharedPreferences p = TimerBar.sp(c);
        long now = System.currentTimeMillis(), start = p.getLong("start", 0), end = p.getLong("end", 0);
        ((TextView) pill.findViewById(R.id.p_time)).setText(text(start, end, now));
        long into = end > 0 ? Math.max(0, end - now) % 1000 : 1000 - (now - start) % 1000;   // đổi số đúng lúc sang giây mới
        H.postDelayed(() -> tick(c), Math.max(50, into + 5));
    }

    private static void hideNow(Context c) {
        H.removeCallbacksAndMessages(null); over = false;
        if (pill == null) return;
        try { c.getSystemService(WindowManager.class).removeView(pill); } catch (Exception e) { /* đã gỡ */ }
        pill = null;
    }

    static View build(Context c) {
        LinearLayout b = new LinearLayout(c);
        b.setGravity(Gravity.CENTER_VERTICAL); b.setPadding(dp(c, 14), 0, dp(c, 4), 0); b.setMinimumHeight(dp(c, 44));
        GradientDrawable g = new GradientDrawable(); g.setColor(0xFF000000); g.setCornerRadius(dp(c, 22)); g.setStroke(dp(c, 1), 0x33FFFFFF);
        b.setBackground(g);
        ImageView i = new ImageView(c); i.setImageResource(R.drawable.ic_timer); i.setColorFilter(0xFF3ECB97);
        b.addView(i, new LinearLayout.LayoutParams(dp(c, 20), dp(c, 20)));
        TextView t = new TextView(c); t.setId(R.id.p_time); t.setTextColor(0xFFFFFFFF); t.setTextSize(18); t.setText("00:00");
        t.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL)); t.setFontFeatureSettings("tnum"); t.setPadding(dp(c, 8), 0, dp(c, 10), 0);
        b.addView(t);
        ImageView s = new ImageView(c); s.setId(R.id.p_stop); s.setImageResource(R.drawable.ic_stop); s.setPadding(dp(c, 14), dp(c, 14), dp(c, 14), dp(c, 14));
        s.setContentDescription(TimerBar.sp(c).getBoolean("en", false) ? "Stop" : "Dừng");
        s.setOnClickListener(v -> TimerBar.action(c, over ? "quiet" : TimerBar.sp(c).getLong("end", 0) > 0 ? "stop_cd" : "stop_sw", System.currentTimeMillis()));
        b.addView(s, new LinearLayout.LayoutParams(dp(c, 44), dp(c, 44)));
        b.setOnClickListener(v -> c.startActivity(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)));
        drag(c, b);
        return b;
    }

    @SuppressLint("ClickableViewAccessibility")
    private static void drag(Context c, View b) {
        int slop = ViewConfiguration.get(c).getScaledTouchSlop();
        float[] d = new float[2]; int[] o = new int[2]; boolean[] moved = new boolean[1];
        b.setOnTouchListener((v, e) -> {
            if (lp == null) return false;
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN: d[0] = e.getRawX(); d[1] = e.getRawY(); o[0] = lp.x; o[1] = lp.y; moved[0] = false; return true;
                case MotionEvent.ACTION_MOVE:
                    if (!moved[0] && Math.hypot(e.getRawX() - d[0], e.getRawY() - d[1]) < slop) return true;
                    moved[0] = true; lp.x = o[0] + (int) (e.getRawX() - d[0]); lp.y = Math.max(0, o[1] + (int) (e.getRawY() - d[1]));
                    if (pill == v) c.getSystemService(WindowManager.class).updateViewLayout(v, lp);
                    return true;
                case MotionEvent.ACTION_UP:
                    if (moved[0]) c.getSharedPreferences("pill", 0).edit().putInt("x", lp.x).putInt("y", lp.y).apply(); else v.performClick();
                    return true;
                default: return true;
            }
        });
    }

    private static int dp(Context c, int v) { return Math.round(v * c.getResources().getDisplayMetrics().density); }
    private static int statusBar(Context c) { int id = c.getResources().getIdentifier("status_bar_height", "dimen", "android"); return id > 0 ? c.getResources().getDimensionPixelSize(id) : dp(c, 28); }
}
