/* App vừa ẩn: giao đồng hồ nghỉ (.wt-tm trong client.html) cho Android giữ.
   Đồng hồ nằm trong module nên không đọc thẳng được: đọc số trên màn, rồi bấm hộ nút Dừng để web khỏi kêu trùng.
   Trả về JSON, hoặc '' nếu không có đồng hồ đang chạy. */
(function () {
  try {
    var el = document.querySelector('.wt-tm'), b = el && el.querySelector('[data-rt="p"]');
    if (window.__ptHeld || !b || el.matches('.end,.pause,.bye')) return '';
    var m = /^(\d+):(\d\d)$/.exec(el.querySelector('b').textContent.trim()); if (!m) return '';
    var at = Date.now(), cd = (m[1] * 60 + +m[2]) * 1000; if (!cd) return '';
    window.__ptPress = function (el, now) {           /* bấm Dừng / Tiếp như thể đang ở thời điểm now, giữ nguyên dáng hình tròn */
      var b = el.querySelector('[data-rt="p"]'), mini = el.classList.contains('mini'), D = Date.now, T = window.setTimeout;
      el.classList.remove('mini'); Date.now = function () { return now; }; if (mini) window.setTimeout = function () { return 0; };
      try { b.click(); } finally { Date.now = D; window.setTimeout = T; if (mini) el.classList.add('mini'); }
    };
    __ptPress(el, at); if (!el.classList.contains('pause')) return '';
    window.__ptHeld = { at: at, cd: cd, el: el };
    return JSON.stringify({ at: at, sw: -1, cd: cd, vib: false, lang: document.documentElement.lang });
  } catch (e) { return ''; }
})();
