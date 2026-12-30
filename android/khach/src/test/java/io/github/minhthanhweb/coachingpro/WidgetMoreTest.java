package io.github.minhthanhweb.coachingpro;

import static org.junit.Assert.*;

import android.app.Application;
import android.graphics.*;
import android.view.*;
import android.widget.*;

import org.json.*;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.*;

import java.io.*;
import java.util.Calendar;

/** Vẽ 3 widget thêm ra build/widget/ để xem, và kiểm số. */
@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = 35, qualifiers = "w400dp-h800dp-xhdpi")
public class WidgetMoreTest {
    final Application app = RuntimeEnvironment.getApplication();
    static Calendar at(int day, int h, int m) { Calendar c = Calendar.getInstance(); c.clear(); c.set(2026, 11, day, h, m); return c; }
    static String t(View v, int id) { return ((TextView) v.findViewById(id)).getText().toString(); }
    static boolean on(View v, int id) { return v.findViewById(id).getVisibility() == View.VISIBLE; }
    View draw(RemoteViews r, int w, int h, String file) throws Exception {
        View v = r.apply(app, new FrameLayout(app));
        v.measure(View.MeasureSpec.makeMeasureSpec(w * 2, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h * 2, View.MeasureSpec.EXACTLY)); v.layout(0, 0, w * 2, h * 2);
        Bitmap b = Bitmap.createBitmap(w * 2, h * 2, Bitmap.Config.ARGB_8888); v.draw(new Canvas(b));
        File f = new File("build/widget/" + file + ".png"); f.getParentFile().mkdirs();
        try (FileOutputStream o = new FileOutputStream(f)) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
        return v;
    }

    static JSONObject data(String lang) throws Exception {
        return new JSONObject("{\"day\":\"2026-12-30\",\"k\":[1240,2100],\"p\":[98,160],\"c\":[128,220],\"f\":[37,64],\"s\":8240,\"m\":[420,620,0,200],\"w\":\"Ngực, tay sau\",\"sl\":7.3}").put("lang", lang);
    }
    void all(String x, String lang) throws Exception {
        JSONObject d = data(lang); Calendar now = at(30, 14, 20); boolean vi = lang.equals("vi");
        View r = draw(WidgetMore.ring(app, d, now), 165, 165, "vong" + x); assertEquals(vi ? "1.240" : "1,240", t(r, R.id.w_kcal));
        View f = draw(WidgetMore.food(app, d, now), 340, 165, "an" + x); assertEquals("860", t(f, R.id.w_kcal)); assertEquals(vi ? "8.240 bước" : "8,240 steps", t(f, R.id.w_steps));
        View y = draw(WidgetMore.day(app, d, now), 340, 350, "ngay" + x); assertEquals(4, ((ViewGroup) y.findViewById(R.id.meals)).getChildCount()); assertEquals(vi ? "7g 18p" : "7h 18m", t(y, R.id.w_sleep));
    }
    @Test public void light() throws Exception { all("-sang", "vi"); }
    @Test @Config(qualifiers = "w400dp-h800dp-night-xhdpi") public void dark() throws Exception { all("-toi", "vi"); }
    @Test public void english() throws Exception { all("-en", "en"); }
    @Test public void states() throws Exception {
        JSONObject d = data("vi"); Calendar next = at(31, 0, 5);
        View y = draw(WidgetMore.day(app, d, next), 300, 300, "ngay-moi"); assertEquals("0", t(y, R.id.w_kcal)); assertFalse(on(y, R.id.w_sl)); assertEquals("Thứ 5, 31/12", t(y, R.id.date));
        assertEquals("0", t(draw(WidgetMore.ring(app, d, next), 140, 140, "vong-moi"), R.id.w_kcal));
        d.put("k", new JSONArray("[2350,2100]")); View o = draw(WidgetMore.ring(app, d, at(30, 22, 0)), 165, 165, "vong-du"); assertEquals("Dư 250 kcal", t(o, R.id.w_over)); assertFalse(on(o, R.id.w_left));
        assertEquals("250", t(draw(WidgetMore.food(app, d, at(30, 22, 0)), 300, 140, "an-du"), R.id.w_kcal));
        JSONObject old = new JSONObject("{\"day\":\"2026-12-30\",\"k\":[1240,2100],\"p\":[98,160],\"c\":[128,220],\"f\":[37,64]}");      // web cũ, chưa có số bước
        View w = draw(WidgetMore.day(app, old, at(30, 14, 0)), 340, 350, "ngay-web-cu"); assertFalse(on(w, R.id.w_st)); assertFalse(on(w, R.id.w_gym));
        for (RemoteViews r : new RemoteViews[]{WidgetMore.ring(app, null, next), WidgetMore.food(app, null, next), WidgetMore.day(app, null, next)}) assertTrue(on(draw(r, 165, 165, "trong-" + r.getLayoutId()), R.id.w_empty));
    }
}
