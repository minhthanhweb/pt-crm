package io.github.minhthanhweb.coachingpro;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.os.VibrationEffect;
import android.os.Vibrator;

/** Rung liên tục khi hết giờ, tối đa 1 phút, tới khi người dùng tắt. Kiểu "báo thức" nên vẫn rung khi app ẩn, khóa màn hoặc máy để im lặng. */
final class Buzz {
    static final int ON = 700, OFF = 300, TOTAL = 60000;      // mili giây: rung, nghỉ, tổng cộng
    private static boolean on;

    /** Một mẫu dài đúng 1 phút giao hẳn cho máy, không cần app thức để rung tiếp. */
    static long[] pattern() {
        long[] p = new long[TOTAL / (ON + OFF) * 2 + 1];
        for (int i = 1; i < p.length; i++) p[i] = i % 2 == 1 ? ON : OFF;
        return p;
    }
    static synchronized void start(Context c) {
        Vibrator v = c.getSystemService(Vibrator.class);
        if (v == null || !v.hasVibrator()) return;
        on = true;
        // Máy để chế độ rung: rung như có cuộc gọi, chế độ này chắc chắn được phép. Còn lại: như báo thức.
        boolean vibMode = c.getSystemService(AudioManager.class).getRingerMode() == AudioManager.RINGER_MODE_VIBRATE;
        v.vibrate(VibrationEffect.createWaveform(pattern(), -1), new AudioAttributes.Builder().setUsage(vibMode ? AudioAttributes.USAGE_NOTIFICATION_RINGTONE : AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
    }
    static synchronized void stop(Context c) {
        if (!on) return;
        on = false;
        Vibrator v = c.getSystemService(Vibrator.class); if (v != null) v.cancel();
    }
}
