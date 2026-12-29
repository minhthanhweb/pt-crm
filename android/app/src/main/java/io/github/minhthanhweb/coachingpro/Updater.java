package io.github.minhthanhweb.coachingpro;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Calendar;

/** Hỏi web xem có APK mới không (apk/version.json). Android chỉ cho cài đè nếu file ký cùng khóa. */
final class Updater {
    static final String BASE = "https://minhthanhweb.github.io/pt-crm/apk/";      // tên file: res/values/strings.xml của từng app
    private static final long GAP = 3600000L, LATER = 24 * 3600000L;

    static final class Info { int code; String name, notes; }

    /** null = đang là bản mới nhất hoặc file không đọc được. */
    static Info newer(String json, int mine) {
        try {
            JSONObject o = new JSONObject(json);
            Info i = new Info(); i.code = o.getInt("code"); i.name = o.optString("name"); i.notes = o.optString("notes");
            return i.code > mine ? i : null;
        } catch (Exception e) { return null; }
    }

    static void check(Activity a) {
        SharedPreferences p = a.getSharedPreferences("update", 0);
        long now = System.currentTimeMillis();
        if (now - p.getLong("checked", 0) < GAP || now < p.getLong("later", 0)) return;
        new Thread(() -> {
            try {
                HttpURLConnection h = open(BASE + a.getString(R.string.version_file) + "?t=" + now);
                ByteArrayOutputStream o = new ByteArrayOutputStream(); copy(h.getInputStream(), o);
                Info i = newer(o.toString("UTF-8"), a.getPackageManager().getPackageInfo(a.getPackageName(), 0).versionCode);
                if (i == null) p.edit().putLong("checked", now).apply();
                else a.runOnUiThread(() -> ask(a, i));
            } catch (Exception e) { /* mất mạng: lần mở sau hỏi lại */ }
        }).start();
    }

    private static boolean asking;
    private static void ask(Activity a, Info i) {
        if (asking || a.isFinishing() || a.isDestroyed()) return;
        asking = true;
        boolean en = WidgetData.en(WidgetData.load(a, Calendar.getInstance()));
        new AlertDialog.Builder(a).setTitle((en ? "New version " : "Có bản mới ") + i.name).setMessage(i.notes)
                .setPositiveButton(en ? "Update" : "Cập nhật", (d, w) -> {
                    Toast.makeText(a, en ? "Downloading…" : "Đang tải bản mới…", Toast.LENGTH_LONG).show();
                    Context c = a.getApplicationContext();
                    new Thread(() -> { try { install(c); } catch (Exception e) { a.runOnUiThread(() -> browser(a)); } }).start();
                })
                .setNegativeButton(en ? "Later" : "Để sau", (d, w) -> a.getSharedPreferences("update", 0).edit().putLong("later", System.currentTimeMillis() + LATER).apply())
                .setOnDismissListener(d -> asking = false).show();
    }

    private static void install(Context c) throws Exception {
        HttpURLConnection h = open(BASE + c.getString(R.string.apk_file));
        PackageInstaller pi = c.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        sp.setAppPackageName(c.getPackageName());
        int id = pi.createSession(sp);
        try (PackageInstaller.Session s = pi.openSession(id)) {
            try (InputStream in = h.getInputStream(); OutputStream o = s.openWrite("app", 0, -1)) { copy(in, o); s.fsync(o); }
            int mutable = android.os.Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0;   // Android điền kết quả vào intent này
            s.commit(PendingIntent.getBroadcast(c, 5, new Intent(c, InstallReceiver.class), PendingIntent.FLAG_UPDATE_CURRENT | mutable).getIntentSender());
        } catch (Exception e) { try { pi.abandonSession(id); } catch (Exception x) { /* đã đóng */ } throw e; }
    }

    /** Cách dự phòng: tải bằng trình duyệt. */
    static void browser(Context c) {
        try { c.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(BASE + c.getString(R.string.apk_file))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { /* không có trình duyệt */ }
    }

    private static HttpURLConnection open(String u) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection();
        h.setConnectTimeout(15000); h.setReadTimeout(30000); h.setUseCaches(false);
        if (h.getResponseCode() != 200) throw new java.io.IOException("HTTP " + h.getResponseCode());
        return h;
    }
    private static void copy(InputStream in, OutputStream o) throws Exception { byte[] b = new byte[16384]; int k; while ((k = in.read(b)) > 0) o.write(b, 0, k); }
}
