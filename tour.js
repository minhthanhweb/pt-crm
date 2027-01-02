/* =========================================================================
   HƯỚNG DẪN DÙNG APP
   Mở bằng: nút dấu hỏi trên đầu trang (bảng chọn) hoặc nút "Hướng dẫn thao tác" trong từng mục.
   1) Xem nhanh cả app (STEPS): làm nổi lần lượt từng mục lớn, chạm màn hình để qua bước.
      Chỉ TẠM hiện từng mục: không lưu gì, không đánh dấu check-in đã xem, thoát thì về đúng chỗ cũ.
   2) Hướng dẫn thao tác từng mục (GUIDE): chỉ chỗ bấm, người dùng bấm thật rồi mới sang bước. Mỗi chế độ hiển thị có các bước riêng.
   - Chỉ tải khi bấm nút (tourStart trong index.html). Sửa / thêm bước ở 2 bảng dưới, câu dịch ở lang-en.js.
   ========================================================================= */
(function () {
    'use strict';
    /* el = chỗ được làm nổi (trống = thẻ nằm giữa màn), tab = mục hiện phía sau, t = tên, d = giới thiệu, a = [icon, thao tác] */
    const STEPS = [
        { ico: 'fa-circle-question', t: 'Xem nhanh cả app', d: 'Đi qua từng mục chính của app. Chỉ xem, không cần nhập gì.',
          a: [['fa-hand-pointer', 'Chạm vào màn hình để sang bước tiếp theo.']] },
        { el: '#btn-tab1', tab: 'tab1', t: 'Thông tin khách', d: 'Lịch dạy hôm nay và danh sách khách của bạn.',
          a: [['fa-user-plus', 'Thêm khách ở Hồ sơ khách: tuổi, cân nặng, mục tiêu. App tự tính TDEE.'],
              ['fa-check', 'Dạy xong thì bấm dấu tích ở bảng Hôm nay, khách nghỉ thì bấm Vắng.']] },
        { el: '#btn-tab2', tab: 'tab2', t: 'Meal Plan', d: 'Lên thực đơn theo kcal mục tiêu của từng khách.',
          a: [['fa-utensils', 'Chọn khách rồi thêm món. Bật Tự động thì app tự chia gram.'],
              ['fa-paper-plane', 'Bấm Gửi cho khách để khách xem thực đơn qua link riêng.']] },
        { el: '#btn-tab3', tab: 'tab3', t: 'Plan tập', d: 'Soạn buổi tập cho khách từ thư viện bài có sẵn.',
          a: [['fa-wand-magic-sparkles', 'Bấm Tự động xếp để app lên sẵn plan, sau đó sửa lại theo ý bạn.'],
              ['fa-person-walking', 'Khách sau chấn thương thì dùng Phục hồi vận động.'],
              ['fa-person', 'Giãn cơ trước và sau tập, thêm thẳng vào buổi tập.']] },
        { el: '#btn-tab5', tab: 'tab5', t: 'Lịch tập', d: 'Xếp lịch dạy và điểm danh từng buổi.',
          a: [['fa-calendar-days', 'Chọn ngày tập, giờ tập và tổng số buổi của gói.'],
              ['fa-user-clock', 'Khách vắng thì app tự lùi buổi và tính lại ngày kết thúc.'],
              ['fa-bell', 'Số trên icon là số buổi hôm qua bạn quên điểm danh (Miss).']] },
        { el: '#btn-tab4', tab: 'tab4', t: 'Tăng tạ', d: 'Theo dõi mức tạ của khách qua từng tuần.',
          a: [['fa-dumbbell', 'Chọn khách và buổi, điền số KG của từng set.'],
              ['fa-chart-line', 'App so với tuần trước để bạn thấy bài nào đang lên.']] },
        { el: '#btn-tab7', tab: 'tab7', t: 'Check-in', d: 'Khách tự ghi bữa ăn, cân nặng trên trang riêng, bạn xem ở đây.',
          a: [['fa-share-nodes', 'Bấm Link khách để tạo link và gửi cho khách.'],
              ['fa-bell', 'Số trên icon là số check-in mới bạn chưa xem.']] },
        { el: '#btn-tab6', tab: 'tab6', t: 'Thu nhập', d: 'Doanh thu theo tháng và tiền từng khách đã đóng.',
          a: [['fa-coins', 'Ở Khách đóng tiền, bấm Đã đóng đủ hoặc Ghi số tiền.'],
              ['fa-bell', 'Số trên icon là số khách sắp hết gói hoặc tới hẹn đóng tiền.']] },
        { el: '#btn-tab8', tab: 'tab8', t: 'Thư viện', d: 'Tất cả phần của app nằm chung một danh sách.',
          a: [['fa-hand-pointer', 'Không nhớ phần nào ở đâu thì vào đây, chạm để mở.']] },
        { el: '#uiModeSeg', tab: 'tab1', t: 'Chế độ hiển thị', d: 'Đổi cách bày app cho hợp máy và lúc dùng.',
          a: [['fa-table-list', 'Đầy đủ: hiện mọi phần trên một trang. Đơn giản: chia thành từng ô lớn.'],
              ['fa-briefcase', 'Ghi nhanh: chỉ giữ các mục cần khi đang dạy.']] },
        { el: '#appLogo', tab: 'tab1', t: 'Cài đặt', d: 'Tài khoản, ngôn ngữ và tiền tệ nằm trong logo.',
          a: [['fa-gear', 'Chạm 1 lần vào logo để mở Cài đặt.'],
              ['fa-stopwatch', 'Chạm 2 lần để mở đồng hồ bấm giờ.']] },
        { el: '#tourBtn', tab: 'tab1', t: 'Mở lại hướng dẫn', d: 'Bấm nút này bất cứ lúc nào. Muốn được chỉ từng chỗ bấm thì vào mục đó rồi chọn Hướng dẫn thao tác.', a: [] }
    ];

    /* =====================================================================
       HƯỚNG DẪN THAO TÁC TỪNG MỤC (người dùng bấm thật trên app)
       GUIDE[mục] = các phần; phần = { cv: trang con ở Đơn giản / Ghi nhanh (trống = màn chính của mục), m: chế độ được dùng, s: các bước }
       m: f = Đầy đủ, s = Đơn giản, w = Ghi nhanh. Ở Đơn giản, bước "bấm vào ô" và "bấm nút quay lại" tự thêm.
       Bước = [loại, chỗ làm nổi, tên, lời chỉ, tuỳ chọn]
         go  = phải bấm vào chỗ sáng mới qua bước (chỉ dùng cho nút mở / đóng, không đổi dữ liệu)
         try = bấm / điền thật được, làm xong tự qua bước; không muốn làm thì chạm ra ngoài
         see = chỉ xem, chạm màn hình để qua. Nút có thể xóa / đè / gửi dữ liệu thì luôn để see
       Tuỳ chọn { unless: 'selector' } = đã có cái đó thì bỏ bước; row = làm nổi cả khung cha; m = chỉ ở chế độ đó; big = chỉ lấy hình to (bỏ icon). Chỗ nào đang không có trên màn thì bước đó tự bỏ qua.
       ===================================================================== */
    const WORK = ['try', '#workBar', 'Chọn khách đang dạy', 'Bấm vào đây để chọn khách. Khách có lịch hôm nay nằm trên cùng, kèm giờ dạy.'];
    const GUIDE = {
        tab1: [
            { m: 'w', s: [WORK] },
            { m: 'fsw', s: [
                ['see', '#todayCard .td-main.td-link', 'Lịch dạy hôm nay', 'Mỗi dòng là 1 buổi dạy. Bấm vào tên để mở lịch của khách đó.', { row: '.td-row' }],
                ['see', '#todayCard button[onclick*="\'done\'"]', 'Điểm danh nhanh', 'Dạy xong bấm dấu tích. Khách nghỉ bấm Vắng, app tự lùi buổi đó.', { row: '.td-row' }],
                ['try', '#todayCard .td-al-tg', 'Cần chú ý', 'Bấm vào để xem khách sắp hết gói, tới hẹn đóng tiền hoặc lâu chưa ghi meal.']] },
            { m: 'w', s: [['see', '#todayCard .td-cl', 'Khách đang chọn', 'Tuổi, cân nặng, bodyfat và TDEE của khách. Bấm Sửa để cập nhật.']] },
            { cv: 'form', m: 'fs', s: [
                ['go', '#clientAddBtn', 'Thêm khách', 'Bấm Thêm khách để mở phiếu thông tin.', { unless: '#clientForm.cf-open' }],
                ['try', '#cName', 'Tên khách', 'Gõ tên khách mới. Chưa muốn thêm bây giờ thì cứ đi tiếp.'],
                ['see', '#cAge', 'Tuổi, cân nặng, bodyfat', 'Điền 3 số này để app tính TDEE và lượng đạm phù hợp.', { row: '.grid' }],
                ['see', '#cGoal', 'Mục tiêu', 'Chọn tăng cơ, giảm mỡ hoặc giữ dáng. App dựa vào đây để gợi ý kcal.'],
                ['see', '#cSteps', 'Vận động thật', 'Số bước mỗi ngày, công việc, số buổi tạ và cardio. Điền càng đúng thì TDEE càng sát.', { row: '.grid' }],
                ['see', '#clientForm button[onclick="estimateTdee()"]', 'Tính TDEE', 'Điền xong thì bấm nút này, app tự tính TDEE.'],
                ['see', '#cTarget', 'Kcal mục tiêu', 'Số kcal khách ăn mỗi ngày. Meal Plan sẽ cân món theo số này.'],
                ['see', '#clientForm button[type="submit"]', 'Lưu khách', 'Bấm nút này để lưu. Khách sẽ hiện ở mọi mục khác.']] },
            { cv: 'list', m: 'fs', s: [
                ['see', '#clientsTbody button[onclick^="editClient"]', 'Sửa thông tin', 'Bấm Sửa khi khách đổi cân nặng hoặc mục tiêu.'],
                ['see', '#clientsTbody [data-lpc]', 'Mở nhanh', 'Giữ tay vào tên khách để mở thẳng Meal Plan, Plan tập hoặc bảng tạ của khách đó.']] }
        ],
        tab2: [
            { cv: 'menu', m: 'fs', s: [
                ['try', '#mealClientSel', 'Chọn khách', 'Bấm vào đây, chọn khách cần lên thực đơn.'],
                ['see', '#mealModeSeg', 'Kiểu thực đơn', 'Chung: 1 thực đơn cho mọi ngày. Ngày tập + Cardio: 2 thực đơn riêng. Thi đấu: theo ngày thi.'],
                ['try', '[id^="mealSearch_"]', 'Tìm món', 'Gõ tên món, ví dụ ức gà. Danh sách bên dưới tự lọc theo chữ bạn gõ.'],
                ['see', '[id^="mealSel_"]', 'Chọn món rồi thêm', 'Chọn món ở đây rồi bấm Thêm để đưa vào thực đơn.'],
                ['see', 'button[onclick^="setMealAuto("]', 'Tự động hoặc Thủ công', 'Tự động: app chia gram cho đủ kcal mục tiêu. Thủ công: bạn tự nhập gram.', { row: 'parent' }],
                ['try', 'button[onclick="toggleMacro()"]', 'Bảng macro', 'Đạm, bột, mỡ và kcal đang có so với mục tiêu. Bấm để xem chi tiết.'],
                ['see', 'button[onclick^="spSetManual("]', 'Chia bữa', 'App tự chia món vào các bữa. Chọn Thủ công nếu muốn tự xếp.', { row: 'parent' }],
                ['see', '#btnShareClient', 'Gửi cho khách', 'Xong thực đơn thì bấm nút này để đăng và lấy link gửi khách.']] },
            { cv: 'food', m: 'fs', s: [
                ['go', '#foodLibToggle', 'Mở danh sách món', 'Bấm để mở danh sách món ăn.', { unless: '#foodLibCard.fl-open' }],
                ['see', '#favList button[onclick^="quickPickFood"]', 'Món hay dùng', 'Bấm vào tên món để chọn nhanh món đó cho thực đơn.'],
                ['see', '#fName', 'Thêm món mới', 'Nhập tên, đạm, bột, mỡ và calo theo số gram gốc, rồi bấm Lưu.', { row: 'form' }],
                ['try', '#foodLibSearch', 'Tìm món có sẵn', 'Gõ tên món để tìm. Bấm ngôi sao cạnh món để đưa vào Hay dùng.']] }
        ],
        tab3: [
            { cv: 'plan', m: 'fs', s: [
                ['try', '#wpClientSelect', 'Chọn khách', 'Bấm vào đây, chọn khách cần lên plan.'],
                ['go', '#wpHeadCard button[onclick="wpaOpen()"]', 'Tự động xếp', 'Bấm nút này để app xếp plan giúp bạn.'],
                ['see', '#wpaBody', 'Chọn nhu cầu của khách', 'Mục tiêu, trình độ, số buổi mỗi tuần, chấn thương cần tránh. App điền sẵn theo hồ sơ, bạn đổi lại nếu cần.'],
                ['go', '#wpaFoot button[onclick="wpaPreview()"]', 'Xếp bài', 'Bấm Xếp bài để xem thử. Plan cũ của khách chưa bị đổi.'],
                ['see', '#wpaModal .wpa-tabs', 'So sánh các plan', 'Mỗi plan có điểm trên 100. Bấm từng số để xem và so sánh.'],
                ['see', '#wpaFoot button[onclick="wpaApply()"]', 'Dùng plan này', 'Ưng plan nào thì bấm nút này để dùng cho khách. Plan cũ sẽ được thay.'],
                ['go', '#wpaModal button.w-8[onclick="wpaClose()"]', 'Đóng bảng', 'Giờ bấm dấu X để đóng, plan của khách vẫn giữ nguyên.'],
                ['see', '#wpBtnAddDay', 'Tự soạn từng ngày', 'Muốn tự soạn thì bấm nút này để thêm ngày tập, tối đa 7 ngày.'],
                ['try', '[id^="wpSearch_"]', 'Tìm bài tập', 'Gõ tên bài hoặc nhóm cơ, ví dụ ngực. Danh sách chọn bài sẽ tự lọc.'],
                ['see', 'button[onclick^="wpAddFromDaySelect("]', 'Thêm bài vào ngày', 'Chọn bài xong thì bấm nút này. Sau đó sửa set, reps và thời gian nghỉ ngay trong bảng.'],
                ['see', '#wpBtnOrder', 'Sắp thứ tự', 'App xếp lại thứ tự bài trong buổi theo nhóm cơ ưu tiên, không đổi bài và số set.'],
                ['see', '#wpBtnDone', 'Xong, chấm điểm', 'Soạn xong thì bấm nút này để khóa plan và xem điểm trên 100.'],
                ['see', '#wpHeadCard button[onclick^="openShareModal"]', 'Gửi cho khách', 'Khách xem plan và tự ghi mức tạ trên link riêng.']] },
            { cv: 'lib', m: 'fs', s: [
                ['go', '#wpLibToggle', 'Mở thư viện bài', 'Bấm để mở danh sách bài tập.', { unless: '#wpLibCol.fl-open' }],
                ['try', '#wpLibSearch', 'Tìm bài', 'Gõ tên bài hoặc nhóm cơ để tìm nhanh.'],
                ['see', '#wpLibBody tbody tr', 'Từng bài tập', 'Mỗi dòng có số set, reps, nhóm cơ. Bấm vid để mở video hướng dẫn trên YouTube.'],
                ['see', '#bdBtn', 'Mô hình 3D', 'Bấm vào cơ trên mô hình để xem những bài tập cho cơ đó.'],
                ['see', '#wpLibEditBtn', 'Chỉnh sửa', 'Thêm bài của riêng bạn hoặc sửa số set, reps mặc định.']] },
            { cv: 'rehab', m: 'fs', s: [
                ['go', '#wpModeRehab', 'Phục hồi vận động', 'Bấm vào đây để mở phần dành cho khách sau chấn thương.', { m: 'f', unless: '#tab3[data-cv="rehab"]' }],
                ['try', '#rhClient', 'Chọn khách', 'Chọn khách đang cần phục hồi.'],
                ['see', '#rhCard [data-a="pick"][data-x="gym"]', 'Chấn thương do tập luyện', 'Chọn chỗ đau để xem cách đổi bài và thêm bài phục hồi vào buổi tập.'],
                ['see', '#rhCard .rh-head [data-a="pick"]', 'Thêm chấn thương', 'Chọn chấn thương và trả lời vài câu, app xếp kế hoạch theo mức đau.']] },
            { cv: 'stretch', m: 'fs', s: [
                ['go', '#wpModeStretch', 'Giãn cơ', 'Bấm vào đây để mở các bài giãn theo nhóm cơ.', { m: 'f', unless: '#tab3[data-cv="stretch"]' }],
                ['see', '#stSeg', 'Trước tập, sau tập', 'Chọn bài cho trước tập, sau tập, hoặc xem cách phục hồi từng nhóm cơ.'],
                ['see', '#stBody [data-a="gbulk"]', 'Thêm bộ gợi ý', 'App chọn bài theo nhóm cơ của buổi tập và thêm vào buổi đó.'],
                ['go', '#wpModePlan', 'Về Plan tập', 'Bấm vào đây để quay lại plan tập.', { m: 'f' }]] }
        ],
        tab5: [
            { m: 'w', s: [WORK] },
            { cv: 'cfg', m: 'fsw', s: [
                ['go', '#schedOvOne', 'Khách đang chọn', 'Bấm vào đây để xem lịch và lộ trình của riêng 1 khách.', { m: 'w', unless: '#schedOvOne.on' }],
                ['try', '#schedClientSel, #sdDuo select', 'Chọn khách', 'Bấm vào đây, chọn khách cần xếp lịch.', { row: 'self', m: 'fs' }],
                ['go', '#schedCfgToggle, #sdDuo button[onclick^="toggleSchedCfg"]', 'Mở phần chỉnh lịch', 'Bấm Chỉnh sửa để đặt ngày tập và số buổi.', { unless: '#schedCfgCard.fl-open' }],
                ['see', '#schedTotal', 'Số buổi và ngày bắt đầu', 'Nhập tổng số buổi của gói và ngày tập đầu tiên.', { row: '.grid' }],
                ['see', '#schedDaysBox', 'Ngày tập trong tuần', 'Tích những thứ khách tập, rồi chọn giờ bắt đầu và thời lượng.'],
                ['see', '#schedSkipBox', 'Tập cách tuần', 'Bật lên nếu khách tập 1 tuần, nghỉ 1 tuần.'],
                ['see', '#schedTimelineList .sd-wk[open] .sd-row', 'Điểm danh từng buổi', 'Bấm dấu tích khi đã tập, dấu X khi vắng. Vắng thì app tự lùi buổi và dời ngày kết thúc.']] },
            { cv: 'week', m: 'fs', s: [
                ['try', '#schedOvSeg', 'Lọc lịch', 'Xem lịch của tất cả khách hoặc chỉ khách đang chọn.'],
                ['see', '#schedOvGrid', 'Lịch cả tuần', 'Mỗi ô màu là 1 buổi dạy. Bấm vào 1 ngày để xem riêng ngày đó.']] }
        ],
        tab4: [
            { m: 'w', s: [WORK] },
            { cv: 'log', m: 'fsw', s: [
                ['try', '#progOwnerSel', 'Chọn khách', 'Bấm vào đây, chọn khách cần ghi tạ.'],
                ['try', '#progDayTabs', 'Chọn buổi tập', 'Bấm vào buổi khách đang tập để hiện đúng các bài của buổi đó.', { m: 'fs' }],
                ['try', '#qkBar', 'Chọn buổi tập', 'Bấm vào buổi khách đang tập. Chấm nhỏ ở góc là buổi nên tập tiếp.'],
                ['try', '#tab4 .wt-g input', 'Điền số KG', 'Điền mức tạ rồi bấm dấu tích. Để trống mà bấm tích thì app lấy số lần trước.'],
                ['see', '#tab4 .wt-pk', 'Chọn nhanh', 'Mở bánh xe chọn số kg và reps, đỡ phải gõ.'],
                ['try', '#progDaysContainer input[id^="pkg_"]', 'Điền số KG', 'Điền mức tạ của từng set. Số được lưu ngay, không cần bấm lưu.'],
                ['see', '#progDaysContainer .pk-smart', 'Điền thông minh', 'Mở bánh xe chọn số quanh mức tạ lần trước, đỡ phải gõ.'],
                ['see', '#progWeekPill', 'Xem tuần khác', 'Bấm mũi tên để xem lại các tuần trước. App giữ 4 tuần gần nhất.'],
                ['see', '#progDeload', 'Tuần deload', 'App đếm số tuần tập nặng. Khách cần nghỉ nhẹ thì bấm Tuần này deload.'],
                ['see', '#progClientLog', 'Khách tự ghi', 'Khách ghi tạ trên link riêng thì số tự về bảng này.']] },
            { cv: 'chart', m: 's', s: [
                ['try', '#progChartBox select', 'Chọn khách', 'Chọn khách muốn xem biểu đồ.'],
                ['try', '#progChartBox .pc-mg', 'Lọc theo nhóm cơ', 'Bấm 1 nhóm cơ để chỉ xem các bài của nhóm đó.', { row: 'parent' }],
                ['see', '#progChartBox svg', 'Đọc biểu đồ', 'Mỗi cột là mức tạ cao nhất của 1 tuần. Cột cao dần là khách đang lên tạ.', { big: 1 }]] }
        ],
        tab7: [
            { m: 'w', s: [WORK, ['see', '#ckWorkSeg', 'Xem thể trạng', 'Bấm Thể trạng để xem cân nặng, số đo, ảnh trước và sau và biểu đồ của khách đang chọn.']] },
            { cv: 'cklog', m: 'fsw', s: [
                ['try', '#ckClientSel', 'Chọn khách', 'Bấm vào đây, chọn khách muốn xem check-in.'],
                ['see', '#ckHeadCard button[onclick="ckOpenShare()"]', 'Link khách', 'Bấm để tạo link và gửi cho khách. Khách mở link là ghi được, không cần tài khoản.'],
                ['see', '#ckTiles', 'Tổng quan', 'Cân trung bình tuần, thay đổi so với tuần trước và mức ăn đủ kcal 7 ngày qua.'],
                ['see', '#ckApplyW', 'Cập nhật cân nặng', 'Bấm để đưa cân nặng khách vừa ghi vào hồ sơ, khỏi nhập lại.'],
                ['try', '#ckList button[onclick^="ckWkToggle"]', 'Lịch sử theo tuần', 'Bấm vào 1 tuần để mở hoặc gấp từng ngày khách đã ghi.']] },
            { cv: 'ckphoto', m: 'fs', s: [
                ['see', '#ckPhotoBox', 'Ảnh trước và sau', 'Ảnh khách gửi nằm ở đây. Bấm So trước và sau để đặt 2 ảnh cạnh nhau.']] },
            { cv: 'ckchart', m: 's', s: [
                ['try', '#ckChartBox button[onclick^="ckProgPick"]', 'Chọn chỉ số', 'Cân nặng, số đo, kcal hoặc giấc ngủ. Bấm 1 mục để đổi biểu đồ.', { row: 'parent' }],
                ['see', '#ckChartBox svg', 'Đọc biểu đồ', 'Thay đổi của khách qua các tuần gần nhất.', { big: 1 }]] },
            { m: 'f', s: [['see', '#ckMeBtn', 'Check-in của tôi', 'Phần riêng để bạn tự ghi ăn uống và cân nặng của mình.']] }
        ],
        tab6: [
            { cv: 'pay', m: 'fs', s: [
                ['see', '#payTiles', 'Tổng tiền tháng này', 'Tiền đã nhận, số khách còn thiếu và số khách sắp hết gói.'],
                ['try', '#paySeg', 'Lọc khách', 'Bấm Chưa đóng đủ hoặc Sắp hết gói để chỉ xem những khách đó.'],
                ['see', '#payList button[onclick^="payQuick"], #payList button[onclick*="\'add\'"]', 'Ghi tiền', 'Đã đóng đủ: ghi hết số còn thiếu. Ghi số tiền: khách đóng một phần.', { row: 'parent' }],
                ['see', '#payList button[onclick*="\'renew\'"]', 'Gia hạn gói', 'Khách tập tiếp thì bấm nút này để mở gói mới.'],
                ['see', '#payList button[onclick^="openPayModal"]', 'Xem lịch sử đóng', 'Bấm vào tên khách để xem các lần đóng tiền và biên lai.']] },
            { cv: 'month', m: 'fs', s: [
                ['try', '#revMonthBlock button[onclick^="revShiftMonth"]', 'Đổi tháng', 'Bấm mũi tên để xem tháng trước hoặc tháng sau.', { row: 'parent' }],
                ['see', '#revMonthTiles', 'Thu nhập tháng', 'Thực thu tính theo buổi đã dạy. Dự kiến là khi dạy đủ lịch cả tháng.']] },
            { cv: 'year', m: 'fs', s: [
                ['see', '#revYearChart', 'Thu nhập 12 tháng', 'Mỗi cột là 1 tháng, phần đậm là tiền đã thu theo buổi dạy.']] },
            { cv: 'pkg', m: 'fs', s: [
                ['see', '#revTbody tr', 'Giá mỗi buổi', 'Nhập giá 1 buổi của từng khách. Mọi số tiền khác tính từ đây.'],
                ['see', '#revTfoot', 'Tổng doanh thu', 'Cộng các khách đang được tích ở đầu dòng.']] }
        ],
        tab8: [
            { m: 's', s: [
                ['see', '#libList .lib-box', 'Danh sách mọi phần', 'Bấm vào dòng nào là mở thẳng phần đó. Nút quay lại sẽ đưa bạn về đây.']] }
        ]
    };

    const CSS = `
        #tourOv { z-index: 9980; overflow: hidden; pointer-events: none; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; }
        #tourOv .tour-catch { position: absolute; inset: 0; pointer-events: auto; cursor: pointer; touch-action: none; }
        #tourOv .tour-hole { pointer-events: none; position: absolute; border-radius: 16px; box-shadow: 0 0 0 200vmax rgba(0,0,0,.62); outline: 2.5px solid #fff; outline-offset: 0; transition: left .28s ease, top .28s ease, width .28s ease, height .28s ease; }
        #tourOv .tour-hole.off { outline-color: transparent; }
        #tourOv.act .tour-hole { animation: tourPulse 1.2s ease-in-out infinite; }
        #tourOv.nudge .tour-hole { animation: tourNudge .35s ease 2; }
        @keyframes tourPulse { 50% { outline-offset: 5px; } }
        @keyframes tourNudge { 50% { outline-width: 7px; } }
        #tourOv .tour-card { pointer-events: auto; cursor: pointer; position: absolute; box-sizing: border-box; width: min(340px, calc(100vw - 24px)); max-height: calc(100% - 24px); overflow-y: auto; padding: 16px; border-radius: 18px; background: #fff; color: #111; border: 1px solid #e5e5e5; }
        #tourOv .tour-top { display: flex; align-items: center; gap: 10px; }
        #tourOv .tour-top button { flex: none; margin: -6px -8px -6px -6px; }
        #tourOv .tour-ico { width: 36px; height: 36px; flex: none; border-radius: 10px; display: flex; align-items: center; justify-content: center; background: #111; color: #fff; font-size: 15px; }
        #tourOv h3 { flex: 1; min-width: 0; margin: 0; font-size: 18px; line-height: 1.25; font-weight: 800; }
        #tourOv .tour-n { flex: none; font-size: 12px; font-weight: 700; color: #6b6b6b; font-variant-numeric: tabular-nums; }
        #tourOv .tour-d { margin: 10px 0 0; font-size: 14px; line-height: 1.5; color: #333; }
        #tourOv ul { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 10px; }
        #tourOv li { display: flex; gap: 10px; font-size: 14px; line-height: 1.45; font-weight: 600; }
        #tourOv li i { flex: none; width: 18px; text-align: center; line-height: 20px; color: #6b6b6b; }
        #tourOv .tour-ft { display: flex; align-items: center; gap: 6px; min-height: 40px; margin: 14px -8px -8px; }
        #tourOv :is(.tour-top, .tour-ft) button { min-height: 40px; padding: 0 10px; border: 0; border-radius: 10px; background: transparent; color: #555; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
        #tourOv button:focus-visible { outline: 2px solid currentColor; }
        #tourOv .tour-ft span { margin-left: auto; padding-right: 8px; font-size: 13px; font-weight: 800; }
        #tourOv .tour-do { display: flex; gap: 8px; margin: 12px 0 0; font-size: 14px; line-height: 1.45; font-weight: 700; }
        #tourOv .tour-do i { line-height: 20px; }
        #tourOv .tour-bar { height: 3px; border-radius: 2px; margin: 12px 0 0; background: #e5e5e5; overflow: hidden; } #tourOv .tour-bar i { display: block; height: 100%; background: #111; }
        #tourOv .tour-ft .main { margin-left: auto; padding: 0 14px; background: #111; color: #fff; }
        #tourOv.menu .tour-card { cursor: default; }
        #tourOv .tour-modes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; margin: 14px 0 0; padding: 3px; border-radius: 12px; background: #f0f0f0; }
        #tourOv .tour-modes button { padding: 0 4px; min-height: 36px; border: 0; border-radius: 9px; background: transparent; color: #555; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
        #tourOv .tour-modes button.on { background: #111; color: #fff; }
        #tourOv .tour-list { display: grid; gap: 0; margin: 10px 0 0; }
        #tourOv .tour-list button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 44px; padding: 0 6px; border: 0; border-top: 1px solid #ececec; background: transparent; color: inherit; font: inherit; font-size: 15px; font-weight: 700; text-align: left; cursor: pointer; }
        #tourOv .tour-list button:first-child { border-top: 0; }
        #tourOv .tour-list i:first-child { width: 22px; text-align: center; } #tourOv .tour-list span { flex: 1; min-width: 0; } #tourOv .tour-list i:last-child { font-size: 12px; color: #8a8a8a; } #tourOv .tour-list small { font-size: 12px; font-weight: 600; color: #6b6b6b; }
        #tourOv .tour-row { display: flex; align-items: center; border-top: 1px solid #ececec; } #tourOv .tour-row button { border-top: 0; }
        #tourOv .tour-row button:last-child { flex: none; width: auto; min-height: 36px; margin-left: 6px; padding: 0 10px; gap: 6px; border-radius: 9px; background: #f0f0f0; font-size: 13px; } #tourOv .tour-row button:last-child i { width: auto; font-size: 11px; color: inherit; }
        html.dark #tourOv .tour-row { border-color: #2e2e2e; } html.dark #tourOv .tour-row button:last-child { background: #262626; }
        html.dark #tourOv .tour-bar { background: #333; } html.dark #tourOv .tour-bar i { background: #f5f5f5; }
        html.dark #tourOv .tour-ft .main, html.dark #tourOv .tour-modes button.on { background: #f5f5f5; color: #111; }
        html.dark #tourOv .tour-modes { background: #262626; } html.dark #tourOv .tour-list button { color: #f5f5f5; border-color: #2e2e2e; } html.dark #tourOv .tour-list small { color: #a3a3a3; }
        html.dark #tourOv .tour-card { background: #171717; color: #f5f5f5; border-color: #3a3a3a; }
        html.dark #tourOv .tour-ico { background: #f5f5f5; color: #111; }
        html.dark #tourOv .tour-d { color: #d4d4d4; }
        html.dark #tourOv :is(.tour-n, li i, .tour-top button, .tour-ft button:not(.main), .tour-modes button:not(.on)) { color: #a3a3a3; }
        @media (max-height: 430px) { #tourOv .tour-card { width: min(420px, calc(100vw - 100px)); padding: 12px 14px; } #tourOv.guide .tour-card { width: 330px; } #tourOv ul { margin-top: 8px; gap: 6px; } #tourOv .tour-d { margin-top: 6px; } #tourOv .tour-ft { margin-top: 6px; } }
        @media (prefers-reduced-motion: reduce) { #tourOv .tour-hole { transition: none; animation: none !important; } }`;

    const $ = (s) => document.querySelector(s);
    const shown = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (!el.checkVisibility || el.checkVisibility()); };   /* checkVisibility: bỏ phần nằm trong khung đang gấp */
    const wait = (ms) => new Promise(r => setTimeout(r, ms));
    const TABS = ['tab1', 'tab2', 'tab3', 'tab5', 'tab4', 'tab7', 'tab6', 'tab8'];
    const tabStep = (id) => STEPS.find(s => s.el === '#btn-' + id);
    const tabIcon = (id) => (($('#btn-' + id + ' .tab-ico i') || {}).className || '');
    const modeKey = () => uiWork ? 'w' : uiMode === 'simple' ? 's' : 'f';
    const btn = (k, text, cls) => '<button type="button" data-tour="' + k + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + text + '</button>';
    const top_ = (ico, t, right) => '<div class="tour-top"><span class="tour-ico"><i class="' + ico + '"></i></span><h3>' + t + '</h3>' + right + '</div>';

    let ov = null, view = '', last = 0;   /* view: menu | tour | guide */

    /* ---------- Lớp phủ dùng chung ---------- */
    function layer() {
        if (ov) return;
        if (!$('#tourCss')) { const st = document.createElement('style'); st.id = 'tourCss'; st.textContent = CSS; document.head.appendChild(st); }
        ov = document.createElement('div'); ov.id = 'tourOv';
        ov.className = 'fixed inset-0';   /* 2 lớp này báo cho app biết đang có lớp phủ: chặn chạm 2 lần mở đồng hồ và vuốt đổi mục */
        ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Hướng dẫn'); ov.tabIndex = -1;
        ov.innerHTML = '<div class="tour-catch"></div><div class="tour-hole off"></div><div class="tour-card" aria-live="polite"></div>';
        ov.addEventListener('wheel', (e) => { if (!e.target.closest('.tour-card')) e.preventDefault(); }, { passive: false });
        document.addEventListener('click', onClick, true); document.addEventListener('change', onChange, true); document.addEventListener('keydown', onKey, true);
        window.addEventListener('resize', place);
        document.body.appendChild(ov); ov.focus({ preventScroll: true });
        last = Date.now(); PTTour.on = true;
    }
    function setView(v) { layer(); view = v; ov.classList.toggle('menu', v === 'menu'); ov.classList.toggle('guide', v === 'guide'); ov.classList.remove('act', 'nudge'); }
    function card(html) { const c = ov.querySelector('.tour-card'); c.innerHTML = html; c.scrollTop = 0; }

    /* Chỗ sáng quanh khung r (null = không có), bấm xuyên qua được khi open */
    function light(r, open) {
        const hole = ov.querySelector('.tour-hole'), ca = ov.querySelector('.tour-catch'), p = 4;
        hole.classList.toggle('off', !r);
        if (!r) { hole.style.cssText = 'left:50%;top:50%;width:0;height:0'; ca.style.clipPath = ''; return; }
        const x = r.left - p, y = r.top - p, x2 = r.right + p, y2 = r.bottom + p;
        hole.style.cssText = `left:${x}px;top:${y}px;width:${x2 - x}px;height:${y2 - y}px`;
        ca.style.clipPath = open ? `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${x}px ${y}px, ${x2}px ${y}px, ${x2}px ${y2}px, ${x}px ${y2}px, ${x}px ${y}px)` : '';
    }
    /* Đặt thẻ cạnh chỗ sáng: dưới, trên, rồi 2 bên; chỗ nào vừa thì dùng */
    function putCard(r, side) {
        const c = ov.querySelector('.tour-card'), W = ov.clientWidth, H = ov.clientHeight, w = c.offsetWidth, h = c.offsetHeight, G = 18, M = 12;
        const at = (x, y) => { c.style.left = Math.max(M, Math.min(W - w - M, x)) + 'px'; c.style.top = Math.max(M, Math.min(H - h - M, y)) + 'px'; };
        if (!r) return at((W - w) / 2, (H - h) / 2);
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const below = () => at(cx - w / 2, r.bottom + G), above = () => at(cx - w / 2, r.top - G - h), right = () => at(r.right + G, cy - h / 2), left = () => at(r.left - G - w, cy - h / 2);
        const fb = r.bottom + G + h + M <= H, fa = r.top - G - h >= M, fr = r.right + G + w + M <= W, fl = r.left - G - w >= M;
        if (side) return cx < W / 2 ? right() : left();
        if (fb) below(); else if (fa) above(); else if (fr) right(); else if (fl) left(); else if (cy < H / 2) below(); else above();
    }
    function place() { if (!ov) return; if (view === 'tour') tourPlace(); else if (view === 'guide') { G.key = ''; } else putCard(null); }

    function close() {
        if (!ov) return;
        if (view === 'tour') tourEnd();
        G.run++; ov.remove(); ov = null; view = '';
        document.removeEventListener('click', onClick, true); document.removeEventListener('change', onChange, true); document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('resize', place);
        PTTour.on = false;
    }

    /* ---------- Bấm / phím ---------- */
    function onClick(e) {
        if (!ov) return;
        if (!ov.contains(e.target)) { if (view === 'guide') guideHit(e, 'click'); return; }
        e.stopPropagation();
        const b = e.target.closest('[data-tour]'), k = b ? b.dataset.tour : '';
        if (k === 'close') return close();
        const now = Date.now(); if (now - last < 250) return; last = now;   /* chạm đúp không nhảy 2 bước */
        if (view === 'menu') { if (b) menuPick(k); else if (!e.target.closest('.tour-card')) close(); }
        else if (k === 'menu') menu();
        else if (view === 'tour') { if (k === 'prev') tourGo(at - 1); else tourGo(at + 1); }
        else if (k === 'prev') guideGo(G.i - 1, -1);
        else if (k === 'help') guideHelp();
        else if (k === 'next' || G.kind !== 'go') guideGo(G.i + 1, 1);
        else { ov.classList.remove('nudge'); void ov.offsetWidth; ov.classList.add('nudge'); setTimeout(() => ov && ov.classList.remove('nudge'), 750); }   /* bước phải bấm: nháy viền chỉ chỗ */
    }
    function onChange(e) { if (view === 'guide' && !ov.contains(e.target)) guideHit(e, 'change'); }
    function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return close(); }
        if (!ov.contains(e.target) || e.target.closest('[data-tour]') || view === 'menu') return;   /* đang gõ trong app thì không chen vào */
        const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ' ? 1 : 0; if (!d) return;
        e.preventDefault(); e.stopPropagation();
        if (view === 'tour') tourGo(at + d); else if (d < 0 || G.kind !== 'go') guideGo(G.i + d, d);
    }

    /* ---------- Bảng chọn ---------- */
    function menu(doneTab) {
        if (view === 'tour') tourEnd();
        G.run++; setView('menu'); light(null);
        const m = modeKey(), cur = ($('.tab-panel:not(.hidden)') || {}).id;
        const seg = [['full', 'f', 'Đầy đủ'], ['simple', 's', 'Đơn giản'], ['work', 'w', 'Ghi nhanh']].map(x => btn('mode-' + x[0], x[2], x[1] === m ? 'on' : '')).join('');
        const rows = TABS.filter(id => shown($('#btn-' + id))).map(id => '<div class="tour-row">' + btn('tab-' + id, '<i class="' + tabIcon(id) + '"></i><span>' + tabStep(id).t + '</span>' + (id === doneTab ? '<small>Vừa xem</small>' : id === cur ? '<small>Đang mở</small>' : '') + '<i class="fa-solid fa-chevron-right"></i>') + btn('vid-' + id, '<i class="fa-solid fa-play"></i>Video') + '</div>').join('');
        card(top_('fa-solid fa-circle-question', doneTab ? 'Xong một mục' : 'Hướng dẫn', btn('close', 'Đóng')) +
            '<p class="tour-d">' + (doneTab ? 'Chọn mục khác để xem tiếp, hoặc đóng lại để dùng app.' : 'Bấm vào mục để được chỉ từng bước, hoặc bấm Video để xem mẫu.') + '</p>' +
            '<div class="tour-modes">' + seg + '</div>' +
            '<div class="tour-list">' + btn('all', '<i class="fa-solid fa-table-cells-large"></i><span>Xem nhanh cả app</span><i class="fa-solid fa-chevron-right"></i>') + rows + '</div>');
        putCard(null);
    }
    function menuPick(k) {
        if (k === 'all') return tourStartAll();
        if (k.indexOf('vid-') === 0) { close(); return tourVideo(k.slice(4)); }   /* video: tour-video.js */
        if (k.indexOf('mode-') === 0) { setUiMode(k.slice(5)); return menu(); }
        const id = k.slice(4);
        guideStart(id, true);
    }

    /* =====================================================================
       XEM NHANH CẢ APP
       ===================================================================== */
    let steps = [], at = 0, back = null, timer = 0;

    /* Hiện tạm 1 mục phía sau. Không gọi switchTab vì hàm đó có lưu, hỏi quyền thông báo và đánh dấu check-in đã xem */
    function peek(tab) {
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('hidden', p.id !== tab));
        try { if (tab === 'tab7') renderCheckins(); else if (tab === 'tab8') renderLib(); } catch (e) {}
        navMark(tab);
        window.scrollTo(0, 0);
    }
    function tourPlace() {
        const s = steps[at], el = s.el && $(s.el), r = el ? el.getBoundingClientRect() : null;
        light(r); putCard(r, r && s.el.indexOf('#btn-') === 0 && getComputedStyle($('#appNav')).flexDirection === 'column');   /* menu dọc: thẻ nằm cạnh menu */
    }
    function tourGo(i) {
        if (i < 0) return; if (i >= steps.length) return close();
        at = i;
        const s = steps[i], end = i === steps.length - 1, src = s.el && $(s.el);
        if (s.tab) peek(s.tab);
        const ico = s.ico || (((src && src.querySelector('i[class*="fa-"]') || {}).className || '').match(/fa-(?!solid|regular)[a-z0-9-]+/) || ['fa-sliders'])[0];
        card(top_('fa-solid ' + ico, s.t, '<span class="tour-n">' + (i + 1) + '/' + steps.length + '</span>' + (end ? '' : btn('close', 'Bỏ qua'))) +
            '<p class="tour-d">' + s.d + '</p>' +
            (s.a.length ? '<ul>' + s.a.map(a => '<li><i class="fa-solid ' + a[0] + '"></i><span>' + a[1] + '</span></li>').join('') + '</ul>' : '') +
            '<div class="tour-ft">' + (i && !end ? btn('prev', 'Quay lại') : '') + '<span>' + (end ? 'Chạm để kết thúc' : 'Chạm để tiếp tục') + '</span></div>');
        tourPlace();
        clearTimeout(timer); timer = setTimeout(place, 320);   /* đo lại sau khi menu / trang chạy xong hiệu ứng */
    }
    function tourStartAll() {
        const cur = $('.tab-panel:not(.hidden)'), nav = $('#appNav'), act = nav.querySelector('.tab-active');
        try { if (typeof lazyFlush === 'function') lazyFlush(); } catch (e) {}   /* bản tối ưu tốc độ vẽ các mục ẩn sau: vẽ nốt để có nội dung khi hiện ra */
        back = { tab: cur ? cur.id : 'tab1', nav: act ? act.id.replace('btn-', '') : '', y: window.scrollY || 0, cv: [], seen: Object.assign({}, ckSeenSnap), ck: selectedCkClientId };
        PTTour.peek = true;
        /* đang mở trang con thì tạm về trang chính của mục (Ghi nhanh thì giữ nguyên vì mỗi mục chỉ có 1 trang) */
        if (!uiWork) document.querySelectorAll('.tab-panel[data-cv]').forEach(p => { back.cv.push([p, p.dataset.cv, p.dataset.mev]); delete p.dataset.cv; delete p.dataset.mev; });
        nav.classList.remove('nav-open');
        steps = STEPS.filter(s => !s.el || shown($(s.el)));
        setView('tour'); tourGo(0);
    }
    function tourEnd() {
        clearTimeout(timer);
        back.cv.forEach(([p, cv, mev]) => { p.dataset.cv = cv; if (mev) p.dataset.mev = mev; });
        selectedCkClientId = back.ck;
        peek(back.tab); if (back.nav) navMark(back.nav);
        ckSeenSnap = back.seen; PTTour.peek = false;
        window.scrollTo(0, back.y); view = '';
    }

    /* =====================================================================
       HƯỚNG DẪN THAO TÁC
       ===================================================================== */
    const G = { run: 0, i: 0, list: [], tab: '', kind: '', el: null, key: '', hit: false };

    function guideList(tab, onlyCv) {
        const m = modeKey(), out = [], segs = (GUIDE[tab] || []).filter(g => g.m.includes(m)), P = '#' + tab;
        const pages = segs.filter(g => g.cv);
        segs.forEach(g => {
            if (onlyCv && g.cv !== onlyCv) return;
            const ss = g.s.filter(x => !(x[4] && x[4].m) || x[4].m.includes(m));
            if (m === 's' && g.cv && !onlyCv) out.push(['go', P + ' > .cl-tiles .cl-tile[onclick*="\'' + g.cv + '\'"]', '', 'Bấm vào ô này để mở.', { unless: P + '[data-cv="' + g.cv + '"]', name: 1 }]);
            out.push(...ss);
            if (m === 's' && g.cv && !onlyCv && g !== pages[pages.length - 1]) out.push(['go', P + ' > .cl-back > button', 'Quay lại', 'Bấm vào đây để quay về các ô của mục này.']);
        });
        return out;
    }
    function guideStart(tab, home) {
        const p = document.getElementById(tab); if (!p) return;
        if (p.classList.contains('hidden')) switchTab(tab);
        let cv = p.dataset.cv || '';
        /* chọn từ bảng thì đi từ màn chính của mục; bấm nút trong trang con thì chỉ hướng dẫn trang đó */
        if (cv && !uiWork && (home || !(GUIDE[tab] || []).some(g => g.cv === cv))) { const b = p.querySelector(':scope > .cl-back > button'); if (shown(b)) b.click(); cv = p.dataset.cv || ''; }
        G.list = guideList(tab, !uiWork && (uiMode === 'simple' || cv === 'rehab' || cv === 'stretch') ? cv : ''); G.tab = tab;
        setView('guide'); guideGo(0, 1);
    }
    function find(st) {
        const o = st[4] || {}; if (o.unless && $(o.unless)) return null;
        const el = [...document.querySelectorAll(st[1])].find(e => shown(e) && (!o.big || e.getBoundingClientRect().width > 150)); if (!el) return null;
        return !o.row || o.row === 'self' ? el : o.row === 'parent' ? el.parentElement : el.closest(o.row) || el;
    }
    async function guideGo(i, d) {
        const run = ++G.run, from = G.i, slow = d > 0 && G.kind === 'go';
        G.kind = ''; ov.classList.remove('act');
        let el = null;
        for (; i >= 0 && i < G.list.length; i += d) {
            el = find(G.list[i]);
            /* vừa bấm mở trang / bảng: chờ nó hiện ra rồi mới tính là không có */
            for (let k = 0; !el && slow && i === from + 1 && k < (/wpa/.test(G.list[i][1]) ? 40 : 10) && !(G.list[i][4] || {}).unless; k++) { await wait(100); if (run !== G.run || !ov) return; el = find(G.list[i]); }
            if (el) break;
        }
        if (run !== G.run || !ov) return;
        if (!el) { if (d < 0) { G.run++; return guideGo(from, 1); } return menu(G.tab); }
        const st = G.list[i], act = st[0] !== 'see';
        G.i = i; G.el = el; G.kind = st[0]; G.hit = false; G.key = '';
        const canBack = G.list.slice(0, i).some(x => find(x));
        const name = (st[4] || {}).name ? ((el.querySelector('.cl-tile-name') || {}).textContent || '') : st[2];
        card(top_(tabIcon(G.tab), name, btn('close', 'Thoát')) +
            '<p class="tour-d">' + st[3] + '</p>' +
            (act ? '<p class="tour-do"><i class="fa-solid fa-hand-pointer"></i><span>' + (st[0] === 'go' ? 'Bấm vào chỗ đang sáng' : 'Làm thử ở chỗ đang sáng, hoặc bấm Tiếp theo') + '</span></p>' : '') +
            '<div class="tour-bar"><i style="width:' + Math.round((i + 1) / G.list.length * 100) + '%"></i></div>' +
            '<div class="tour-ft">' + (canBack ? btn('prev', 'Quay lại') : btn('menu', 'Mục khác')) + (st[0] === 'go' ? btn('help', 'Bấm giúp tôi', 'main') : st[0] === 'try' ? btn('next', 'Tiếp theo', 'main') : '<span>Chạm để tiếp tục</span>') + '</div>');
        ov.classList.toggle('act', act);
        guideScroll(el);
        guideTrack(run);
    }
    /* Kéo chỗ cần xem lên phần trên màn hình, chừa chỗ cho thẻ ở dưới */
    function headBottom() { const h = $('#appHeader'), s = getComputedStyle(h).position; const r = h.getBoundingClientRect(); return (s === 'sticky' || s === 'fixed') && r.bottom > 0 ? Math.min(r.bottom, 90) : 0; }
    function guideScroll(el) {
        const modal = el.closest('.fixed');
        el.scrollIntoView({ block: modal ? 'center' : 'nearest', inline: 'center', behavior: 'instant' });
        if (modal) return;
        const y = window.scrollY + el.getBoundingClientRect().top - headBottom() - 24;

        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
    }
    /* Bám theo chỗ sáng khi trang cuộn, bảng trượt vào hoặc nội dung vẽ lại */
    function guideTrack(run) {
        if (run !== G.run || !ov) return;
        if (!G.el.isConnected) { const e = find(G.list[G.i]); if (e) G.el = e; }
        const b = G.el.getBoundingClientRect(), W = ov.clientWidth, H = ov.clientHeight, h = ov.querySelector('.tour-card').offsetHeight;
        const key = [b.left, b.top, b.width, b.height, W, H, h].map(Math.round).join();
        if (key !== G.key && b.width) {
            G.key = key;
            const L = Math.max(8, b.left), R = Math.min(W - 8, b.right), T = Math.max(8, b.top);
            /* khung cao quá thì chỉ sáng phần trên, đủ chỗ cho thẻ */
            const w = ov.querySelector('.tour-card').offsetWidth, beside = b.height <= H - 16 && (L - w - 30 >= 0 || W - R - w - 30 >= 0);
            const room = H - 12 - h - 26 - T, up = beside || T - 12 - h - 26 >= 0, B = Math.min(H - 8, b.bottom, up || b.bottom - T <= Math.max(48, room) ? H : T + Math.max(48, room));
            const r = { left: L, right: R, top: T, bottom: B, width: R - L, height: B - T };
            light(r, G.kind !== 'see' && !G.hit); putCard(r);
        }
        requestAnimationFrame(() => guideTrack(run));
    }
    /* Người dùng bấm / đổi giá trị ở chỗ sáng → sang bước sau */
    function guideHit(e, type) {
        if (G.hit || !G.el || !G.el.contains(e.target) || G.kind === 'see' || !G.kind) return;
        const t = e.target, field = t.matches('select, textarea, input:not([type="checkbox"]):not([type="radio"])');
        if (type === 'click' ? field || !t.closest('button, a, summary, label, [onclick], input') : !field) return;   /* ô nhập thì chờ nhập xong */
        G.hit = true; const run = G.run, i = G.i;
        /* khóa ngay chỗ sáng: chạm tiếp vào đúng chỗ cũ không bấm nhầm nút của màn mới vừa hiện ra */
        setTimeout(() => { if (run === G.run && ov) ov.querySelector('.tour-catch').style.clipPath = ''; }, 0);
        setTimeout(() => { if (run === G.run && ov) guideGo(i + 1, 1); }, 380);
    }
    function guideHelp() { if (G.el && G.kind === 'go') G.el.click(); }

    /* where: 'here' = nút trong mục đang mở, 'tab1'... = nút Làm thử ở video, trống = nút trên đầu trang */
    function start(where) {
        if (ov) return;
        const cur = $('.tab-panel:not(.hidden)');
        $('#appNav').classList.remove('nav-open');
        if (where === 'here' && cur && GUIDE[cur.id]) guideStart(cur.id); else if (GUIDE[where]) guideStart(where, true); else menu();
    }
    window.PTTour = { on: false, peek: false, start, close };
})();
