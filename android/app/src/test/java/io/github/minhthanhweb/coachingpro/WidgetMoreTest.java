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

    static final String[][] W = {{"06:00", "09:30", "17:00", "18:00"}, {"06:00", "07:00", "09:30", "17:00", "18:00", "19:30"}, {"06:00", "09:30", "17:00", "18:00", "19:30"},
            {"05:00", "06:00", "07:00", "09:30", "16:00", "17:00", "18:00", "19:30"}, {"06:00", "09:30", "17:00"}, {"08:00"}, {}};
    static final String[] N = {"Nguyễn Thị Lan", "Trần Văn Hùng", "Lê Minh Anh", "Phạm Quốc Bảo", "Thu Hà"};
    /** Tuần 28/12 tới 3/1, hôm nay là Thứ 4 30/12, đã dạy 2 buổi. */
    static JSONObject data(String lang) throws Exception {
        JSONObject days = new JSONObject();
        for (int i = 0; i < 7; i++) { JSONArray a = new JSONArray(); Calendar c = at(28 + i, 0, 0);
            for (int k = 0; k < W[i].length; k++) a.put(new JSONObject().put("s", W[i][k] + " - " + (Integer.parseInt(W[i][k].substring(0, 2)) + 1) + W[i][k].substring(2)).put("n", N[k % 5]).put("b", "3/24").put("st", i < 2 || (i == 2 && k < 2) ? "done" : "scheduled"));
            days.put(String.format(java.util.Locale.US, "%tF", c), a); }
        return new JSONObject().put("lang", lang).put("from", "2026-12-30").put("to", "2027-01-12").put("days", days);
    }
    void all(String x, String lang) throws Exception {
        JSONObject d = data(lang); Calendar now = at(30, 14, 20); boolean vi = lang.equals("vi");
        View c = draw(WidgetMore.count(app, d, now), 165, 165, "dem" + x);
        assertEquals("Lê Minh Anh", t(c, R.id.name)); assertTrue(on(c, R.id.clock)); assertEquals(vi ? "tới buổi 17:00" : "until 17:00", t(c, R.id.to));
        assertEquals(160 * 60000L, ((Chronometer) c.findViewById(R.id.clock)).getBase() - android.os.SystemClock.elapsedRealtime(), 2000);
        View y = draw(WidgetMore.days(app, d, now), 340, 165, "2ngay" + x);
        assertEquals(3, ((ViewGroup) y.findViewById(R.id.rows1)).getChildCount()); assertEquals(vi ? "và 5 buổi nữa" : "and 5 more", t(y, R.id.more2));
        View w = draw(WidgetMore.week(app, d, now), 340, 350, "tuan" + x);
        assertEquals(vi ? "Đã dạy 12/27 buổi" : "12 of 27 done", t(w, R.id.count));
        ViewGroup r = w.findViewById(R.id.rows); assertEquals(7, r.getChildCount()); assertEquals("+3", t(((ViewGroup) r.getChildAt(3).findViewById(R.id.chips)).getChildAt(5), R.id.chip));
    }
    @Test public void light() throws Exception { all("-sang", "vi"); }
    @Test @Config(qualifiers = "w400dp-h800dp-night-xhdpi") public void dark() throws Exception { all("-toi", "vi"); }
    @Test public void english() throws Exception { all("-en", "en"); }
    @Test public void states() throws Exception {
        JSONObject d = data("vi");
        View b = draw(WidgetMore.count(app, d, at(30, 17, 25)), 150, 150, "dem-dang-day"); assertEquals("Đang dạy, còn", t(b, R.id.label)); assertEquals("tới 18:00", t(b, R.id.to));
        View e = draw(WidgetMore.count(app, d, at(30, 21, 0)), 165, 165, "dem-mai"); assertEquals("Ngày mai", t(e, R.id.label)); assertEquals("05:00", t(e, R.id.time)); assertFalse(on(e, R.id.clock));
        View z = draw(WidgetMore.days(app, d, at(30, 21, 0)), 300, 150, "2ngay-xong"); assertEquals("Đã dạy xong", t(z, R.id.more1));
        for (RemoteViews r : new RemoteViews[]{WidgetMore.count(app, null, at(30, 9, 0)), WidgetMore.days(app, null, at(30, 9, 0)), WidgetMore.week(app, null, at(30, 9, 0))}) assertNotNull(draw(r, 300, 150, "trong-" + r.getLayoutId()));
        assertEquals("", t(draw(WidgetMore.week(app, new JSONObject().put("days", new JSONObject()), at(30, 9, 0)), 300, 260, "tuan-nghi"), R.id.count));
    }
}
