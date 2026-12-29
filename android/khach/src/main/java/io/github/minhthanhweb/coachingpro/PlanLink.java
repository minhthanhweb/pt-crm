package io.github.minhthanhweb.coachingpro;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Đọc link plan HLV gửi (client.html?lang=..&pal=..#mã hoặc ?k=mã), kể cả khi khách sao chép nguyên cả tin nhắn. */
final class PlanLink {
    static final String HOST = "minhthanhweb.github.io", PAGE = "https://" + HOST + "/pt-crm/client.html";
    private static final Pattern LINK = Pattern.compile("client\\.html(\\?[^\\s#]*)?(?:#/?([\\w-]*))?"), KEY = Pattern.compile("[?&]k=([\\w-]+)"), RAW = Pattern.compile("[\\w-]{16,40}");

    /** Địa chỉ để mở, hoặc null nếu không phải link plan. Luôn mở trang của mình, không mở địa chỉ lạ. */
    static String parse(String s) {
        if (s == null) return null;
        s = s.trim();
        if (RAW.matcher(s).matches()) return PAGE + "?k=" + s;
        Matcher m = LINK.matcher(s);
        while (m.find()) {
            String q = m.group(1) == null ? "" : m.group(1), k = m.group(2);
            if (k == null || k.isEmpty()) { Matcher x = KEY.matcher(q); k = x.find() ? x.group(1) : ""; }
            if (k.length() >= 6) return PAGE + "?k=" + k + pick(q, "lang") + pick(q, "pal");
        }
        return null;
    }
    private static String pick(String q, String n) { Matcher m = Pattern.compile("[?&]" + n + "=(\\w+)").matcher(q); return m.find() ? "&" + n + "=" + m.group(1) : ""; }
}
