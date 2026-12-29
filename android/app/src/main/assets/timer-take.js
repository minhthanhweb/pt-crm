/* App vừa ẩn: giao đồng hồ (TMR trong index.html) cho Android giữ. Trả về JSON, hoặc '' nếu không có gì đang chạy. */
(function () {
  try {
    var T = window.TMR, p = performance.now(), at = Date.now(); if (!T || (!T.sw.run && !T.cd.run)) return '';
    if (window.__ptHeld) return '';
    var h = window.__ptHeld = { at: at, sw: T.sw.run ? T.sw.acc + p - T.sw.t0 : -1, cd: T.cd.run ? Math.max(0, T.cd.end - p) : -1 };
    if (h.cd >= 0) T.cd.end = Infinity;      /* web khỏi báo hết giờ lần nữa, Android báo thay */
    var vib = false; try { vib = localStorage.getItem('tmrSnd') === 'vib'; } catch (e) {}
    return JSON.stringify({ at: at, sw: h.sw, cd: h.cd, vib: vib, lang: appLang() });
  } catch (e) { return ''; }
})();
