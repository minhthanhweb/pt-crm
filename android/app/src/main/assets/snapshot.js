/* Chụp lịch 14 ngày + việc cần chú ý cho widget. Chạy bên trong trang app, trả về:
   '' = chưa sẵn sàng (giữ bản cũ), 'OUT' = đã đăng xuất (xóa widget), hoặc chuỗi JSON. */
(function () {
  try {
    if (!window.FB || !window.FB.user) return '';
    var u = window.FB.user(), w = window.__ptw = window.__ptw || { t: Date.now() };
    if (!u) return (w.seen || (navigator.onLine && Date.now() - w.t > 20000)) ? 'OUT' : '';
    w.seen = true;
    if (!appState || !Array.isArray(appState.clients) || !appState.clients.length) return '';
    var from = localYMD(new Date()), to = addDaysStr(from, 13), days = {}, w0 = addDaysStr(from, -((new Date().getDay() + 6) % 7));   /* w0: Thứ 2 tuần này, cho widget cả tuần */
    appState.clients.forEach(function (c) {
      var sc = appState.schedules && appState.schedules[c.id];
      if (c.noAtt || !sc || !sc.days) return;
      generateTimeline(Object.assign({ statuses: {} }, sc)).forEach(function (x) {
        if (x.ds < w0 || x.ds > to) return;
        (days[x.ds] = days[x.ds] || []).push({ s: x.slot || '', n: c.name || '', b: x.num == null ? '' : x.num + '/' + (sc.target || 12), st: x.st });
      });
    });
    Object.keys(days).forEach(function (d) { days[d].sort(function (a, b) { return a.s < b.s ? -1 : a.s > b.s ? 1 : 0; }); });
    var al = todayAlerts().slice(0, 2).map(function (a) { return a.t + ': ' + a.sub; });
    return JSON.stringify({ v: 1, from: from, to: to, lang: appLang(), days: days, alerts: al, alertDay: from });
  } catch (e) { return ''; }
})();
