package io.github.minhthanhweb.coachingpro;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** App khách: dán link plan một lần, sau đó mở thẳng trang khách (client.html) đang chạy trên web. */
public class MainActivity extends Activity {
    private static final String HOST = PlanLink.HOST;
    private static final int PICK = 7;
    private WebView web;
    private FrameLayout box;
    private View key;                 // màn dán link, null = đang ẩn
    private String bridgeJs, khachJs, takeJs, giveJs;
    private boolean shown, fresh;
    private android.app.AlertDialog out;     // hộp hỏi đăng xuất
    private ValueCallback<Uri[]> picking;
    private Uri photo;                // ảnh đang chụp cho mục Ảnh tiến độ
    private final Handler h = new Handler(Looper.getMainLooper());

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        bridgeJs = asset("bridge.js"); khachJs = asset("khach.js"); takeJs = asset("rest-take.js"); giveJs = asset("rest-give.js");
        box = new FrameLayout(this);
        setContentView(box); RingBar.attach(this, box);
        bars();
        // Tràn toàn màn hình: web tự chừa chỗ cho giờ / pin bằng safe-area. WebView cũ không báo được safe-area thì chừa viền như trước.
        boolean full = webMajor() >= 136;
        box.setOnApplyWindowInsetsListener((v, in) -> {
            if (Build.VERSION.SDK_INT < 30) {
                v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
                return in.consumeSystemWindowInsets();
            }
            int bars = WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout(), ime = WindowInsets.Type.ime();
            Insets i = in.getInsets(bars | ime);
            if (!full) {
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return new WindowInsets.Builder(in).setInsets(bars, Insets.NONE).setInsets(ime, Insets.NONE).build();
            }
            if (!in.isVisible(ime)) { v.setPadding(0, 0, 0, 0); return in; }
            Insets s = in.getInsets(bars);     // đang gõ: chỉ chừa bàn phím ở dưới
            v.setPadding(0, 0, 0, i.bottom);
            return new WindowInsets.Builder(in).setInsets(bars, Insets.of(s.left, s.top, s.right, 0)).setInsets(ime, Insets.NONE).build();
        });

        makeWeb();
        if (link() == null) askLink();
        else { if (b == null || web.restoreState(b) == null) web.loadUrl(link()); askNotify(); if ("link".equals(getIntent().getAction()) && b == null) askLink(); }
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); if ("link".equals(i.getAction())) askLink(); }

    /* ---- Link plan: như chìa khóa mở app, nhớ trên máy ---- */
    private String link() { return getSharedPreferences("khach", 0).getString("link", null); }

    private void askLink() {
        if (key != null) return;
        key = getLayoutInflater().inflate(R.layout.key, box, false);
        key.setOnApplyWindowInsetsListener((v, in) -> {      // chừa giờ / pin, thanh vuốt
            v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
            return in;
        });
        box.addView(key); key.requestApplyInsets(); barText(night());
        View in = key.findViewById(R.id.k_box);
        int max = Math.round(440 * getResources().getDisplayMetrics().density);      // máy tính bảng, xoay ngang: không kéo dài hết màn
        key.addOnLayoutChangeListener((v, l, t, r, bt, a, c, d, e) -> { int w = r - l > max ? max : -1; if (in.getLayoutParams().width != w) { in.getLayoutParams().width = w; in.post(in::requestLayout); } });
        EditText f = key.findViewById(R.id.k_in);
        key.findViewById(R.id.k_paste).setOnClickListener(v -> {
            ClipData c = getSystemService(ClipboardManager.class).getPrimaryClip();
            CharSequence s = c == null || c.getItemCount() == 0 ? null : c.getItemAt(0).coerceToText(this);
            if (s == null || s.toString().trim().isEmpty()) { bad(R.string.k_empty); return; }
            f.setText(s.toString().trim()); openLink(s.toString());
        });
        key.findViewById(R.id.k_open).setOnClickListener(v -> openLink(f.getText().toString()));
        f.setOnEditorActionListener((v, a, e) -> { openLink(f.getText().toString()); return true; });
    }
    private void bad(int msg) { TextView t = key.findViewById(R.id.k_err); t.setText(msg); t.setVisibility(View.VISIBLE); }

    private void openLink(String s) {
        String u = PlanLink.parse(s);
        if (u == null) { bad(R.string.k_bad); return; }
        if (!u.equals(link())) WidgetData.save(this, "", java.util.Calendar.getInstance());     // link khác: xóa số của plan cũ trên widget
        getSharedPreferences("khach", 0).edit().putString("link", u).apply();
        getSystemService(InputMethodManager.class).hideSoftInputFromWindow(key.getWindowToken(), 0);
        box.removeView(key); key = null; fresh = true;
        web.loadUrl(u); askNotify();
    }

    /** Bấm logo trên trang: hỏi lại rồi quên link, về màn dán link. Số khách đã ghi (trong web) giữ nguyên, dán lại link là thấy. */
    private void askLogout(boolean en) {
        if (key != null || link() == null || isFinishing() || isDestroyed() || (out != null && out.isShowing())) return;
        out = new android.app.AlertDialog.Builder(this).setTitle(en ? R.string.out_title_en : R.string.out_title).setMessage(en ? R.string.out_msg_en : R.string.out_msg)
                .setPositiveButton(en ? R.string.out_yes_en : R.string.out_yes, (d, w) -> logout()).setNegativeButton(en ? R.string.out_no_en : R.string.out_no, null).show();
    }
    private void logout() {
        getSharedPreferences("khach", 0).edit().remove("link").apply();
        WidgetData.save(this, "", java.util.Calendar.getInstance());
        fresh = true; web.loadUrl("about:blank"); askLink();
    }

    private void askNotify() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 8);
        else h.postDelayed(this::askLive, 2500);
    }

    @Override public void onRequestPermissionsResult(int q, String[] p, int[] r) { super.onRequestPermissionsResult(q, p, r); if (q == 8) askLive();
        if (q == Steps.ASK) { if (Steps.state(this).equals("ok")) Steps.read(this, this::steps); else steps("{\"no\":true}"); }
        if (q == Sleep.ASK) { if (Sleep.state(this).equals("ok")) Sleep.read(this, this::sleep); else sleep("{\"no\":true}"); }
    }
    private void steps(String json) { if (!isDestroyed()) web.evaluateJavascript("window.__ptSteps&&__ptSteps(" + json + ")", null); }
    private void sleep(String json) { if (!isDestroyed()) web.evaluateJavascript("window.__ptSleep&&__ptSleep(" + json + ")", null); }

    /** Hỏi một lần: cho đồng hồ nghỉ lên thanh của máy (Android 16). OPPO / OnePlus / realme tắt sẵn công tắc này với từng app và có thể không báo cho app biết. */
    private void askLive() {
        android.content.SharedPreferences p = getSharedPreferences("khach", 0);
        if (Build.VERSION.SDK_INT < 36 || isFinishing() || isDestroyed() || p.getBoolean("live_asked", false)) return;
        android.app.NotificationManager nm = getSystemService(android.app.NotificationManager.class);
        boolean oplus = java.util.Arrays.asList("oppo", "oneplus", "realme").contains(Build.MANUFACTURER.toLowerCase(java.util.Locale.ROOT));
        if (!nm.areNotificationsEnabled() || (nm.canPostPromotedNotifications() && !oplus)) return;
        p.edit().putBoolean("live_asked", true).apply();
        new android.app.AlertDialog.Builder(this).setTitle(R.string.live_title).setMessage(R.string.live_msg)
                .setPositiveButton(R.string.live_on, (d, w) -> {
                    if (!settings("android.settings.APP_NOTIFICATION_PROMOTION_SETTINGS") && !settings(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)) toast(getString(R.string.live_manual));
                }).setNegativeButton(R.string.live_no, null).show();
    }
    private boolean settings(String action) {
        try { startActivity(new Intent(action).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName())); return true; }
        catch (ActivityNotFoundException | SecurityException e) { return false; }
    }

    private void makeWeb() {
        web = new WebView(this);
        box.addView(web, new FrameLayout.LayoutParams(-1, -1));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "PTNative");
        web.addJavascriptInterface(new Khach(), "PTKhach");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!r.isForMainFrame() || (HOST.equals(u.getHost()) && "https".equals(u.getScheme()))) return false;
                external(u); return true;       // YouTube, Zalo, link ngoài: mở bằng app tương ứng
            }
            @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap f) { inject(v, url); }
            @Override public void onPageFinished(WebView v, String url) { inject(v, url); if (fresh) { fresh = false; v.clearHistory(); } }
            // Máy thiếu bộ nhớ có thể tắt phần hiển thị web: tạo lại thay vì để cả app văng
            @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
                if (v != web || isDestroyed()) return true;
                box.removeView(v); v.destroy(); makeWeb(); if (link() != null) web.loadUrl(link()); if (key != null) key.bringToFront();
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width,viewport-fit=cover'><body style='font:16px sans-serif;padding:calc(32px + env(safe-area-inset-top)) 32px 32px'><p>Không mở được app. Kiểm tra mạng rồi thử lại.</p><p><a href='" + link() + "'>Thử lại</a></p><p><a href='#' onclick='PTKhach.changeLink()'>Đổi link plan</a></p>", "text/html", "utf-8", null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picking != null) picking.onReceiveValue(null);
                picking = cb;
                Intent i = p.createIntent(); String[] ok = p.getAcceptTypes();
                if (i.getType() == null || i.getType().startsWith(".")) i.setType("*/*");   // ".json" không phải kiểu file Android hiểu
                photo = null;
                if (ok != null && ok.length > 0 && ok[0].startsWith("image/")) i = camera(i);
                try { startActivityForResult(i, PICK); } catch (ActivityNotFoundException e) { picking = null; return false; }
                return true;
            }
            // target="_blank": lấy địa chỉ qua một WebView tạm rồi mở ra ngoài
            @Override public boolean onCreateWindow(WebView v, boolean dialog, boolean gesture, android.os.Message msg) {
                if (!gesture) return false;
                WebView t = new WebView(MainActivity.this);
                t.setWebViewClient(new WebViewClient() {
                    @Override public boolean shouldOverrideUrlLoading(WebView x, WebResourceRequest r) { external(r.getUrl()); x.post(x::destroy); return true; }
                });
                ((WebView.WebViewTransport) msg.obj).setWebView(t); msg.sendToTarget();
                return true;
            }
        });
        s.setSupportMultipleWindows(true);
    }

    private void inject(WebView v, String url) { if (url != null && url.startsWith("https://" + HOST + "/")) { v.evaluateJavascript(bridgeJs, null); v.evaluateJavascript(khachJs, null); } }

    /** Chọn ảnh có sẵn, kèm nút chụp mới. Ảnh chụp nằm trong thư viện của máy. */
    private Intent camera(Intent pick) {
        try {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, "tien-do-" + System.currentTimeMillis() + ".jpg"); v.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
            photo = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, photo).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            cam.setClipData(ClipData.newRawUri("", photo));
            return Intent.createChooser(pick, null).putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cam});
        } catch (Exception e) { photo = null; return pick; }
    }

    private static int webMajor() {
        try { return Integer.parseInt(WebView.getCurrentWebViewPackage().versionName.split("\\.")[0]); } catch (Exception e) { return 0; }
    }

    /** Nền trong suốt sau giờ / pin và thanh vuốt; màu chữ giờ / pin theo nền app (bridge.js báo sang). */
    private void bars() {
        android.view.Window w = getWindow();
        box.setBackgroundColor(getColor(R.color.bg));
        w.setStatusBarColor(Color.TRANSPARENT); w.setNavigationBarColor(Color.TRANSPARENT);
        w.setStatusBarContrastEnforced(false); w.setNavigationBarContrastEnforced(false);
        android.view.WindowManager.LayoutParams lp = w.getAttributes();
        lp.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        w.setAttributes(lp);
        barText(night());
    }
    private boolean night() { return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES; }
    private void barText(boolean dark) {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | (dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR));
    }
    @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); pageBars(); }
    private void pageBars() { web.evaluateJavascript("window.__ptBars&&__ptBars(true)", null); }

    private void external(Uri u) {
        String s = u.getScheme();
        if (s == null || s.equals("javascript") || s.equals("file") || s.equals("content") || s.equals("data") || s.equals("blob") || s.equals("about")) return;
        try {
            Intent i = s.equals("intent") ? Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME) : new Intent(Intent.ACTION_VIEW, u);
            i.setComponent(null); i.setSelector(null); i.addCategory(Intent.CATEGORY_BROWSABLE);
            startActivity(i);
        } catch (Exception e) { toast("Không có app nào mở được liên kết này"); }
    }

    @Override protected void onResume() { super.onResume(); web.onResume(); }
    // App ẩn / hiện lại: chuyển đồng hồ nghỉ qua lại giữa web và thanh thời gian của Android
    @Override protected void onStart() {
        super.onStart(); shown = true;
        Updater.check(this);
        web.evaluateJavascript(giveJs + "(" + TimerBar.stopped(this, "sw_ms") + "," + TimerBar.stopped(this, "cd_ms") + ")", r -> {
            if (r != null && r.contains("ok")) TimerBar.hide(getApplicationContext());
        });
    }
    @Override protected void onStop() {
        shown = false;
        web.evaluateJavascript(khachJs, null);       // ra khỏi app: chốt số mới nhất cho widget
        if (getSystemService(android.app.NotificationManager.class).areNotificationsEnabled())
            web.evaluateJavascript(takeJs, r -> {
                try { String v = new JSONArray("[" + r + "]").optString(0, ""); if (!shown && v.startsWith("{")) TimerBar.show(getApplicationContext(), v); }
                catch (Exception e) { /* không có đồng hồ */ }
            });
        web.onPause(); super.onStop();
    }
    @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); }
    @Override protected void onDestroy() { h.removeCallbacksAndMessages(null); box.removeAllViews(); web.destroy(); super.onDestroy(); }
    @Override public void onBackPressed() { if (key != null && link() != null) { box.removeView(key); key = null; pageBars(); } else if (key == null && web.canGoBack()) web.goBack(); else moveTaskToBack(true); }

    @Override protected void onActivityResult(int q, int code, Intent data) {
        super.onActivityResult(q, code, data);
        if (q != PICK || picking == null) return;
Uri[] got = WebChromeClient.FileChooserParams.parseResult(code, data);
        if (photo != null) {
            if (code == RESULT_OK && (got == null || got.length == 0)) got = new Uri[]{photo};      // vừa chụp
            else getContentResolver().delete(photo, null, null);                                     // chọn ảnh khác hoặc hủy: bỏ chỗ đã giữ
            photo = null;
        }
        picking.onReceiveValue(got); picking = null;
    }

    /** Đang rung báo hết giờ: chạm vào đâu cũng tắt. */
    @Override public boolean dispatchTouchEvent(android.view.MotionEvent e) { if (e.getActionMasked() == android.view.MotionEvent.ACTION_DOWN && Buzz.ringing()) TimerBar.action(this, "quiet", System.currentTimeMillis()); return super.dispatchTouchEvent(e); }

    private void toast(String t) { runOnUiThread(() -> Toast.makeText(this, t, Toast.LENGTH_LONG).show()); }

    private String asset(String n) {
        try (InputStream in = getAssets().open(n)) {
            ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int k;
            while ((k = in.read(b)) > 0) o.write(b, 0, k);
            return new String(o.toByteArray(), StandardCharsets.UTF_8);
        } catch (Exception e) { throw new RuntimeException(e); }
    }

    /** khach.js gọi sang. */
    private final class Khach {
        @JavascriptInterface public String ver() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (android.content.pm.PackageManager.NameNotFoundException e) { return ""; } }
        @JavascriptInterface public void changeLink() { runOnUiThread(MainActivity.this::askLink); }
        @JavascriptInterface public void logout(boolean en) { runOnUiThread(() -> askLogout(en)); }
        @JavascriptInterface public String stepsState() { return Steps.state(MainActivity.this); }
        @JavascriptInterface public void stepsAsk() { runOnUiThread(() -> requestPermissions(new String[]{Steps.READ}, Steps.ASK)); }
        @JavascriptInterface public void stepsRead() { runOnUiThread(() -> { if (!isDestroyed()) Steps.read(MainActivity.this, MainActivity.this::steps); }); }
        @JavascriptInterface public String sleepState() { return Sleep.state(MainActivity.this); }
        @JavascriptInterface public void sleepAsk() { runOnUiThread(() -> requestPermissions(new String[]{Sleep.READ}, Sleep.ASK)); }
        @JavascriptInterface public void sleepRead() { runOnUiThread(() -> { if (!isDestroyed()) Sleep.read(MainActivity.this, MainActivity.this::sleep); }); }
        @JavascriptInterface public void stepsOpen() { runOnUiThread(() -> Steps.open(MainActivity.this)); }
        @JavascriptInterface public void eaten(String json) { runOnUiThread(() -> { if (!isDestroyed() && link() != null) WidgetData.save(getApplicationContext(), json, java.util.Calendar.getInstance()); }); }
    }

    /** Trang web gọi sang: lưu file vào Tải về, hoặc mở bảng Chia sẻ của máy. */
    private final class Bridge {
        @JavascriptInterface public void buzz(boolean en) { runOnUiThread(() -> { TimerBar.sp(MainActivity.this).edit().putBoolean("en", en).commit(); TimerBar.ring(getApplicationContext(), shown); }); }
        @JavascriptInterface public void bars(boolean dark) { runOnUiThread(() -> { if (key == null && !isDestroyed()) barText(dark); }); }
        @JavascriptInterface public void file(String name, String mime, String b64, boolean share) {
            try {
                String type = mime == null || mime.isEmpty() ? "application/octet-stream" : mime.split(";")[0];
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name.replaceAll("[\\\\/:*?\"<>|]", "_"));
                v.put(MediaStore.MediaColumns.MIME_TYPE, type);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(Base64.decode(b64, Base64.DEFAULT)); }
                if (type.equals("text/calendar") && !share) { calendar(u, type, name); return; }
                if (share) chooser(new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                else toast("Đã lưu vào Tải về: " + name);
            } catch (Exception e) { toast("Không lưu được file"); }
        }
        /** File lịch nhắc: mở thẳng app Lịch để khách bấm Lưu. */
        private void calendar(Uri u, String type, String name) {
            runOnUiThread(() -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(u, type).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); }
                catch (ActivityNotFoundException e) { toast("Đã lưu vào Tải về: " + name); }
            });
        }
        @JavascriptInterface public void share(String text) { chooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)); }
        private void chooser(Intent i) { runOnUiThread(() -> startActivity(Intent.createChooser(i, null))); }
    }
}
