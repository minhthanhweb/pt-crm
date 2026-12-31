# Coaching Pro – app Android (APK) + widget
- App mở thẳng https://minhthanhweb.github.io/pt-crm/ nên xuất web là app có bản mới. Chỉ dựng lại APK khi đổi phần trong thư mục này.
- Widget: `snapshot.js` (assets) đọc lịch 14 ngày từ trang app, `WidgetData.java` vẽ 3 cỡ. Nếu web đổi tên `appState`, `generateTimeline`, `todayAlerts`, `localYMD`, `addDaysStr`, `appLang` thì sửa `snapshot.js`.
- Nhắc giờ dạy: `Reminder.java`, số phút báo trước là `LEAD_MIN`. Chạy ngay trên máy, không cần máy chủ.
- Thanh thời gian: `TimerBar.java`. App ẩn thì `timer-take.js` giao đồng hồ `TMR` cho Android, hiện lại thì `timer-give.js` trả về web.
- Hết giờ: `Buzz.java` rung 1 phút (đổi ở `ON`, `OFF`, `TOTAL`), tắt khi bấm Dừng (thông báo, màn hình khóa, hoặc `RingBar.java` trong app), hoặc chạm màn hình app. Mở app KHÔNG tự tắt. Bộ rung phải lấy qua `Buzz.vib` (từ Application): Android chỉ cho tắt bằng đúng bộ đã bật. App đang mở thì `bridge.js` đổi chuỗi rung dài trên 1,5 giây của web thành rung này; rung ngắn khi chạm giữ nguyên.
- `TimerService.java` giữ app thức trong lúc đếm giờ nghỉ và lúc rung (máy OPPO, OnePlus đóng băng app ẩn). Báo thức dự phòng dùng `setAlarmClock` vì máy hay dời các loại báo thức khác. Kênh thông báo hết giờ chỉ tự rung một nhịp; đổi kiểu rung của kênh thì phải đổi mã kênh.
- Đồng hồ nổi: `TimerPill.java` (cần quyền Hiển thị trên ứng dụng khác), vì thanh Live Update của Android 16 tùy hãng máy.
- Bản mới: `Updater.java` đọc `apk/version.json` trên web. Phát hành = dựng APK, chép vào `apk/coaching-pro.apk`, sửa `apk/version.json` (code = versionCode), đẩy main.
- Dựng: `gradle assembleRelease -PkeyProps=<đường dẫn>/key.properties`. Tăng `versionCode` mỗi lần phát hành và luôn ký bằng cùng một khóa, nếu không máy sẽ không cho cài đè.
- Thử widget: `gradle testReleaseUnitTest`, ảnh ra ở `app/build/widget/`.
- 3 widget thêm (1.11): đếm ngược, hôm nay + ngày mai, cả tuần: `WidgetMore.java`, layout `w_count`, `w_days`, `w_week`. `snapshot.js` chụp từ Thứ 2 tuần này. Thêm widget mới: layout, `xml/widget_*.xml`, lớp `extends BaseWidget`, khai trong Manifest, gọi ở `WidgetMore.refresh`.

## App cho khách (`khach/`)
- App riêng tên Meal Plan (`...coachingpro.khach`), cài song song app HLV được. Khách dán link plan một lần (`PlanLink.java` đọc link, màn dán là `res/layout/key.xml`), sau đó mở thẳng `client.html`. Đổi link: giữ icon app > Đổi link plan. Đăng xuất: bấm logo đầu trang (`khach.js`), app hỏi lại, quên link và xóa số trên widget; số khách đã ghi trong web giữ nguyên.
- Dùng chung `TimerBar`, `TimerReceiver`, `Updater`, `InstallReceiver`, `bridge.js` của `app/` (chép lúc dựng, xem `khach/build.gradle`): sửa bên `app/` là đủ. App khách KHÔNG có đồng hồ nổi tự vẽ (người dùng bỏ 29/12), chỉ dùng thanh của máy (Live Update, Android 16). `WidgetData.java`, `TimerPill.java` bên này chỉ là vài hàm cho phần chung gọi. `MainActivity.java` là bản riêng: sửa lỗi phần WebView thì sửa cả hai.
- Đồng hồ nghỉ: `rest-take.js` / `rest-give.js` đọc `.wt-tm` và bấm nút `[data-rt="p"]`, `[data-rt="x"]` trong `client.html`. Đổi các tên này, hoặc chữ m:ss, thì sửa 2 file đó.
- Thử phần JS bằng trang khách thật + Firebase giả: `node khach/thu/dong-ho-nghi.cjs` (cần Playwright).
- Widget ô vuông "Đã ăn hôm nay": `khach.js` đọc `.eaten`, `.macros` và số bước (`__ptStepsNow`, ô `#steps`) ở `client.html`, `WidgetData.java` vẽ `w_eaten.xml`. Đổi 2 tên lớp đó thì sửa `khach.js`.
- Bước chân tự động: `Steps.java` đọc Health Connect (có sẵn từ Android 14, không cần thư viện), gọi `__ptSteps` ở `client.html` (khối SỐ BƯỚC, GIỜ NGỦ TỰ ĐỘNG). Chỉ đọc khi app đang mở, mỗi lần lấy lại 7 ngày nên không sót ngày. Khách bật riêng cho từng link. Giờ ngủ đi cùng đường: `Sleep.java`, `__ptSleep`, tính theo ngày thức dậy.
- Phát hành: dựng `:khach:assembleRelease`, chép vào `apk/meal-plan.apk`, sửa `apk/version-khach.json`.
- 3 widget thêm (1.14): vòng calo, ăn uống + bước chân, cả ngày: `khach/.../WidgetMore.java`, layout `w_ring`, `w_food`, `w_day`. Kcal theo bữa, tên buổi tập, giờ ngủ lấy từ `__ptMore` ở `client.html` (web chưa có hàm này thì widget Cả ngày để trống phần đó). Thử: `node khach/thu/widget-ca-ngay.cjs`.
