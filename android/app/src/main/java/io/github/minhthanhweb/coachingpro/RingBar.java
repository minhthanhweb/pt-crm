package io.github.minhthanhweb.coachingpro;

import android.app.Activity;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Thanh "Hết giờ nghỉ" với nút Dừng ở đầu màn hình, hiện khi mở app trong lúc đang rung. */
final class RingBar {
    /** Gọi một lần trong onCreate, box = khung chứa trang web. */
    static void attach(Activity a, FrameLayout box) {
        LinearLayout b = new LinearLayout(a);
        b.setId(R.id.ring); b.setGravity(Gravity.CENTER_VERTICAL); b.setPadding(dp(a, 20), dp(a, 8), dp(a, 8), dp(a, 8)); b.setElevation(dp(a, 8)); b.setVisibility(View.GONE);
        b.setBackground(round(a, 0xFF000000, 32)); ((GradientDrawable) b.getBackground()).setStroke(dp(a, 1), 0x40FFFFFF);
        TextView t = text(a, 0xFFFFFFFF, 17); t.setId(R.id.ring_text); t.setFontFeatureSettings("tnum"); t.setPadding(0, 0, dp(a, 16), 0);
        TextView s = text(a, 0xFF111111, 16); s.setId(R.id.ring_stop); s.setGravity(Gravity.CENTER); s.setMinWidth(dp(a, 88)); s.setBackground(round(a, 0xFFFFFFFF, 24));
        s.setOnClickListener(v -> TimerBar.action(a, "quiet", System.currentTimeMillis()));
        b.addView(t); b.addView(s, new LinearLayout.LayoutParams(-2, dp(a, 48)));
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.CENTER_HORIZONTAL); p.topMargin = dp(a, 40);
        box.addView(b, p);
        Runnable[] tick = new Runnable[1];
        tick[0] = () -> {
            b.removeCallbacks(tick[0]);
            boolean on = Buzz.ringing();
            b.setVisibility(on ? View.VISIBLE : View.GONE);
            if (!on) return;
            boolean en = TimerBar.sp(a).getBoolean("en", false); long sec = Buzz.since() / 1000;
            t.setText((en ? "Rest is over  " : "Hết giờ nghỉ  ") + sec / 60 + ":" + (sec % 60 < 10 ? "0" : "") + sec % 60); s.setText(en ? "Stop" : "Dừng");
            WindowInsets in = box.getRootWindowInsets();       // nằm dưới giờ / pin; WebView cũ thì box đã chừa sẵn
            p.topMargin = dp(a, 8) + (in == null || box.getPaddingTop() > 0 ? 0 : in.getSystemWindowInsetTop()); b.setLayoutParams(p);
            b.bringToFront(); b.postDelayed(tick[0], 1000);
        };
        b.addOnAttachStateChangeListener(new View.OnAttachStateChangeListener() {
            @Override public void onViewAttachedToWindow(View v) { Buzz.watch(tick[0]); tick[0].run(); }
            @Override public void onViewDetachedFromWindow(View v) { Buzz.unwatch(tick[0]); b.removeCallbacks(tick[0]); }
        });
    }
    private static TextView text(Activity a, int color, int sp) {
        TextView t = new TextView(a); t.setTextColor(color); t.setTextSize(sp); t.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL)); t.setMaxLines(1); return t;
    }
    private static GradientDrawable round(Activity a, int color, int r) { GradientDrawable g = new GradientDrawable(); g.setColor(color); g.setCornerRadius(dp(a, r)); return g; }
    private static int dp(Activity a, int v) { return Math.round(v * a.getResources().getDisplayMetrics().density); }
}
