# Coaching Pro – app Android (APK) + widget
- App mở thẳng https://minhthanhweb.github.io/pt-crm/ nên xuất web là app có bản mới. Chỉ dựng lại APK khi đổi phần trong thư mục này.
- Widget: `snapshot.js` (assets) đọc lịch 14 ngày từ trang app, `WidgetData.java` vẽ 3 cỡ. Nếu web đổi tên `appState`, `generateTimeline`, `todayAlerts`, `localYMD`, `addDaysStr`, `appLang` thì sửa `snapshot.js`.
- Nhắc giờ dạy: `Reminder.java`, số phút báo trước là `LEAD_MIN`. Chạy ngay trên máy, không cần máy chủ.
- Thanh thời gian: `TimerBar.java`. App ẩn thì `timer-take.js` giao đồng hồ `TMR` cho Android, hiện lại thì `timer-give.js` trả về web.
- Đồng hồ nổi: `TimerPill.java` (cần quyền Hiển thị trên ứng dụng khác), vì thanh Live Update của Android 16 tùy hãng máy.
- Bản mới: `Updater.java` đọc `apk/version.json` trên web. Phát hành = dựng APK, chép vào `apk/coaching-pro.apk`, sửa `apk/version.json` (code = versionCode), đẩy main.
- Dựng: `gradle assembleRelease -PkeyProps=<đường dẫn>/key.properties`. Tăng `versionCode` mỗi lần phát hành và luôn ký bằng cùng một khóa, nếu không máy sẽ không cho cài đè.
- Thử widget: `gradle testReleaseUnitTest`, ảnh ra ở `app/build/widget/`.
