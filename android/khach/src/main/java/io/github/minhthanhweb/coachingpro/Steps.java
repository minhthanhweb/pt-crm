package io.github.minhthanhweb.coachingpro;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.health.connect.AggregateRecordsGroupedByPeriodResponse;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.LocalTimeRangeFilter;
import android.health.connect.datatypes.StepsRecord;
import android.net.Uri;
import android.os.Build;
import android.os.OutcomeReceiver;
import android.provider.Settings;

import org.json.JSONObject;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.util.List;
import java.util.function.Consumer;

/**
 * Số bước mỗi ngày từ Health Connect, kho sức khỏe có sẵn trong Android 14 trở lên. Mi Fitness, Samsung Health... ghi vào đó.
 * Health Connect tự gộp, không cộng trùng điện thoại với vòng tay. Phần hiện và gửi cho HLV nằm ở client.html (BƯỚC CHÂN TỰ ĐỘNG).
 */
final class Steps {
    static final String READ = "android.permission.health.READ_STEPS";
    static final int ASK = 9, DAYS = 7;      // đọc lại 7 ngày: ngày nào khách không mở app thì lần sau vẫn bù đủ

    /** none: máy không hỗ trợ, ask: chưa cho phép, ok */
    static String state(Context c) {
        if (Build.VERSION.SDK_INT < 34 || c.getSystemService(HealthConnectManager.class) == null) return "none";
        return c.checkSelfPermission(READ) == PackageManager.PERMISSION_GRANTED ? "ok" : "ask";
    }

    static void read(Context c, Consumer<String> out) {
        if (!state(c).equals("ok")) return;
        try {
            LocalDate first = LocalDate.now().minusDays(DAYS - 1);
            AggregateRecordsRequest<Long> q = new AggregateRecordsRequest.Builder<Long>(
                    new LocalTimeRangeFilter.Builder().setStartTime(first.atStartOfDay()).setEndTime(LocalDateTime.now()).build())
                    .addAggregationType(StepsRecord.STEPS_COUNT_TOTAL).build();
            c.getSystemService(HealthConnectManager.class).aggregateGroupByPeriod(q, Period.ofDays(1), c.getMainExecutor(),
                    new OutcomeReceiver<List<AggregateRecordsGroupedByPeriodResponse<Long>>, HealthConnectException>() {
                        @Override public void onResult(List<AggregateRecordsGroupedByPeriodResponse<Long>> days) {
                            try {
                                JSONObject o = new JSONObject();
                                for (AggregateRecordsGroupedByPeriodResponse<Long> d : days) {
                                    Long n = d.get(StepsRecord.STEPS_COUNT_TOTAL);
                                    if (n != null && n > 0) o.put(d.getStartTime().toLocalDate().toString(), (long) n);
                                }
                                out.accept(new JSONObject().put("ok", true).put("days", o).toString());
                            } catch (Exception e) { out.accept("{\"ok\":false}"); }
                        }
                        @Override public void onError(HealthConnectException e) { android.util.Log.w("Steps", e); out.accept("{\"ok\":false}"); }
                    });
        } catch (RuntimeException e) { android.util.Log.w("Steps", e); out.accept("{\"ok\":false}"); }
    }

    /** Trang quyền của Health Connect cho app này: dùng khi khách đã từ chối, máy không hỏi lại nữa. */
    static void open(Activity a) {
        for (Intent i : new Intent[]{
                new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS").putExtra(Intent.EXTRA_PACKAGE_NAME, a.getPackageName()),
                new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", a.getPackageName(), null))})
            try { a.startActivity(i); return; } catch (RuntimeException e) { /* thử trang kế tiếp */ }
    }
}
