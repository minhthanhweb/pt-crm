package io.github.minhthanhweb.coachingpro;

import android.app.Activity;
import android.content.ActivityNotFoundException;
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
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONArray;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Mở app web đang chạy trên GitHub Pages: xuất web là app này có bản mới, không cần cài lại APK. */
public class MainActivity extends Activity {
    private static final String HOST = "minhthanhweb.github.io", HOME = "https://" + HOST + "/pt-crm/index.html";
    private static final int PICK = 7;
    private WebView web;
    private FrameLayout box;
    private String snapshotJs, bridgeJs, takeJs, giveJs;
    private boolean shown;
    private ValueCallback<Uri[]> picking;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable tick = new Runnable() { @Override public void run() { snapshot(); h.postDelayed(this, 15000); } };

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        snapshotJs = asset("snapshot.js"); bridgeJs = asset("bridge.js"); takeJs = asset("timer-take.js"); giveJs = asset("timer-give.js");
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
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 8);
        else h.postDelayed(this::askPill, 2500);
        if (b == null || web.restoreState(b) == null) web.loadUrl(HOME);
    }

    @Override public void onRequestPermissionsResult(int q, String[] p, int[] r) { super.onRequestPermissionsResult(q, p, r); if (q == 8) askPill(); }

    /** Hỏi một lần: cho thanh đồng hồ nổi trên màn hình chính. */
    private void askPill() {
        if (isFinishing() || isDestroyed() || TimerPill.allowed(this) || getSharedPreferences("pill", 0).getBoolean("asked", false)) return;
        getSharedPreferences("pill", 0).edit().putBoolean("asked", true).apply();
        new android.app.AlertDialog.Builder(this).setTitle("Đồng hồ nổi")
                .setMessage("Khi đang bấm giờ mà bạn ra màn hình chính, đồng hồ sẽ nổi ở đầu màn hình. Bấm Bật, chọn Coaching Pro rồi gạt cho phép.")
                .setPositiveButton("Bật", (d, w) -> {
                    try { startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName()))); }
                    catch (ActivityNotFoundException e) { toast("Vào Cài đặt > Ứng dụng > Coaching Pro > Hiển thị trên ứng dụng khác"); }
                }).setNegativeButton("Không", null).show();
    }

    private void makeWeb() {
        web = new WebView(this);
        box.addView(web, new FrameLayout.LayoutParams(-1, -1));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "PTNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!r.isForMainFrame() || (HOST.equals(u.getHost()) && "https".equals(u.getScheme()))) return false;
                external(u); return true;       // YouTube, Zalo, link ngoài: mở bằng app tương ứng
            }
            @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap f) { v.evaluateJavascript(bridgeJs, null); }
            @Override public void onPageFinished(WebView v, String url) { v.evaluateJavascript(bridgeJs, null); }
            // Máy thiếu bộ nhớ có thể tắt phần hiển thị web: tạo lại thay vì để cả app văng
            @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
                if (v != web || isDestroyed()) return true;
                box.removeView(v); v.destroy(); makeWeb(); web.loadUrl(HOME);
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='font:16px sans-serif;padding:32px'><p>Không mở được app. Kiểm tra mạng rồi thử lại.</p><p><a href='" + HOME + "'>Thử lại</a></p>", "text/html", "utf-8", null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picking != null) picking.onReceiveValue(null);
                picking = cb;
                Intent i = p.createIntent();
                if (i.getType() == null || i.getType().startsWith(".")) i.setType("*/*");   // ".json" không phải kiểu file Android hiểu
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

    private static int webMajor() {
        try { return Integer.parseInt(WebView.getCurrentWebViewPackage().versionName.split("\\.")[0]); } catch (Exception e) { return 0; }
    }

    /** Nền trong suốt sau giờ / pin và thanh vuốt; màu chữ giờ / pin theo nền app (bridge.js báo sang). */
    private void bars() {
        android.view.Window w = getWindow();
        box.setBackgroundColor(getColor(R.color.w_bg));
        w.setStatusBarColor(Color.TRANSPARENT); w.setNavigationBarColor(Color.TRANSPARENT);
        w.setStatusBarContrastEnforced(false); w.setNavigationBarContrastEnforced(false);
        android.view.WindowManager.LayoutParams lp = w.getAttributes();
        lp.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        w.setAttributes(lp);
        barText((getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES);
    }
    private void barText(boolean dark) {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | (dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR));
    }
    @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); web.evaluateJavascript("window.__ptBars&&__ptBars(true)", null); }

    private void external(Uri u) {
        String s = u.getScheme();
        if (s == null || s.equals("javascript") || s.equals("file") || s.equals("content") || s.equals("data") || s.equals("blob") || s.equals("about")) return;
        try {
            Intent i = s.equals("intent") ? Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME) : new Intent(Intent.ACTION_VIEW, u);
            i.setComponent(null); i.setSelector(null); i.addCategory(Intent.CATEGORY_BROWSABLE);
            startActivity(i);
        } catch (Exception e) { toast("Không có app nào mở được liên kết này"); }
    }

    private void snapshot() {
        String u = web.getUrl();
        if (u == null || !u.startsWith("https://" + HOST + "/")) return;
        web.evaluateJavascript(snapshotJs, r -> {
            try {
                String v = new JSONArray("[" + r + "]").optString(0, "");
                if (v.equals("OUT")) WidgetData.save(getApplicationContext(), "");
                else if (v.startsWith("{")) WidgetData.save(getApplicationContext(), v);
            } catch (Exception e) { /* giữ bản cũ */ }
        });
    }

    @Override protected void onResume() { super.onResume(); web.onResume(); h.postDelayed(tick, 3000); }
    @Override protected void onPause() { h.removeCallbacks(tick); snapshot(); super.onPause(); }
    // App ẩn / hiện lại: chuyển đồng hồ qua lại giữa web và thanh thời gian của Android
    @Override protected void onStart() {
        super.onStart(); shown = true;
        Updater.check(this);
        web.evaluateJavascript(giveJs + "(" + TimerBar.stopped(this, "sw_ms") + "," + TimerBar.stopped(this, "cd_ms") + ")", r -> {
            if (r != null && r.contains("ok")) TimerBar.hide(getApplicationContext());
        });
    }
    @Override protected void onStop() {
        shown = false;
        if (getSystemService(android.app.NotificationManager.class).areNotificationsEnabled())
            web.evaluateJavascript(takeJs, r -> {
                try { String v = new JSONArray("[" + r + "]").optString(0, ""); if (!shown && v.startsWith("{")) TimerBar.show(getApplicationContext(), v); }
                catch (Exception e) { /* không có đồng hồ */ }
            });
        web.onPause(); super.onStop();
    }
    @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); }
    @Override protected void onDestroy() { h.removeCallbacksAndMessages(null); box.removeAllViews(); web.destroy(); super.onDestroy(); }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }

    @Override protected void onActivityResult(int q, int code, Intent data) {
        super.onActivityResult(q, code, data);
        if (q != PICK || picking == null) return;
        picking.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(code, data)); picking = null;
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

    /** Trang web gọi sang: lưu file vào Tải về, hoặc mở bảng Chia sẻ của máy. */
    private final class Bridge {
        @JavascriptInterface public String ver() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (android.content.pm.PackageManager.NameNotFoundException e) { return ""; } }
        @JavascriptInterface public void buzz(boolean en) { runOnUiThread(() -> { TimerBar.sp(MainActivity.this).edit().putBoolean("en", en).commit(); TimerBar.ring(getApplicationContext(), shown); }); }
        @JavascriptInterface public void bars(boolean dark) { runOnUiThread(() -> barText(dark)); }
        @JavascriptInterface public void file(String name, String mime, String b64, boolean share) {
            try {
                String type = mime == null || mime.isEmpty() ? "application/octet-stream" : mime.split(";")[0];
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name.replaceAll("[\\\\/:*?\"<>|]", "_"));
                v.put(MediaStore.MediaColumns.MIME_TYPE, type);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(Base64.decode(b64, Base64.DEFAULT)); }
                if (share) chooser(new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                else toast("Đã lưu vào Tải về: " + name);
            } catch (Exception e) { toast("Không lưu được file"); }
        }
        @JavascriptInterface public void share(String text) { chooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)); }
        private void chooser(Intent i) { runOnUiThread(() -> startActivity(Intent.createChooser(i, null))); }
    }
}
