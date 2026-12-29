package io.github.minhthanhweb.coachingpro;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;

/** Rung liên tục khi hết giờ, tối đa 1 phút, tới khi người dùng tắt. Kiểu "báo thức" nên vẫn rung khi app ẩn, khóa màn hoặc máy để im lặng. */
final class Buzz {
    static final int ON = 700, OFF = 300, TOTAL = 60000;      // mili giây: rung, nghỉ, tổng cộng
    private static long from = -1;                             // lúc bắt đầu rung (đồng hồ máy chạy), -1 = không rung
    private static Runnable watch;                             // RingBar của app đang mở

    /** Một mẫu dài đúng 1 phút giao hẳn cho máy, không cần app thức để rung tiếp. */
    static long[] pattern() {
        long[] p = new long[TOTAL / (ON + OFF) * 2 + 1];
        for (int i = 1; i < p.length; i++) p[i] = i % 2 == 1 ? ON : OFF;
        return p;
    }
    static synchronized boolean ringing() { return from >= 0 && SystemClock.elapsedRealtime() - from < TOTAL; }
    /** Đã hết giờ được bao lâu, mili giây. */
    static synchronized long since() { return SystemClock.elapsedRealtime() - from; }
    static void watch(Runnable r) { watch = r; }
    static void unwatch(Runnable r) { if (watch == r) watch = null; }
    private static void changed() { Runnable r = watch; if (r != null) new Handler(Looper.getMainLooper()).post(r); }

    /** Luôn lấy từ Application: Android chỉ cho tắt rung bằng đúng bộ rung đã bật. Lấy từ dịch vụ rồi tắt từ nút thông báo là hai bộ khác nhau, bấm Dừng vẫn rung. */
    static Vibrator vib(Context c) { return c.getApplicationContext().getSystemService(Vibrator.class); }

    static synchronized void start(Context c) {
        from = SystemClock.elapsedRealtime(); changed();      // máy không có bộ rung vẫn hiện nút Dừng
        Vibrator v = vib(c);
        if (v == null || !v.hasVibrator()) return;
        // Máy để chế độ rung: rung như có cuộc gọi, chế độ này chắc chắn được phép. Còn lại: như báo thức.
        boolean vibMode = c.getSystemService(AudioManager.class).getRingerMode() == AudioManager.RINGER_MODE_VIBRATE;
        v.vibrate(VibrationEffect.createWaveform(pattern(), -1), new AudioAttributes.Builder().setUsage(vibMode ? AudioAttributes.USAGE_NOTIFICATION_RINGTONE : AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
    }
    static synchronized void stop(Context c) {
        if (from >= 0) { from = -1; changed(); }
        Vibrator v = vib(c); if (v != null) v.cancel();
    }
}
