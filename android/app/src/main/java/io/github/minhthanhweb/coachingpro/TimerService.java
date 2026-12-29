package io.github.minhthanhweb.coachingpro;

import android.app.Notification;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

/**
 * Giữ app thức từ lúc đếm giờ nghỉ tới khi rung xong. Không có nó, OPPO / OnePlus / Xiaomi hay đóng băng app đang ẩn
 * và dời báo thức, nên hết giờ mà không rung. Báo thức ở TimerBar vẫn đặt để dự phòng.
 */
public class TimerService extends Service {
    private static TimerService me;
    private final Handler h = new Handler(Looper.getMainLooper());
    private PowerManager.WakeLock lock;

    /** Gọi lúc app vừa ẩn. Máy không cho thì thôi, còn báo thức dự phòng. */
    static void start(Context c) { try { c.startService(new Intent(c, TimerService.class)); } catch (Exception e) { /* đang chạy ngầm */ } }
    static void stop(Context c) { c.stopService(new Intent(c, TimerService.class)); }

    /** Hết giờ: thông báo "Hết giờ nghỉ" thay thông báo đếm giờ, giữ app thêm cho rung xong. false = dịch vụ không chạy. */
    static boolean done(Notification n) {
        TimerService s = me;
        if (s == null) return false;
        try { s.startForeground(TimerBar.ID_DONE, n); } catch (Exception e) { return false; }
        s.h.removeCallbacksAndMessages(null);
        s.h.postDelayed(() -> { s.stopForeground(STOP_FOREGROUND_REMOVE); s.stopSelf(); }, Buzz.TOTAL + 1000);
        return true;
    }

    @Override public int onStartCommand(Intent i, int flags, int id) {
        long end = TimerBar.sp(this).getLong("end", 0), left = end - System.currentTimeMillis();
        if (end <= 0) { stopSelf(); return START_NOT_STICKY; }
        try { startForeground(TimerBar.ID_CD, TimerBar.bar(this, true, end)); }
        catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        me = this;
        if (lock == null) lock = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "coaching:nghi");
        lock.setReferenceCounted(false);
        lock.acquire(Math.max(0, left) + Buzz.TOTAL + 5000);
        h.removeCallbacksAndMessages(null);
        h.postDelayed(() -> TimerBar.action(this, "done", System.currentTimeMillis()), Math.max(0, left));
        return START_NOT_STICKY;
    }
    @Override public void onDestroy() {
        me = null; h.removeCallbacksAndMessages(null);
        if (lock != null && lock.isHeld()) lock.release();
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent i) { return null; }
}
