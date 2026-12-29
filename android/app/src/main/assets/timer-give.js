/* App hiện lại: trả đồng hồ về web, tính cả lúc máy ngủ. SW / CD = số mili giây lúc bấm Dừng trên thông báo, -1 = không bấm. */
(function (SW, CD) {
  var h = window.__ptHeld, T = window.TMR; if (!h || !T) return ''; window.__ptHeld = null;
  var p = performance.now(), gone = Math.max(0, Date.now() - h.at);
  if (h.sw >= 0) { if (SW >= 0) { T.sw.run = false; T.sw.acc = SW; } else { T.sw.acc = h.sw + gone; T.sw.t0 = p; } }
  if (h.cd >= 0) {
    var left = CD >= 0 ? CD : h.cd - gone;
    if (CD >= 0 || left <= 0) { T.cd.run = false; T.cd.left = Math.max(0, left); } else T.cd.end = p + left;
  }
  return 'ok';
})