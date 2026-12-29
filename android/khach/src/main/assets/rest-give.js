/* App hiện lại: trả đồng hồ nghỉ về web. CD = số mili giây còn lại lúc bấm Dừng trên thông báo, -1 = không bấm. */
(function (SW, CD) {
  var h = window.__ptHeld; if (!h) return ''; window.__ptHeld = null;
  try {
    if (!h.el.isConnected || !h.el.classList.contains('pause')) return 'ok';
    var left = CD >= 0 ? CD : h.cd - (Date.now() - h.at);
    if (left <= 0) { h.el.classList.remove('mini'); h.el.querySelector('[data-rt="x"]').click(); return 'ok'; }   /* Android đã báo hết giờ */
    __ptPress(h.el, h.at);                                    /* chạy tiếp, giờ kết thúc y như cũ */
    if (CD >= 0) __ptPress(h.el, h.at + h.cd - CD);           /* đã bấm Dừng ngoài thông báo */
  } catch (e) { }
  return 'ok';
})
