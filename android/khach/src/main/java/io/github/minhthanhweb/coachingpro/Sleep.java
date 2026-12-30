package io.github.minhthanhweb.coachingpro;

import android.content.Context;
import android.content.pm.PackageManager;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.LocalTimeRangeFilter;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.datatypes.SleepSessionRecord;
import android.os.OutcomeReceiver;

import org.json.JSONObject;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

/**
 * Giấc ngủ đêm từ Health Connect, cùng cách với Steps.java. Tính cho ngày thức dậy, đã trừ lúc tỉnh giữa đêm.
 * Phần hiện và gửi cho HLV nằm ở client.html (SỐ BƯỚC, GIỜ NGỦ TỰ ĐỘNG).
 */
final class Sleep {
    static final String READ = "android.permission.health.READ_SLEEP";
    static final int ASK = 10;
    private static final long MIN = 60000L, GAP = 120 * MIN, NIGHT = 120 * MIN;     // tỉnh dưới 2 giờ rồi ngủ tiếp: vẫn một đêm; ngủ dưới 2 giờ: coi là ngủ trưa, bỏ qua

    static String state(Context c) {
        return Steps.state(c).equals("none") ? "none" : c.checkSelfPermission(READ) == PackageManager.PERMISSION_GRANTED ? "ok" : "ask";
    }

    static void read(Context c, Consumer<String> out) { if (state(c).equals("ok")) page(c, LocalDate.now().minusDays(Steps.DAYS - 1), 0, new ArrayList<>(), out); }

    private static void page(Context c, LocalDate first, long page, List<Rec> got, Consumer<String> out) {
        try {
            ReadRecordsRequestUsingFilters.Builder<SleepSessionRecord> q = new ReadRecordsRequestUsingFilters.Builder<>(SleepSessionRecord.class)
                    .setTimeRangeFilter(new LocalTimeRangeFilter.Builder().setStartTime(first.minusDays(1).atStartOfDay()).setEndTime(LocalDateTime.now()).build()).setPageSize(1000);
            if (page > 0) q.setPageToken(page); else q.setAscending(true);
            c.getSystemService(HealthConnectManager.class).readRecords(q.build(), c.getMainExecutor(), new OutcomeReceiver<ReadRecordsResponse<SleepSessionRecord>, HealthConnectException>() {
                @Override public void onResult(ReadRecordsResponse<SleepSessionRecord> r) {
                    for (SleepSessionRecord s : r.getRecords()) {
                        long from = s.getStartTime().toEpochMilli(), to = s.getEndTime().toEpochMilli(), up = 0;
                        for (SleepSessionRecord.Stage g : s.getStages()) if (awake(g.getType())) up += g.getEndTime().toEpochMilli() - g.getStartTime().toEpochMilli();
                        got.add(new Rec(s.getMetadata().getDataOrigin().getPackageName(), from, to, to - from - up));
                    }
                    long next = r.getNextPageToken();
                    if (next > 0 && next != page && got.size() < 10000) page(c, first, next, got, out); else out.accept(json(got, first));
                }
                @Override public void onError(HealthConnectException e) { android.util.Log.w("Sleep", e); out.accept("{\"ok\":false}"); }
            });
        } catch (RuntimeException e) { android.util.Log.w("Sleep", e); out.accept("{\"ok\":false}"); }
    }
    private static boolean awake(int t) {
        return t == SleepSessionRecord.StageType.STAGE_TYPE_AWAKE || t == SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_IN_BED || t == SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_OUT_OF_BED;
    }

    static final class Rec {
        final String pkg; final long from; long to, ms;     // ms: thời gian ngủ thật
        Rec(String pkg, long from, long to, long ms) { this.pkg = pkg; this.from = from; this.to = to; this.ms = ms; }
    }

    /** days: số PHÚT ngủ theo ngày thức dậy. App vòng tay được ưu tiên như số bước; cùng loại thì lấy giấc dài nhất. */
    static String json(List<Rec> recs, LocalDate first) {
        recs.sort(Comparator.comparingLong(r -> r.from));
        List<Rec> nights = new ArrayList<>(); Map<String, Rec> last = new HashMap<>();
        for (Rec r : recs) {
            Rec g = last.get(r.pkg);
            if (g == null || r.from > g.to + GAP) { g = new Rec(r.pkg, r.from, r.to, r.ms); last.put(r.pkg, g); nights.add(g); continue; }
            if (r.to <= g.to) continue;                                        // nằm trọn trong giấc đã tính
            g.ms += Math.round(r.ms * (double) (r.to - Math.max(r.from, g.to)) / (r.to - r.from)); g.to = r.to;
        }
        Map<LocalDate, Rec> best = new HashMap<>();
        for (Rec g : nights) {
            LocalDate d = Instant.ofEpochMilli(g.to).atZone(ZoneId.systemDefault()).toLocalDate();
            if (g.ms < NIGHT || d.isBefore(first)) continue;
            Rec b = best.get(d); boolean x = Steps.BANDS.containsKey(g.pkg), y = b != null && Steps.BANDS.containsKey(b.pkg);
            if (b == null || (x == y ? g.ms > b.ms : x)) best.put(d, g);
        }
        try {
            JSONObject days = new JSONObject(), src = new JSONObject();
            for (Map.Entry<LocalDate, Rec> e : best.entrySet()) { days.put(e.getKey().toString(), Math.round(e.getValue().ms / (double) MIN)); src.put(e.getKey().toString(), Steps.BANDS.getOrDefault(e.getValue().pkg, "")); }
            return new JSONObject().put("ok", true).put("days", days).put("src", src).toString();
        } catch (org.json.JSONException e) { return "{\"ok\":false}"; }
    }
}
