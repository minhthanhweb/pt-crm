# Coaching Pro – app Android (APK) + widget
- App mở thẳng https://minhthanhweb.github.io/pt-crm/ nên xuất web là app có bản mới. Chỉ dựng lại APK khi đổi phần trong thư mục này.
- Widget: `snapshot.js` (assets) đọc lịch 14 ngày từ trang app, `WidgetData.java` vẽ 3 cỡ. Nếu web đổi tên `appState`, `generateTimeline`, `todayAlerts`, `localYMD`, `addDaysStr`, `appLang` thì sửa `snapshot.js`.
- Dựng: `gradle assembleRelease -PkeyProps=<đường dẫn>/key.properties`. Tăng `versionCode` mỗi lần phát hành và luôn ký bằng cùng một khóa, nếu không máy sẽ không cho cài đè.
- Thử widget: `gradle testReleaseUnitTest`, ảnh ra ở `app/build/widget/`.
