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
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.datatypes.DataOrigin;
import android.health.connect.datatypes.StepsRecord;
import android.net.Uri;
import android.os.Build;
import android.os.OutcomeReceiver;
import android.provider.Settings;

import org.json.JSONObject;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.function.Consumer;

/**
 * Số bước mỗi ngày từ Health Connect, kho sức khỏe có sẵn trong Android 14 trở lên. Mi Fitness, Samsung Health... ghi vào đó.
 * Ngày nào app vòng tay (BANDS) có số thì lấy đúng số đó như khách thấy trong app vòng tay; không có mới lấy số Health Connect gộp chung (điện thoại...). Phần hiện và gửi cho HLV nằm ở client.html (BƯỚC CHÂN TỰ ĐỘNG).
 */
final class Steps {
    static final String READ = "android.permission.health.READ_STEPS";
    static final int ASK = 9, DAYS = 7;      // đọc lại 7 ngày: ngày nào khách không mở app thì lần sau vẫn bù đủ

    /** App của vòng tay, đồng hồ: tên gói Android > tên hiện cho khách. */
    static final Map<String, String> BANDS = new LinkedHashMap<>();
    static {
        BANDS.put("com.xiaomi.wearable", "Mi Fitness"); BANDS.put("com.mi.health", "Mi Fitness");
        BANDS.put("com.xiaomi.hm.health", "Zepp Life"); BANDS.put("com.huami.watch.hmwatchmanager", "Zepp");
        BANDS.put("com.huawei.health", "Huawei Health"); BANDS.put("com.garmin.android.apps.connectmobile", "Garmin Connect"); BANDS.put("com.fitbit.FitbitMobile", "Fitbit");
    }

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
                                Map<String, Long> o = new TreeMap<>();
                                for (AggregateRecordsGroupedByPeriodResponse<Long> d : days) {
                                    Long n = d.get(StepsRecord.STEPS_COUNT_TOTAL);
                                    if (n != null && n > 0) o.put(d.getStartTime().toLocalDate().toString(), n);
                                }
                                bands(c, first, 0, new ArrayList<>(), rec -> out.accept(json(o, rec)));
                            } catch (Exception e) { out.accept("{\"ok\":false}"); }
                        }
                        @Override public void onError(HealthConnectException e) { android.util.Log.w("Steps", e); out.accept("{\"ok\":false}"); }
                    });
        } catch (RuntimeException e) { android.util.Log.w("Steps", e); out.accept("{\"ok\":false}"); }
    }

    /** Đọc từng bản ghi của app vòng tay (không qua phần gộp, vì Health Connect chỉ gộp app có trong danh sách ưu tiên của khách). Lỗi thì dùng phần đã đọc được. */
    private static void bands(Context c, LocalDate first, long page, List<Rec> got, Consumer<List<Rec>> done) {
        try {
            ReadRecordsRequestUsingFilters.Builder<StepsRecord> q = new ReadRecordsRequestUsingFilters.Builder<>(StepsRecord.class)
                    .setTimeRangeFilter(new LocalTimeRangeFilter.Builder().setStartTime(first.atStartOfDay()).setEndTime(LocalDateTime.now()).build()).setPageSize(5000);
            for (String pkg : BANDS.keySet()) q.addDataOrigins(new DataOrigin.Builder().setPackageName(pkg).build());
            if (page > 0) q.setPageToken(page); else q.setAscending(true);
            c.getSystemService(HealthConnectManager.class).readRecords(q.build(), c.getMainExecutor(), new OutcomeReceiver<ReadRecordsResponse<StepsRecord>, HealthConnectException>() {
                @Override public void onResult(ReadRecordsResponse<StepsRecord> r) {
                    for (StepsRecord s : r.getRecords()) got.add(new Rec(s.getMetadata().getDataOrigin().getPackageName(), s.getStartTime().toEpochMilli(), s.getEndTime().toEpochMilli(), s.getCount()));
                    long next = r.getNextPageToken();
                    if (next > 0 && next != page && got.size() < 50000) bands(c, first, next, got, done); else done.accept(got);
                }
                @Override public void onError(HealthConnectException e) { android.util.Log.w("Steps", e); done.accept(got); }
            });
        } catch (RuntimeException e) { android.util.Log.w("Steps", e); done.accept(got); }
    }

    static final class Rec {
        final String pkg; final long from, to, n;
        Rec(String pkg, long from, long to, long n) { this.pkg = pkg; this.from = from; this.to = to; this.n = n; }
    }

    /** Số gộp chung, ngày nào có vòng tay thì thay bằng số của vòng tay. src: tên app vòng tay theo ngày, '' = nguồn khác. */
    static String json(Map<String, Long> all, List<Rec> recs) {
        Map<String, Map<String, Double>> sum = new TreeMap<>(); Map<String, Long> end = new HashMap<>();     // ngày > gói > số bước
        recs.sort(Comparator.comparingLong(r -> r.from));
        for (Rec r : recs) {
            long e = end.getOrDefault(r.pkg, 0L), from = Math.max(r.from, e);       // hai bản ghi chồng giờ: chỉ tính phần chưa tính
            double part = r.to <= r.from ? 1 : from >= r.to ? 0 : (double) (r.to - from) / (r.to - r.from);
            end.put(r.pkg, Math.max(e, r.to));
            sum.computeIfAbsent(Instant.ofEpochMilli(r.from).atZone(ZoneId.systemDefault()).toLocalDate().toString(), k -> new HashMap<>()).merge(r.pkg, r.n * part, Double::sum);
        }
        try {
            JSONObject days = new JSONObject(all), src = new JSONObject();
            for (String d : all.keySet()) src.put(d, "");
            for (Map.Entry<String, Map<String, Double>> d : sum.entrySet()) {
                Map.Entry<String, Double> top = Collections.max(d.getValue().entrySet(), Map.Entry.comparingByValue());
                if (Math.round(top.getValue()) > 0) { days.put(d.getKey(), Math.round(top.getValue())); src.put(d.getKey(), BANDS.get(top.getKey())); }
            }
            return new JSONObject().put("ok", true).put("days", days).put("src", src).toString();
        } catch (org.json.JSONException e) { return "{\"ok\":false}"; }
    }

    /** Trang quyền của Health Connect cho app này: dùng khi khách đã từ chối, máy không hỏi lại nữa. */
    static void open(Activity a) {
        for (Intent i : new Intent[]{
                new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS").putExtra(Intent.EXTRA_PACKAGE_NAME, a.getPackageName()),
                new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", a.getPackageName(), null))})
            try { a.startActivity(i); return; } catch (RuntimeException e) { /* thử trang kế tiếp */ }
    }
}
