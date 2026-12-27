/* Kịch bản từng video: title, sub, intro = [Việt, English]; a.cap(Việt, English) = phụ đề.
   Mỗi cảnh chạy được cả hai dạng: a.wide = true là laptop (chế độ Đầy đủ), false là điện thoại (chế độ Đơn giản). */
const at = (tab) => async ({ p }) => { await p.evaluate((t) => { pickClient('c_lan'); switchTab(t); }, tab); await p.waitForTimeout(500); };
const SUB = { meal: ['Meal Plan', 'Meal Plan'], plan: ['Plan tập', 'Workout plan'] };
/* dòng bài tập: ngày z (từ 0), dòng n; tay cầm kéo hoặc cả dòng */
const exRow = ([z, n]) => document.querySelectorAll('#wpDaysContainer [data-wp-zone]')[z].querySelectorAll('tr[data-exid]')[n];
const exGrip = ([z, n]) => document.querySelectorAll('#wpDaysContainer [data-wp-zone]')[z].querySelectorAll('tr[data-exid]')[n].querySelector('.dnd-handle');
const mealRow = (n) => document.querySelectorAll('[data-meal-zone]')[0].querySelectorAll('tr[data-mrow]')[n];
const mealGrip = (n) => document.querySelectorAll('[data-meal-zone]')[0].querySelectorAll('tr[data-mrow]')[n].querySelector('.meal-handle');
const undoBtn = () => [...document.querySelectorAll('button')].find((x) => /^(Hoàn tác|Undo)/.test(x.textContent.trim()) && x.getBoundingClientRect().width);
const autoBtn = `#tab2 button[onclick="setMealAuto('main', true)"]`;
const openPlan = (a) => a.go('tab3', '[onclick*="plan"]', 'Mở Plan tập khách.', 'Open Client workout plan.', 'Mở mục Plan tập ở menu bên trái.', 'Open Workout plan in the left menu.');
const openMenu = (a) => a.go('tab2', '[onclick*="menu"]', 'Mở Thực đơn khách.', 'Open Client menu.', 'Mở mục Meal Plan ở menu bên trái.', 'Open Meal Plan in the left menu.');

module.exports = {
khach: { title: ['Thêm khách mới', 'Add a new client'], sub: ['Thông tin khách', 'Clients'], intro: ['Thêm khách và để app tính sẵn TDEE.', 'Add a client and let the app work out TDEE.'], from: 'tab5',
    prep: async ({ p }) => { await p.evaluate(() => { switchTab('tab1'); clientView(''); document.querySelector('#tab1 .cl-tile').scrollIntoView({ block: 'center' }); }); },
    run: async (a) => {
        await a.go('tab1', '[data-kind=form]', 'Ở mục Khách, bấm ô Hồ sơ khách.', 'In Clients, tap Client profile.', 'Mở mục Thông tin khách ở menu bên trái.', 'Open Clients in the left menu.');
        a.cap('Gõ tên khách.', 'Type the client’s name.'); await a.type('#cName', a.lang === 'en' ? 'Alex Carter' : 'Trần Hoàng Nam');
        a.cap('Điền tuổi, cân nặng và bodyfat.', 'Enter age, weight and body fat.'); await a.type('#cAge', '28'); await a.type('#cWeight', '74'); await a.type('#cBf', '20');
        a.cap('Chọn giới tính và mục tiêu tập.', 'Choose gender and training goal.'); await a.pick('#cGender', 'M'); await a.pick('#cGoal', 'Tăng cơ nạc (Lean Bulk)');
        a.cap('Điền số bước chân mỗi ngày. Càng đúng thì TDEE càng sát.', 'Enter daily steps. The more accurate, the closer the TDEE.'); await a.type('#cSteps', '8000');
        a.cap('Bấm Tính TDEE, app tính và gợi ý kcal.', 'Tap Calculate TDEE to get the number and a kcal suggestion.'); await a.tap('#clientForm button[onclick="estimateTdee()"]', { after: 1500 });
        a.cap('Bấm Lưu. Khách sẽ hiện ở mọi mục khác.', 'Tap Save. The client now appears in every section.'); await a.tap('#clientForm button[type=submit]', { settle: 900, after: 1200 });
    } },

/* ---------------- MEAL PLAN ---------------- */
meal: { title: ['App tự chia gram cho đủ calo', 'Let the app set the grams'], sub: SUB.meal, intro: ['Bạn chọn món, app lo phần tính toán.', 'You pick the foods. The app does the math.'], prep: at('tab2'),
    run: async (a) => {
        await openMenu(a);
        a.cap('Gõ tên món để tìm, rồi bấm Thêm.', 'Type a food name, then tap Add.'); await a.type('#mealSearch_main', a.lang === 'en' ? 'oats' : 'yến mạch');
        await a.tag('gv_add', () => { const g = document.querySelector('#mealGram_main'); return [...document.querySelectorAll('#tab2 button')].find((x) => /Thêm|Add/.test(x.textContent) && x.closest('form,div').parentElement.contains(g) && x.getBoundingClientRect().width); }); await a.tap('#gv_add', { settle: 700 });
        a.cap('Bấm Tự động. App chia lại gram mọi món cho đúng kcal mục tiêu.', 'Tap Auto. The app resets every food’s grams to hit the kcal target.'); await a.tap(autoBtn, { settle: 800, after: 900 });
        await a.tag('gv_bar', () => document.querySelector(`#tab2 button[onclick="mealRebalanceNow('main')"]`).parentElement.parentElement.closest('div[class*=emerald],div[class*=amber]') || document.querySelector(`#tab2 button[onclick="mealRebalanceNow('main')"]`).parentElement);
        a.cap('Thanh này cho biết thực đơn đang lệch bao nhiêu kcal so với mục tiêu.', 'This bar shows how far the menu is from the target.'); await a.look('#gv_bar', 1200);
        a.cap('Khách muốn ăn đúng lượng nào thì sửa gram món đó.', 'Client wants a fixed amount? Change that food’s grams.'); await a.tag('gv_gram', () => document.querySelectorAll('[data-meal-zone]')[0].querySelectorAll('tr[data-mrow]')[0].querySelector('input[type=number]')); await a.type('#gv_gram', '150', { clear: 1 });
        a.cap('App giữ món đó (hiện ổ khóa) và tự cân lại các món khác.', 'The app locks that food and rebalances the others.'); await a.look('[data-meal-zone] table', 1800, .5);
        a.cap('Mở Bảng macro để chỉnh tỷ lệ đạm, bột, mỡ.', 'Open the macro table to change the protein, carb and fat split.'); await a.tap('#tab2 button[onclick="toggleMacro()"]', { settle: 700 });
        await a.tag('gv_pct', () => [...document.querySelectorAll(`#tab2 input[onchange*="updateMealRatio('main','p'"]`)][0]);
        a.cap('Sửa một ô %, hai ô còn lại và gram các món đổi theo.', 'Change one % and the other two and all grams follow.'); await a.type('#gv_pct', '32', { clear: 1 }); await a.look('[data-meal-zone] table', 1500, .5);
        a.cap('Mở Kiểm theo nghiên cứu để xem thực đơn còn thiếu gì.', 'Open the research check to see what the menu is missing.'); await a.tap('#tab2 .cp-check summary', { at: .25, settle: 500 }); await a.look('#tab2 .cp-check', 2200, .45);
    } },
keomon: { title: ['Kéo thả món ăn', 'Drag and drop foods'], sub: SUB.meal, intro: ['Thêm, đổi chỗ và xóa món chỉ bằng một lần kéo.', 'Add, reorder and remove foods with one drag.'],
    prep: async ({ p }) => { await p.evaluate(() => { pickClient('c_lan'); switchTab('tab2'); setMealAuto('main', true); }); await p.waitForTimeout(600); },
    run: async (a) => {
        await openMenu(a);
        if (a.wide) {
            await a.scroll('[data-meal-zone] table', .5);
            a.cap('Bên trái là món hay dùng. Giữ biểu tượng chấm rồi kéo món vào thực đơn.', 'Your favourites are on the left. Hold the dots and drag a food into the menu.');
            await a.tag('gv_from', () => [...document.querySelectorAll('.food-dnd')].find((x) => /Cá rô phi|Tilapia/.test(x.textContent)).querySelector('.food-dnd-h')); await a.scroll('#gv_from', .4); await a.tag('gv_to', mealRow, 4); await a.drag('#gv_from', '#gv_to', { see: '[data-meal-zone] table' });
            a.cap('Món vào cuối bảng, gram đã được tính sẵn.', 'It joins the end of the table with grams already worked out.'); await a.tag('gv_new', () => [...document.querySelectorAll('[data-meal-zone]')[0].querySelectorAll('tr[data-mrow]')].pop()); await a.look('#gv_new', 1700); await a.scroll('[data-meal-zone] table', .5);
        } else {
            a.cap('Mỗi món có một biểu tượng chấm ở đầu dòng. Đó là chỗ để kéo.', 'Each food has dots at the start of its row. That is the handle.'); await a.scroll('[data-meal-zone] table', .62); await a.tag('gv_h', mealGrip, 1); await a.look('#gv_h', 1500);
        }
        a.cap('Giữ rồi kéo lên hoặc xuống để đổi thứ tự.', 'Hold, then drag up or down to reorder.'); await a.tag('gv_from', mealGrip, 4); await a.tag('gv_to', mealRow, 1); await a.drag('#gv_from', '#gv_to', { side: 'before', see: '#gv_to' });
        a.cap('Kéo món ra ngoài bảng rồi thả là xóa.', 'Drag a food outside the table and drop it to delete.'); await a.tag('gv_from', mealGrip, 3); await a.drag('#gv_from', a.wide ? { left: '[data-meal-zone]' } : { above: '[data-meal-zone]' });
        a.cap('Lỡ tay thì bấm Hoàn tác.', 'Changed your mind? Tap Undo.'); await a.tag('gv_undo', undoBtn); await a.tapToast('#gv_undo');
        a.cap('Sau mỗi lần thêm hoặc bớt, app tự cân lại gram cho đủ kcal.', 'After each change the app rebalances the grams to hit your kcal.'); await a.look('[data-meal-zone] table', 1800, .5);
    } },
chiabua: { title: ['Chia thực đơn vào từng bữa', 'Split the menu into meals'], sub: SUB.meal, intro: ['App chia sẵn 3 hoặc 5 bữa, bạn chỉnh lại nếu cần.', 'The app splits it into 3 or 5 meals. Adjust if you like.'],
    prep: async ({ p }) => { await p.evaluate(() => { pickClient('c_lan'); switchTab('tab2'); setMealAuto('main', true); }); await p.waitForTimeout(600); },
    run: async (a) => {
        await openMenu(a); const S = (on) => `#tab2 button[onclick="spSetManual('main', ${on})"]`;
        a.cap('Ở phần Chia bữa ăn, bấm App tự chia.', 'In Meal split, tap App splits it.'); await a.tap(S(false), { at: .3, settle: 800, after: 700 });
        await a.tag('gv_sp', () => { const b = document.querySelector(`#tab2 button[onclick="spSetManual('main', false)"]`); let q = b; while (q && !q.querySelector('table')) q = q.parentElement; return [...q.querySelectorAll('table')].pop(); });
        a.cap('Món được chia đều đạm vào từng bữa. Mỗi bữa có tổng calo riêng.', 'Protein is spread across meals, and each meal shows its own calories.'); await a.look('#gv_sp', 2200, .5);
        await a.tag('gv_5', () => [...document.querySelectorAll('#tab2 button')].find((x) => /^5 (bữa|meals)/.test(x.textContent.trim()) && x.getBoundingClientRect().width));
        a.cap('Khách ăn nhiều bữa nhỏ thì bấm 5 bữa.', 'Clients who eat small meals? Tap 5 meals.'); await a.tap('#gv_5', { at: .3, settle: 700, after: 1500 });
        a.cap('Muốn tự xếp thì bấm Thủ công, rồi Thêm món vào từng bữa.', 'Prefer your own split? Tap Manual, then add foods to each meal.'); await a.tap(S(true), { at: .3, settle: 700 }); await a.tag('gv_it', () => [...document.querySelectorAll(`#tab2 button[onclick^="spAddItem('main'"]`)][0]); await a.tap('#gv_it', { settle: 700 }); await a.tag('gv_fill', () => document.querySelector(`#tab2 button[onclick^="spFill('main'"]`)); await a.tap('#gv_fill', { settle: 600 });
        await a.tag('gv_left', () => { const b = document.querySelector(`#tab2 button[onclick^="spAddItem('main'"]`); let q = b; while (q && !q.querySelector('table')) q = q.parentElement; let t = q.querySelector('table').closest('.overflow-x-auto').previousElementSibling; return t || q; });
        a.cap('App báo mỗi món còn lại bao nhiêu gram chưa chia.', 'The app shows how many grams of each food are still unassigned.'); await a.look('#gv_left', 1800);
        a.cap('Xong thì bấm Gửi cho khách để lấy link.', 'When done, tap Send to client to get the link.'); await a.look('#btnShareClient', 1200);
    } },
thidau: { title: ['Thực đơn cho người thi đấu', 'Contest prep menu'], sub: SUB.meal, intro: ['Nhập ngày thi, app tính lộ trình siết an toàn.', 'Enter the contest date and get a safe cutting plan.'],
    prep: at('tab2'),
    run: async (a) => {
        await openMenu(a); a.cap('Bấm Thi đấu.', 'Tap Competition.'); await a.tap('#btnMealMode3', { settle: 800 });
        a.cap('Chọn ngày thi hoặc ngày cân.', 'Set the contest or weigh-in date.'); const d = await a.p.evaluate(() => { const x = new Date(Date.now() + 70 * 864e5); return x.toISOString().slice(0, 10); }); await a.pick('#tab2 input[onchange^="compSet(\'date\'"]', d); a.hold(500);
        await a.tag('gv_gw', () => document.querySelector(`#tab2 input[onchange^="compSet('goalW'"]`).closest('.grid') || document.querySelector(`#tab2 input[onchange^="compSet('goalW'"]`).parentElement.parentElement);
        a.cap('App tự đặt cân nặng và bodyfat mục tiêu, vẫn trong mức an toàn.', 'The app sets a goal weight and body fat that stay within safe limits.'); await a.look('#gv_gw', 2000);
        await a.tag('gv_kc', () => [...document.querySelectorAll('#tab2 .grid')].find((g) => g.children.length === 4 && /kcal/.test(g.textContent) && /TDEE/.test(g.textContent) && g.getBoundingClientRect().width));
        a.cap('Kèm calo, đạm, bột, mỡ mỗi ngày tính theo cân nặng hiện tại.', 'You also get daily calories, protein, carbs and fat for today’s weight.'); await a.look('#gv_kc', 2000);
        a.cap('App không cho ăn dưới mức tối thiểu và báo khi mục tiêu quá gấp.', 'It never goes below the minimum and warns you if the goal is too fast.'); await a.tag('gv_wn', () => gvSee('#gv_kc').nextElementSibling); await a.look('#gv_wn', 1600);
        await a.tag('gv_nx', () => { const b = [...document.querySelectorAll('#tab2 button')].find((x) => /Phục hồi sau thi|recovery|Post/i.test(x.textContent) && x.getBoundingClientRect().width); return b && b.parentElement.parentElement; });
        a.cap('Tới đích thì chọn plan tiếp theo: siết tiếp, giữ form hoặc phục hồi.', 'When the goal is met, pick what’s next: keep cutting, hold or recover.'); await a.look('#gv_nx', 1800);
    } },
mon: { title: ['Thêm món ăn riêng', 'Add your own food'], sub: SUB.meal, intro: ['Lưu món khách hay ăn để dùng lại.', 'Save foods your clients eat often.'], prep: at('tab2'),
    run: async (a) => {
        await a.go('tab2', '[onclick*="food"]', 'Mở Thư viện món ăn.', 'Open Food library.', 'Mở mục Meal Plan ở menu bên trái.', 'Open Meal Plan in the left menu.');
        if (a.wide) { a.cap('Bấm Bảng thông tin, rồi Thêm món mới vào bảng.', 'Open the info table, then add a new food.'); await a.tap('#foodViewInfo', { settle: 600 }); await a.tap('#foodFormToggle', { settle: 600 }); }
        else if (!await a.p.evaluate(() => !!document.querySelector('#foodLibCard.fl-open'))) { a.cap('Bấm để mở danh sách món.', 'Tap to open the list.'); await a.tap('#foodLibToggle', { settle: 700 }); }
        a.cap('Nhập tên món.', 'Enter the food name.'); await a.type('#fName', a.lang === 'en' ? 'Greek yogurt' : 'Sữa chua Hy Lạp');
        a.cap('Nhập đạm, bột, mỡ và calo theo nhãn trên bao bì.', 'Enter protein, carbs, fat and calories from the label.');
        for (const id of await a.p.evaluate(() => [...document.querySelectorAll('#foodLibCard form input')].filter((x) => x.getBoundingClientRect().width).map((x) => x.id))) { const k = /pro|^fP$/i.test(id) ? '9' : /carb|^fC$/i.test(id) ? '4' : /fat|^fF$/i.test(id) ? '5' : /cal|kcal/i.test(id) ? '97' : ''; if (k) await a.type('#' + id, k, { clear: 1 }); }
        a.cap('Bấm Lưu là món nằm trong thư viện.', 'Tap Save and it joins the library.'); await a.tap('#foodLibCard form button[type=submit]', { settle: 800, after: 1000 });
        a.cap('Tìm món ở đây. Bấm ngôi sao để đưa vào Hay dùng.', 'Search here. Tap the star to add it to Favourites.'); await a.type('#foodLibSearch', a.lang === 'en' ? 'yogurt' : 'sữa chua'); await a.p.waitForTimeout(500); await a.shot(120); await a.scroll('#foodLibSearch', .2); a.hold(1300);
    } },

/* ---------------- PLAN TẬP ---------------- */
plan: { title: ['App tự xếp plan tập', 'Let the app build the plan'], sub: SUB.plan, intro: ['App xếp nhiều plan theo nhu cầu của khách để bạn chọn.', 'The app builds several plans around your client. You choose.'], prep: at('tab3'),
    run: async (a) => {
        await openPlan(a); const c = (x) => `#wpaBody button[onclick="${x}"]`;
        a.cap('Bấm Tự động xếp.', 'Tap Auto build.'); await a.tap('#wpHeadCard button[onclick="wpaOpen()"]', { settle: 700 });
        a.cap('Tuổi và giới tính lấy sẵn từ hồ sơ. Chọn mục tiêu của khách.', 'Age and gender come from the profile. Pick the goal.'); await a.tap(c("wpaSet('goal','hyp')"));
        a.cap('Chọn số buổi mỗi tuần.', 'Pick sessions per week.'); await a.tap(c("wpaSet('n',4)"));
        a.cap('Có chấn thương thì tích vào. App bỏ các bài dễ làm đau chỗ đó.', 'Any injury? Tick it. The app skips exercises that load that area.'); await a.tap(`#wpaBody button[onclick^="wpaToggle('inj'"]`);
        a.cap('Bấm Xếp bài để xem thử. Plan cũ chưa bị đổi.', 'Tap Build plan to preview. The current plan is untouched.'); await a.tap('#wpaFoot button[onclick="wpaPreview()"]', { settle: 1500, after: 700 });
        a.cap('App xếp sẵn nhiều plan. Mỗi ô là điểm của một plan, vương miện là điểm cao nhất.', 'You get several plans. Each box is a score, and the crown marks the best.'); await a.look('#wpaModal .wpa-tabs', 1500);
        a.cap('Bấm từng ô để so sánh.', 'Tap a box to compare.'); await a.tap('#wpaModal .wpa-tabs button:nth-child(2)', { settle: 700, after: 900 }); await a.tap('#wpaModal .wpa-tabs button:nth-child(4)', { settle: 700, after: 900 });
        a.cap('Mỗi nhóm cơ có tổng set mỗi tuần. Vạch đứng là mức tối thiểu nên có.', 'Weekly sets per muscle. The vertical mark is the recommended minimum.'); await a.tag('gv_set', () => [...document.querySelectorAll('#wpaBody .wpa-lbl')].find((x) => /Tổng set|Total sets/i.test(x.textContent)).parentElement); await a.look('#gv_set', 1800);
        a.cap('Bấm vào đây để biết vì sao app xếp như vậy.', 'Tap here to see why the app built it this way.'); await a.tap('#wpaBody details.wpa-why summary', { at: .3, settle: 500, after: 1800, act: () => { document.querySelector('#wpaBody details.wpa-why').open = true; } });
        a.cap('Kéo xuống để xem bài từng ngày. Ưng thì bấm Dùng plan này.', 'Scroll to see each day. Happy with it? Tap Use this plan.'); await a.scroll('#wpaBody .wpa-day', .5); a.hold(1000); await a.tap('#wpaFoot button[onclick="wpaApply()"]', { settle: 1200, after: 1200 });
    } },
diem: { title: ['App chấm điểm plan tập', 'How plans are scored'], sub: SUB.plan, intro: ['Plan bạn tự soạn cũng được chấm trên thang 100.', 'Plans you write yourself are scored out of 100 too.'], prep: at('tab3'),
    run: async (a) => {
        await openPlan(a); const bar = (k) => a.tag('gv_b', (n) => { const L = document.querySelector('#wpaBody .wpa-bar').children; return L[n]; }, k);
        a.cap('Soạn xong thì bấm Xong, chấm điểm.', 'Finished writing? Tap Done, score it.'); await a.tap('#wpBtnDone', { settle: 1000, after: 700 });
        a.cap('Đây là điểm của plan, kèm số buổi và số set mỗi tuần.', 'This is the plan’s score, with sessions and weekly sets.'); await a.look('#wpaBody .wpg-top', 1300);
        a.cap('App chỉ ra nhóm cơ còn thiếu và cần thêm mấy set.', 'The app tells you which muscles fall short and how many sets to add.'); await a.tag('gv_note', () => document.querySelector('#wpaBody .wpa-note') || document.querySelector('#wpaBody .wpg-top').nextElementSibling); await a.look('#gv_note', 1900);
        a.cap('Xanh là đủ, cam là hơi ít. Vạch đứng là mức tối thiểu nên có.', 'Green is enough, orange is a bit low. The mark is the recommended minimum.'); await a.tag('gv_set', () => [...document.querySelectorAll('#wpaBody .wpa-lbl')].find((x) => /Tổng set|Total sets/i.test(x.textContent)).parentElement); await a.look('#gv_set', 1900);
        a.cap('Điểm gồm 9 phần. Nặng nhất là đủ set mỗi tuần, 20 điểm.', 'The score has 9 parts. Weekly sets count most, at 20 points.'); await a.scroll('#wpaBody .wpa-bar', .5); await bar(1); await a.look('#gv_b', 1700);
        a.cap('Phần nào mất điểm đều ghi rõ lý do ngay bên dưới.', 'Every part that loses points says why right below it.'); await bar(3); await a.look('#gv_b', 1900); await bar(6); await a.look('#gv_b', 1500);
        a.cap('Bấm Sửa lại để mở khóa plan và bổ sung.', 'Tap Edit again to unlock the plan and improve it.'); await a.tap('#wpaFoot button[onclick="wpReopen()"], #wpaModal button[onclick="wpReopen()"]', { settle: 900 });
        a.cap('Thêm bài cho nhóm cơ còn thiếu, ví dụ tay trước.', 'Add an exercise for a weak spot, such as biceps.'); await a.type('#wpSearch_lan_d2_s1', 'curl'); await a.tap(`#wpDaysContainer button[onclick="wpAddFromDaySelect('lan_d2',1)"]`, { settle: 700, after: 700 });
        a.cap('Tăng số set cho mông và đùi.', 'Add more sets for glutes and legs.'); for (const n of [1, 2]) { await a.tag('gv_s', (n) => document.querySelectorAll('#wpDaysContainer [data-wp-zone]')[0].querySelectorAll('tr[data-exid]')[n].querySelector('input[onchange*="\'sets\'"]'), n); await a.type('#gv_s', '5', { clear: 1 }); }
        a.cap('Chấm lại, điểm tăng lên ngay.', 'Score it again and the number goes up.'); await a.tap('#wpBtnDone', { settle: 1000, after: 500 }); await a.look('#wpaBody .wpg-top', 1700);
    } },
keotha: { title: ['Kéo thả bài tập', 'Drag and drop exercises'], sub: SUB.plan, intro: ['Soạn plan bằng cách kéo, không cần gõ.', 'Build a plan by dragging. No typing needed.'], prep: at('tab3'),
    run: async (a) => {
        await openPlan(a);
        if (a.wide) {
            await a.scroll('#wpDaysContainer > *', .28);
            a.cap('Bên trái là thư viện bài. Giữ biểu tượng chấm rồi kéo bài vào ngày tập.', 'The library is on the left. Hold the dots and drag an exercise into a day.');
            await a.tag('gv_from', () => [...document.querySelectorAll('.wp-dnd-src[data-kind="lib"] .dnd-handle')].filter((x) => { const r = x.getBoundingClientRect(); return r.width && r.top > 250 && r.top < 600; })[1]); await a.tag('gv_to', exRow, [0, 1]); await a.drag('#gv_from', '#gv_to', { side: 'before', see: '#wpDaysContainer > *' });
            a.cap('Vạch ngang cho biết bài sẽ nằm ở đâu. Set, reps và giờ nghỉ có sẵn.', 'A line shows where it will land. Sets, reps and rest come filled in.'); await a.tag('gv_new', exRow, [0, 1]); await a.look('#gv_new', 1700);
        } else {
            a.cap('Mỗi bài có một biểu tượng chấm ở đầu dòng. Đó là chỗ để kéo.', 'Each exercise has dots at the start of its row. That is the handle.'); await a.scroll('#wpDaysContainer > *', .4); await a.tag('gv_h', exGrip, [0, 0]); await a.look('#gv_h', 1500);
        }
        a.cap('Kéo lên hoặc xuống để đổi thứ tự tập.', 'Drag up or down to change the order.'); await a.tag('gv_from', exGrip, [0, 3]); await a.tag('gv_to', exRow, [0, 0]); await a.drag('#gv_from', '#gv_to', { side: 'before', see: '#gv_to' });
        a.cap('Kéo sang ngày khác để chuyển buổi.', 'Drag to another day to move it.'); await a.tag('gv_from', exGrip, [0, a.wide ? 2 : 3]); await a.scroll('#gv_from', a.wide ? .4 : .17); await a.tag('gv_to', exRow, [1, 0]); await a.drag('#gv_from', '#gv_to', { side: a.wide ? 'after' : 'before', n: 36, see: '#gv_to' });
        a.cap('Kéo ra ngoài bảng rồi thả là xóa bài.', 'Drag it outside the table and drop to delete.'); if (a.wide) { await a.tag('gv_from', exGrip, [1, 0]); await a.drag('#gv_from', { left: '#wpDaysContainer > *' }); } else { await a.scroll('#wpDaysContainer > *', .62); await a.tag('gv_from', exGrip, [0, 1]); await a.drag('#gv_from', { above: '#wpDaysContainer > *', off: 34 }); }
        a.cap('Lỡ tay thì bấm Hoàn tác.', 'Changed your mind? Tap Undo.'); await a.tag('gv_undo', undoBtn); await a.tapToast('#gv_undo');
        a.cap('Không chắc thứ tự nào tốt? Bấm Sắp thứ tự.', 'Not sure about the order? Tap Reorder.'); await a.tap('#wpBtnOrder', { settle: 800, after: 500 });
        a.cap('Bấm nhóm cơ ưu tiên, app đưa bài của nhóm đó lên trước.', 'Tap a priority muscle and its exercises move up.'); await a.tag('gv_pr', () => [...document.querySelectorAll('#wpaBody button[onclick^="wpoToggle("]')].find((x) => /Mông/.test(x.getAttribute('onclick')))); await a.tap('#gv_pr', { settle: 500, after: 700 }); await a.tag('gv_day', () => document.querySelector('#wpaBody .wpo-star').closest('.wpa-day')); await a.look('#gv_day', 1700, .55);
        a.cap('Bấm Dùng thứ tự này. Số set và số tạ đã ghi vẫn giữ nguyên.', 'Tap Use this order. Your sets and logged weights stay the same.'); await a.tap('#wpaFoot button[onclick="wpoApply()"]', { settle: 900, after: 1000 });
    } },
mohinh: { title: ['Mô hình cơ thể 3D', 'The 3D body model'], sub: SUB.plan, intro: ['Bấm thẳng vào cơ để tìm bài, xem plan đang tập cơ nào.', 'Tap a muscle to find exercises and see what a plan trains.'], prep: at('tab3'),
    run: async (a) => {
        await a.go('tab3', '[onclick*="lib"]', 'Mở Thư viện bài tập.', 'Open Exercise library.', 'Mở mục Plan tập ở menu bên trái.', 'Open Workout plan in the left menu.');
        a.cap('Bấm Mô hình 3D.', 'Tap 3D body.'); await a.tap('#bdBtn', { settle: 3500, after: 700 });
        a.cap('Kéo để xoay, chụm hai ngón hoặc lăn chuột để phóng to.', 'Drag to turn it. Pinch or scroll to zoom in.'); await a.spin('#bdCanvas', a.wide ? 260 : 150); a.hold(200); await a.spin('#bdCanvas', a.wide ? -260 : -150);
        a.cap('Bấm vào cơ nào, cơ đó đỏ lên và mô hình tiến lại gần.', 'Tap a muscle. It turns red and the model moves closer.'); await a.tap(`#bdSide button[onclick="bdPick('chest')"]`, { settle: 60, after: 0 }); await a.live(1500); a.hold(700);
        a.cap('Chọn sâu hơn từng vùng, ví dụ ngực giữa hay ngực dưới.', 'Go deeper into one area, such as mid or lower chest.'); await a.tag('gv_pt', () => [...document.querySelectorAll('#bdSide .bd-ps .bd-p')][2]); await a.tap('#gv_pt', { settle: 60, after: 0 }); await a.live(1200); a.hold(500);
        a.cap('Bài hợp nhất nằm trên cùng. Bấm dấu cộng để thêm vào ngày tập.', 'The best fits come first. Tap plus to add one to a training day.'); await a.tag('gv_plus', () => document.querySelector('#bdSide button[onclick^="bdAdd"]')); await a.tap('#gv_plus', { at: .75, settle: 400, after: 1300 });
        a.cap('Bấm Tất cả nhóm cơ, rồi mở tab Plan tập.', 'Go back to all muscles, then open the Workout plan tab.'); await a.tap('#bdSide button[onclick="bdAll()"]', { at: .5, settle: 1000 }); await a.tap(`#bdSide button[onclick="bdTabSet('plan')"]`, { settle: 1300, after: 500 });
        a.cap('Mô hình tô đỏ các cơ được tập trong ngày. Hồng nhạt là cơ phụ.', 'The model paints that day’s muscles red. Light pink means assisting.'); await a.look('#bdCanvas', 1500);
        a.cap('Đổi ngày để xem plan có bỏ sót cơ nào không.', 'Switch days to check that no muscle is missed.'); await a.tap(`#bdSide button[onclick="bdDaySet('lan_d2')"]`, { settle: 1000, after: 1100 });
        a.cap('Bấm từng bài để biết bài đó vào cơ nào.', 'Tap an exercise to see which muscles it hits.'); await a.tag('gv_e', () => document.querySelector('#bdSide .bd-pr')); await a.tap('#gv_e', { settle: 60, after: 0 }); await a.live(1500); a.hold(900);
        a.cap('Bấm Xoay ra sau để xem mặt lưng. Đổi Nam, Nữ ở góc trên.', 'Tap Turn around to see the back. Switch Male or Female at the top.'); await a.tap('#bodyModal button[onclick="bdTurn()"]', { settle: 60, after: 0 }); await a.live(1300); a.hold(300); await a.tap('#bdM', { settle: 1800, after: 1100 });
    } },
bai: { title: ['Tìm bài tập', 'Find exercises'], sub: SUB.plan, intro: ['Hơn 150 bài có sẵn, kèm set, reps và video.', 'Over 150 exercises with sets, reps and video.'], prep: at('tab3'),
    run: async (a) => {
        await a.go('tab3', '[onclick*="lib"]', 'Mở Thư viện bài tập.', 'Open Exercise library.', 'Mở mục Plan tập ở menu bên trái.', 'Open Workout plan in the left menu.');
        if (a.wide) await a.scroll('#wpLibSearch', .3); a.cap('Gõ tên bài hoặc nhóm cơ.', 'Type an exercise or muscle.'); await a.type('#wpLibSearch', 'row');
        a.cap('Mỗi dòng có set, reps và thời gian nghỉ.', 'Each row shows sets, reps and rest.'); await a.look('#wpLibBody tbody tr', 1300);
        a.cap('Bấm vid để mở video bài tập trên YouTube.', 'Tap vid to open the exercise video on YouTube.'); await a.look('#wpLibBody tbody tr td:last-child', 1300);
        a.cap('Bấm trái tim để lưu bài ưa thích. Tự động xếp sẽ ưu tiên các bài này.', 'Tap the heart to save a favourite. Auto build can use these first.'); await a.tag('gv_hr', () => { const i = document.querySelector('#wpLibBody .fa-heart'); return i.closest('button') || i; }); await a.tap('#gv_hr', { settle: 500, after: 900 });
        a.cap('Bấm Bảng nhóm cơ để xem bài chia theo từng cơ.', 'Tap Muscle group table to see exercises grouped by muscle.'); await a.tag('gv_tb', () => [...document.querySelectorAll('#tab3 button')].find((x) => /Bảng nhóm cơ|Muscle/.test(x.textContent) && x.getBoundingClientRect().width)); await a.tap('#gv_tb', { settle: 800, after: 1600 });
    } },
phuchoi: { title: ['Plan sau chấn thương', 'Post-injury plan'], sub: ['Phục hồi vận động', 'Movement recovery'], intro: ['App xếp kế hoạch phục hồi theo mức đau.', 'The app plans recovery around pain level.'], prep: at('tab3'),
    run: async (a) => {
        await a.go('tab3', '[onclick*="rehab"]', 'Mở Phục hồi vận động.', 'Open Movement recovery.'); if (a.wide) { a.cap('Bấm Phục hồi vận động.', 'Tap Movement recovery.'); await a.tag('gv_v', () => [...document.querySelectorAll('#tab3 button')].find((x) => /^(Phục hồi vận động|Movement recovery)$/.test(x.textContent.trim()) && x.getBoundingClientRect().width)); await a.tap('#gv_v', { settle: 900 }); }
        a.cap('Chọn khách, rồi bấm Thêm chấn thương.', 'Choose the client, then tap Add an injury.'); await a.tap('#rhCard .rh-head [data-a="pick"]', { settle: 800 });
        a.cap('Chọn chấn thương của khách.', 'Pick the client’s injury.'); await a.tap('#rhCard [data-a="inj"][data-x="vai_chopxoay"]', { settle: 800 });
        a.cap('Đọc kỹ dấu hiệu nguy hiểm. Có dấu hiệu thì cho khách đi khám trước.', 'Read the warning signs. If any apply, send the client to a doctor first.'); await a.tap('#rhCard [data-a="red"][data-x="0"]', { settle: 600 });
        a.cap('Trả lời bên đau, mức đau và sức hiện tại.', 'Answer which side, pain level and current strength.'); for (const x of ['[data-a="side"][data-x="R"]', '[data-a="ask"][data-x="rest:1"]', '[data-a="ask"][data-x="move:0"]', '[data-a="ask"][data-x="load:1"]']) await a.tap('#rhCard ' + x, { settle: 350, after: 200 });
        a.cap('Bấm Tạo kế hoạch, app chọn bài hợp với giai đoạn này.', 'Tap Create plan and the app picks exercises for this stage.'); await a.tap('#rhCard [data-a="make"]', { settle: 1200, after: 1000 });
        a.cap('Kéo xuống để xem từng bài và mức đau cho phép.', 'Scroll to see each exercise and the allowed pain level.'); await a.p.evaluate(() => { window.__y = scrollY; }); await a.anim(70, ({ k }) => scrollTo(0, __y + 650 * k)); a.hold(1000);
    } },
gian: { title: ['Giãn cơ và phục hồi', 'Stretching and recovery'], sub: ['Giãn cơ', 'Stretching'], intro: ['Chọn bài giãn hợp với buổi tập của khách.', 'Choose stretches that fit the session.'], prep: at('tab3'),
    run: async (a) => {
        await a.go('tab3', '[onclick*="stretch"]', 'Mở Giãn cơ.', 'Open Stretching.'); if (a.wide) { a.cap('Bấm Giãn cơ.', 'Tap Stretching.'); await a.tag('gv_v', () => [...document.querySelectorAll('#tab3 button')].find((x) => /^(Giãn cơ|Stretching)$/.test(x.textContent.trim()) && x.getBoundingClientRect().width)); await a.tap('#gv_v', { settle: 900 }); }
        a.cap('Chọn Trước tập, Sau tập hoặc Phục hồi.', 'Choose Before, After or Recovery.'); await a.tap('#tab3 [data-a="gst"][data-x="s"]', { settle: 700 });
        a.cap('Bấm nhóm cơ cần giãn.', 'Tap the muscle to stretch.'); await a.tap('#tab3 [data-a="gmus"][data-x="back"]', { settle: 700 });
        a.cap('Xem cách làm từng bài ở bên dưới.', 'See how to do each stretch below.'); await a.scroll('#tab3 [data-a="gput"]', .6); a.hold(900);
        a.cap('Bấm Thêm để đưa bài vào buổi tập.', 'Tap Add to put it in the session.'); await a.tap('#tab3 [data-a="gput"]', { settle: 800, after: 1200 });
    } },

/* ---------------- CÁC MỤC KHÁC ---------------- */
lich: { title: ['Xếp lịch và điểm danh', 'Schedule and attendance'], sub: ['Lịch tập', 'Schedule'], intro: ['Đặt lịch một lần, app tự tính ngày kết thúc.', 'Set it once and the app works out the end date.'],
    prep: async ({ p }) => { await p.evaluate(() => { pickClient('c_lan'); switchTab('tab5'); schedView('cfg'); const l = [...document.querySelectorAll(`#tab5 .sd-wk[open] button[onclick*="'done'"]`)]; l[l.length - 1].click(); schedView(''); }); await p.waitForTimeout(3000); },
    run: async (a) => {
        const btn = (k, back) => a.tag('gv_d', ({ k, back }) => { const l = [...document.querySelectorAll(`#tab5 .sd-wk[open] button[onclick*="'${k}'"]`)].filter((x) => x.getBoundingClientRect().width); return l[l.length - back]; }, { k, back });
        await a.go('tab5', '[onclick*="cfg"]', 'Mở Cấu hình lịch.', 'Open Schedule settings.', 'Mở mục Lịch tập ở menu bên trái.', 'Open Schedule in the left menu.');
        const week = async () => { a.cap('Lịch làm việc cho thấy cả tuần của mọi khách.', 'Work schedule shows everyone’s week.'); await a.sub('schedView', '#tab5 .cl-tile[onclick*="week"]'); await a.look('#schedOvGrid', 1800, .5); };
        if (a.wide) await week();
        else { a.cap('Bấm Chỉnh sửa để đặt lịch.', 'Tap Edit to set the schedule.'); await a.tap('#sdDuo button[onclick^="toggleSchedCfg"]', { settle: 900 }); }
        a.cap('Nhập tổng số buổi của gói và ngày bắt đầu.', 'Enter the package’s total sessions and start date.'); await a.look('#schedTotal', 1000); await a.look('#schedStart', 1000);
        a.cap('Tích những thứ khách tập, chọn giờ và thời lượng.', 'Tick the training days, then set time and length.'); await a.look('#schedDaysBox', 1500);
        a.cap('Khách tập xong thì bấm dấu tích.', 'When a session is done, tap the check.'); await btn('done', 1); await a.tap('#gv_d', { settle: 800, after: 800 });
        a.cap('Khách vắng thì bấm dấu X. App tự lùi buổi và dời ngày kết thúc.', 'If absent, tap the X. The app moves the session and the end date.'); await btn('absent', 2); await a.tap('#gv_d', { settle: 900, after: 1200 });
        if (!a.wide) await week();
    } },
ta: { title: ['Ghi mức tạ của khách', 'Log your client’s weights'], sub: ['Tăng tạ', 'Progress'], intro: ['Điền số KG từng set, app tự so với tuần trước.', 'Enter KG per set and the app compares with last week.'],
    prep: async ({ p }) => { await p.evaluate(() => { pickClient('c_lan'); switchTab('tab4'); const o = appState.progWeeks.c_lan, vw = o.viewingWeek; Object.keys(appState.clientWeights).forEach((k) => { if (!k.startsWith('c_lan_')) return; const m = appState.clientWeights[k], v = +m[1]; if (v && vw > 1) { m[vw - 1] = String(v); if (vw > 2) m[vw - 2] = String(Math.max(1, v - 2.5)); if (vw > 3) m[vw - 3] = String(Math.max(1, v - 4)); delete m[vw]; } }); renderProgression(); }).catch((e) => console.log(e.message)); await p.waitForTimeout(500); },
    run: async (a) => {
        await a.go('tab4', ':nth-of-type(2)', 'Mở Bảng ghi tạ.', 'Open Weight log.', 'Mở mục Tăng tạ ở menu bên trái.', 'Open Progress in the left menu.');
        a.cap('Chọn khách đang tập.', 'Choose the client who is training.'); await a.look('#progOwnerSel', 1100);
        a.cap('Chọn buổi tập hôm nay.', 'Choose today’s session.'); await a.tap('#progDayTabs button:nth-of-type(3)', { settle: 700 });
        const id = await a.p.evaluate(() => '#' + [...document.querySelectorAll('#progDaysContainer input[id^=pkg_]')].filter((x) => x.getBoundingClientRect().width)[0].id);
        const prev = await a.p.evaluate(() => progKg(document.querySelector('#progDaysContainer .pk-smart').getAttribute('onclick').match(/,([\d.]+)\)$/)?.[1] || '30'));
        a.cap('Điền số KG của set 1. Số được lưu ngay.', 'Enter the KG for set 1. It saves right away.'); await a.scroll(id, .5);
        if (await a.p.evaluate((s) => { let q = document.querySelector(s).parentElement; while (q && (q.scrollWidth <= q.clientWidth + 2 || !/(auto|scroll)/.test(getComputedStyle(q).overflowX))) q = q.parentElement; window.__h = q; return !!q && q !== document.body; }, id)) await a.anim(18, ({ k }) => { __h.scrollLeft = (__h.scrollWidth - __h.clientWidth) * k; });
        await a.type(id, prev + 2.5); a.hold(500);
        a.cap('Không muốn gõ thì bấm nút này. App gợi ý sẵn số từ tuần trước.', 'Prefer not to type? Tap this. It starts from last week’s number.'); await a.tag('gv_smart', () => document.querySelectorAll('#progDaysContainer .pk-smart')[1]); await a.tap('#gv_smart', { settle: 600 });
        a.cap('Vuốt tới số cần chọn, rồi bấm vào số đó để chốt.', 'Swipe to the number, then tap it to confirm.'); await a.look('.pk-l1', 500); await a.p.evaluate(() => { window.__w = document.querySelector('.pk-l1'); window.__w0 = __w.scrollTop; __w.style.scrollSnapType = 'none'; }); await a.anim(24, ({ k }) => { __w.scrollTop = __w0 + 80 * k; }); a.hold(300); await a.tap('.pk-l1 .whl-it.on', { settle: 700, after: 900 });
        if (a.wide) { a.cap('Tập nặng nhiều tuần liền, app nhắc tuần giảm tải (deload).', 'After several heavy weeks the app suggests a deload week.'); await a.tag('gv_dl', () => [...document.querySelectorAll('#tab4 *')].filter((x) => /deload sau|deload after/i.test(x.textContent) && x.getBoundingClientRect().width > 300).pop()); await a.look('#gv_dl', 1700); return; }
        a.cap('Biểu đồ tăng tạ cho thấy bài nào đang lên.', 'Strength chart shows which lifts are going up.'); await a.sub('progView', '#tab4 .cl-tile:nth-of-type(1)'); await a.tag('gv_mg', () => [...document.querySelectorAll('#progChartBox .pc-mg')].find((x) => /Lưng|Back/i.test(x.textContent))); await a.tap('#gv_mg', { settle: 700 }); await a.look('#progChartBox svg[viewBox]:not(.x)', 1700, .5);
    } },
checkin: { title: ['Nhận check-in của khách', 'Client check-ins'], sub: ['Check-in', 'Check-in'], intro: ['Khách tự ghi trên link riêng, bạn xem ở đây.', 'Clients log on their own link. You see it here.'], prep: at('tab7'),
    run: async (a) => {
        await a.go('tab7', '[onclick*="cklog"]', 'Mở Nhật ký check-in.', 'Open Check-in log.', 'Mở mục Check-in ở menu bên trái.', 'Open Check-in in the left menu.');
        a.cap('Bấm Link khách để lấy link gửi cho khách.', 'Tap Client link to get the link to send.'); await a.tap('#ckHeadCard button[onclick="ckOpenShare()"]', { settle: 900, after: 1500 }); await a.close();
        a.cap('Xem cân nặng, thay đổi và mức ăn đủ kcal.', 'See weight, change and how well they hit their kcal.'); await a.look('#ckTiles', 1500);
        a.cap('Bấm nút này để đưa cân mới vào hồ sơ khách.', 'Tap this to save the new weight to the profile.'); await a.tap('#ckApplyW', { settle: 800, after: 900 });
        a.cap('Bấm vào từng tuần để xem khách đã ghi gì.', 'Tap a week to see what the client logged.'); await a.tag('gv_wk', () => document.querySelectorAll('#ckList button[onclick^="ckWkToggle"]')[1]); await a.tap('#gv_wk', { settle: 800, after: 900 });
        if (a.wide) { a.cap('Ảnh trước và sau giúp thấy thay đổi mà cân nặng không nói hết.', 'Before and after photos show what the scale can’t.'); await a.tag('gv_ph', () => [...document.querySelectorAll('#tab7 *')].filter((x) => /Ảnh trước và sau|Before (and|&) after/i.test(x.textContent) && x.querySelectorAll('img').length > 1).pop()); await a.look('#gv_ph', 1700, .5); return; }
        a.cap('Biểu đồ tăng tiến cho thấy thay đổi qua từng tuần.', 'Progress chart shows change week by week.'); await a.sub('ckView', '#tab7 .cl-tile[onclick*="ckchart"]'); await a.look('#ckChartBox svg[viewBox]', 1700, .5);
    } },
thu: { title: ['Ghi tiền khách đóng', 'Record client payments'], sub: ['Thu nhập', 'Income'], intro: ['Theo dõi ai đã đóng, ai còn thiếu.', 'Track who has paid and who still owes.'], prep: at('tab6'),
    run: async (a) => {
        await a.go('tab6', '[onclick*="pkg"]', 'Mở Tổng kết theo gói.', 'Open Summary by package.', 'Mở mục Thu nhập ở menu bên trái.', 'Open Income in the left menu.');
        a.cap('Nhập giá mỗi buổi ở Tổng kết theo gói. Mọi số tiền tính từ đây.', 'Set each client’s price in Summary by package. All totals use it.'); await a.tag('gv_price', () => [...document.querySelectorAll('#revTbody input:not([type=checkbox])')].filter((x) => x.getBoundingClientRect().width)[0]); await a.scroll('#gv_price', .5);
        await a.p.evaluate(() => { const i = gvSee('#gv_price'); let q = i.parentElement; while (q && !(q.scrollWidth > q.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(q).overflowX))) q = q.parentElement; window.__h = q; window.__hx = q ? Math.max(0, Math.min(q.scrollWidth - q.clientWidth, i.getBoundingClientRect().left - q.getBoundingClientRect().left - 90)) : 0; }); if (await a.p.evaluate(() => __hx > 0)) await a.anim(15, ({ k }) => { __h.scrollLeft = __hx * k; }); await a.look('#gv_price', 1400);
        a.cap('Khách đóng hết thì bấm Đã đóng đủ.', 'Paid in full? Tap Paid in full.'); await a.sub('revView', '#tab6 .cl-tile[onclick*="pay"]'); await a.tap(`#payList button[onclick="payQuick('c_lan')"]`, { settle: 900, after: 900 });
        a.cap('Đóng một phần thì bấm Ghi số tiền rồi nhập số.', 'Partial payment? Tap Log an amount and enter it.'); await a.tap(`#payList button[onclick^="openPayModal('c1'"][onclick*="add"]`, { settle: 900, after: 1900 }); await a.close();
        a.cap('Thu nhập tháng cho thấy tổng đã thu.', 'Monthly income shows the total.'); await a.sub('revView', '#tab6 .cl-tile[onclick*="month"]'); await a.look('#revMonthTiles', 1700, .45);
    } },
thuvien: { title: ['Tìm nhanh mọi phần', 'Find any part fast'], sub: ['Thư viện', 'Library'], intro: ['Tất cả phần của app nằm chung một danh sách.', 'Every part of the app in one list.'], prep: at('tab8'), only: 'doc',   /* chế độ Đầy đủ không có mục Thư viện */
    run: async (a) => {
        await a.go('tab8', '', '', '', 'Không nhớ phần nào ở đâu thì vào Thư viện.', 'Not sure where something is? Open Library.');
        a.cap('Mỗi dòng là một phần của app.', 'Each row is one part of the app.'); await a.look('#tab8 button[onclick="libOpen(6,3)"]', 1200);
        a.cap('Bấm vào dòng nào là mở thẳng phần đó.', 'Tap a row to open that part directly.'); await a.tap('#tab8 button[onclick="libOpen(6,3)"]', { settle: 900, after: 1500 });
        if (!a.wide) { a.cap('Bấm nút quay lại là về đúng danh sách này.', 'Tap back to return to this list.'); await a.tap('#tab6 .cl-back button', { settle: 800, after: 1000 }); }
    } }
};
