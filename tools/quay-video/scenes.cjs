/* Kịch bản từng video: title, sub, intro = [Việt, English]; cap(Việt, English) = phụ đề */
module.exports={
meal:{title:['Lên thực đơn cho khách','Build a meal plan'],sub:['Meal Plan','Meal Plan'],intro:['Thêm món, app tự tính và chia gram.','Add foods and let the app work out the grams.'],
 prep:async({p})=>{await p.evaluate(()=>{pickClient('c_lan');switchTab('tab2')});await p.waitForTimeout(400)},
 run:async(a)=>{
  a.cap('Mở Thực đơn khách.','Open Client menu.');await a.tap('#tab2 .cl-tile[onclick*="menu"]',{z:1.15});
  a.cap('Chọn khách cần lên thực đơn.','Choose the client.');await a.move('#mealClientSel',1.2);a.hold(300);
  a.cap('Gõ tên món để tìm nhanh.','Type a food name to find it fast.');await a.type('#mealSearch_main',a.lang==='en'?'salmon':'cá hồi');
  a.cap('Chọn món rồi bấm Thêm.','Pick the food, then tap Add.');await a.move('#mealSel_main',1.25);a.hold(200);await a.p.evaluate(()=>{const g=document.querySelector('#mealGram_main');[...document.querySelectorAll('#tab2 button')].find(x=>/Thêm|Add/.test(x.textContent)&&x.closest('form,div').parentElement.contains(g)&&x.getBoundingClientRect().width).id='gv_add'});await a.tap('#gv_add',{z:1.2,settle:700});
  a.cap('Bấm Tự động, app chia gram cho đủ kcal mục tiêu.','Tap Auto and the app sets grams to hit the kcal target.');await a.tap(`#tab2 button[onclick="setMealAuto('main', true)"]`,{z:1.2,settle:800,after:900});
  a.cap('Bấm vào bảng macro để so với mục tiêu.','Tap the macro bar to compare with the target.');await a.tap('#tab2 button[onclick="toggleMacro()"]',{z:1.15,settle:700,after:1300});
  a.cap('Phần Chia bữa: bấm App tự chia để chia món vào các bữa.','In Meal split, tap App splits it to spread foods across meals.');await a.tap(`#tab2 button[onclick^="spSetManual("][onclick*="false"]`,{z:1.15,settle:800,after:1200});
  a.cap('Xong thì bấm Gửi cho khách để lấy link.','When done, tap Send to client to get the link.');await a.scroll('#btnShareClient',.4);await a.move('#btnShareClient',1.2);a.hold(700);
 }},
mon:{title:['Thêm món ăn riêng','Add your own food'],sub:['Meal Plan','Meal Plan'],intro:['Lưu món khách hay ăn để dùng lại.','Save foods your clients eat often.'],
 prep:async({p})=>{await p.evaluate(()=>{pickClient('c_lan');switchTab('tab2')});await p.waitForTimeout(400)},
 run:async(a)=>{
  a.cap('Mở Thư viện món ăn.','Open Food library.');await a.tap('#tab2 .cl-tile[onclick*="food"]',{z:1.15});
  if(!await a.p.evaluate(()=>!!document.querySelector('#foodLibCard.fl-open'))){a.cap('Bấm để mở danh sách món.','Tap to open the list.');await a.tap('#foodLibToggle',{z:1.15,settle:700})}
  a.cap('Nhập tên món và số gram gốc.','Enter the food name and base grams.');await a.type('#fName',a.lang==='en'?'Greek yogurt':'Sữa chua Hy Lạp');
  a.cap('Nhập đạm, bột, mỡ và calo theo nhãn trên bao bì.','Enter protein, carbs, fat and calories from the label.');await a.fields();
  a.cap('Bấm Lưu là món nằm trong thư viện.','Tap Save and it joins the library.');await a.tap('#foodLibCard form button[type=submit]',{z:1.2,settle:800,after:1000});
  a.cap('Tìm món ở đây. Bấm ngôi sao để đưa vào Hay dùng.','Search here. Tap the star to add it to Favourites.');await a.type('#foodLibSearch',a.lang==='en'?'yogurt':'sữa chua');await a.p.waitForTimeout(500);await a.shot(120);await a.scroll('#foodLibSearch',.2);a.hold(1300);
 }},
bai:{title:['Tìm bài tập theo cơ','Find exercises by muscle'],sub:['Plan tập','Workout plan'],intro:['Hơn 150 bài có sẵn, tìm theo tên hoặc bấm vào cơ.','Over 150 exercises. Search by name or tap a muscle.'],
 prep:async({p})=>{await p.evaluate(()=>{pickClient('c_lan');switchTab('tab3')});await p.waitForTimeout(400)},
 run:async(a)=>{
  a.cap('Mở Thư viện bài tập.','Open Exercise library.');await a.tap('#tab3 .cl-tile[onclick*="lib"]',{z:1.15});
  a.cap('Gõ tên bài hoặc nhóm cơ.','Type an exercise or muscle.');await a.type('#wpLibSearch',a.lang==='en'?'row':'row');
  a.cap('Mỗi dòng có set, reps, thời gian nghỉ. Bấm vid để xem video bài tập.','Each row shows sets, reps and rest. Tap vid for the exercise video.');await a.move('#wpLibBody tbody tr td:last-child',1.2);a.hold(800);
  a.cap('Bấm Mô hình 3D để chọn bài theo cơ.','Tap 3D body to pick by muscle.');await a.tap('#bdBtn',{z:1.15,settle:3000,after:900});a.wide();
  a.cap('Bấm vào nhóm cơ, các bài cho cơ đó hiện ra.','Tap a muscle to see its exercises.');await a.tap(`button[onclick="bdPick('chest')"]`,{z:1.1,settle:1800,after:1400});a.wide();a.hold(900);
 }},
phuchoi:{title:['Plan sau chấn thương','Post-injury plan'],sub:['Phục hồi vận động','Movement recovery'],intro:['App xếp kế hoạch phục hồi theo mức đau.','The app plans recovery around pain level.'],
 prep:async({p})=>{await p.evaluate(()=>{pickClient('c_lan');switchTab('tab3')});await p.waitForTimeout(400)},
 run:async(a)=>{
  a.cap('Mở Phục hồi vận động.','Open Movement recovery.');await a.tap('#tab3 .cl-tile[onclick*="rehab"]',{z:1.15,settle:1200});
  a.cap('Chọn khách, rồi bấm Thêm chấn thương.','Choose the client, then tap Add an injury.');await a.tap('#rhCard .rh-head [data-a="pick"]',{z:1.2,settle:800});
  a.cap('Chọn chấn thương của khách.','Pick the client’s injury.');await a.tap('#rhCard [data-a="inj"][data-x="vai_chopxoay"]',{z:1.15,settle:800});
  a.cap('Đọc kỹ dấu hiệu nguy hiểm. Có dấu hiệu thì cho khách đi khám trước.','Read the warning signs. If any apply, send the client to a doctor first.');await a.tap('#rhCard [data-a="red"][data-x="0"]',{z:1.15,settle:600});
  a.cap('Trả lời bên đau, mức đau và sức hiện tại.','Answer which side, pain level and current strength.');for(const x of ['[data-a="side"][data-x="R"]','[data-a="ask"][data-x="rest:1"]','[data-a="ask"][data-x="move:0"]','[data-a="ask"][data-x="load:1"]'])await a.tap('#rhCard '+x,{z:1.1,settle:350,after:250});
  a.cap('Bấm Tạo kế hoạch, app chọn bài hợp với giai đoạn này.','Tap Create plan and the app picks exercises for this stage.');await a.tap('#rhCard [data-a="make"]',{z:1.15,settle:1200,after:1000});a.wide(400);
  a.cap('Kéo xuống để xem từng bài và mức đau cho phép.','Scroll to see each exercise and the allowed pain level.');await a.p.evaluate(()=>{window.__y=scrollY});await a.anim(70,({k})=>scrollTo(0,__y+650*(k<.5?2*k*k:1-2*(1-k)*(1-k))));a.hold(1000);
 }},
gian:{title:['Giãn cơ và phục hồi','Stretching and recovery'],sub:['Giãn cơ','Stretching'],intro:['Chọn bài giãn hợp với buổi tập của khách.','Choose stretches that fit the session.'],
 prep:async({p})=>{await p.evaluate(()=>{pickClient('c_lan');switchTab('tab3')});await p.waitForTimeout(400)},
 run:async(a)=>{
  a.cap('Mở Giãn cơ.','Open Stretching.');await a.tap('#tab3 .cl-tile[onclick*="stretch"]',{z:1.15,settle:1200});
  a.cap('Chọn Trước tập, Sau tập hoặc Phục hồi.','Choose Before, After or Recovery.');await a.tap('#tab3 [data-a="gst"][data-x="s"]',{z:1.2,settle:700});
  a.cap('Bấm nhóm cơ cần giãn.','Tap the muscle to stretch.');await a.tap('#tab3 [data-a="gmus"][data-x="back"]',{z:1.2,settle:700});
  a.cap('Xem cách làm từng bài ở bên dưới.','See how to do each stretch below.');await a.scroll('#tab3 [data-a="gput"]',.6);a.hold(700);
  a.cap('Bấm Thêm để đưa bài vào buổi tập.','Tap Add to put it in the session.');await a.tap('#tab3 [data-a="gput"]',{z:1.2,settle:800,after:1200});
 }},
lich:{title:['Xếp lịch và điểm danh','Schedule and attendance'],sub:['Lịch tập','Schedule'],intro:['Đặt lịch một lần, app tự tính ngày kết thúc.','Set it once and the app works out the end date.'],
 prep:async({p})=>{await p.evaluate(()=>{pickClient('c_lan');switchTab('tab5');schedView('cfg');const l=[...document.querySelectorAll(`#tab5 .sd-wk[open] button[onclick*="'done'"]`)];l[l.length-1].click();schedView('')});await p.waitForTimeout(3000)},
 run:async(a)=>{
  a.cap('Mở Cấu hình lịch.','Open Schedule settings.');await a.tap('#tab5 .cl-tile[onclick*="cfg"]',{z:1.15,settle:900});
  a.cap('Bấm Chỉnh sửa để đặt lịch.','Tap Edit to set the schedule.');await a.tap('#sdDuo button[onclick^="toggleSchedCfg"]',{z:1.2,settle:900});await a.p.evaluate(()=>0);
  a.cap('Nhập tổng số buổi của gói và ngày bắt đầu.','Enter the package’s total sessions and start date.');await a.move('#schedTotal',1.2);a.hold(400);await a.move('#schedStart',1.2);
  a.cap('Tích những thứ khách tập, chọn giờ và thời lượng.','Tick the training days, then set time and length.');await a.move('#schedDaysBox select',1.15);a.hold(800);
  a.cap('Khách tập xong thì bấm dấu tích.','When a session is done, tap the check.');await a.p.evaluate(()=>{const l=[...document.querySelectorAll(`#tab5 .sd-wk[open] button[onclick*="'done'"]`)];l[l.length-1].id='gv_done'});await a.tap('#gv_done',{z:1.2,settle:800,after:800});
  a.cap('Khách vắng thì bấm dấu X. App tự lùi buổi và dời ngày kết thúc.','If absent, tap the X. The app moves the session and the end date.');await a.p.evaluate(()=>{const l=[...document.querySelectorAll(`#tab5 .sd-wk[open] button[onclick*="'absent'"]`)].filter(x=>x.getBoundingClientRect().width);l[l.length-2].id='gv_abs'});await a.tap('#gv_abs',{z:1.2,settle:900,after:1200});a.wide();a.hold(500);
  a.cap('Mở Lịch làm việc để xem cả tuần của mọi khách.','Open Work schedule to see everyone’s week.');await a.p.evaluate(()=>{schedView('');scrollTo(0,0)});await a.p.waitForTimeout(500);await a.shot(200);a.hold(500);await a.tap('#tab5 .cl-tile[onclick*="week"]',{z:1.15,settle:900,after:500});await a.scroll('#schedOvGrid',.5);a.hold(900);
 }},
checkin:{title:['Nhận check-in của khách','Client check-ins'],sub:['Check-in','Check-in'],intro:['Khách tự ghi trên link riêng, bạn xem ở đây.','Clients log on their own link. You see it here.'],
 prep:async({p})=>{await p.evaluate(()=>{pickClient('c_lan');switchTab('tab7')});await p.waitForTimeout(500)},
 run:async(a)=>{
  a.cap('Mở Nhật ký check-in.','Open Check-in log.');await a.tap('#tab7 .cl-tile[onclick*="cklog"]',{z:1.15,settle:800});
  a.cap('Bấm Link khách để lấy link gửi cho khách.','Tap Client link to get the link to send.');await a.tap('#ckHeadCard button[onclick="ckOpenShare()"]',{z:1.2,settle:900,after:1500});a.wide(400);await a.closeModal();
  a.cap('Xem cân nặng, thay đổi và mức ăn đủ kcal.','See weight, change and how well they hit their kcal.');await a.scroll('#ckTiles',.45);a.hold(900);
  a.cap('Bấm nút này để đưa cân mới vào hồ sơ khách.','Tap this to save the new weight to the profile.');await a.tap('#ckApplyW',{z:1.2,settle:800,after:900});
  a.cap('Bấm vào từng tuần để xem khách đã ghi gì.','Tap a week to see what the client logged.');await a.p.evaluate(()=>{document.querySelectorAll('#ckList button[onclick^="ckWkToggle"]')[1].id='gv_wk'});await a.tap('#gv_wk',{z:1.15,settle:800,after:900});
  a.cap('Biểu đồ tăng tiến cho thấy thay đổi qua từng tuần.','Progress chart shows change week by week.');await a.p.evaluate(()=>{ckView('');scrollTo(0,0)});await a.p.waitForTimeout(500);await a.shot(200);a.hold(500);await a.tap('#tab7 .cl-tile[onclick*="ckchart"]',{z:1.15,settle:900,after:500});await a.scroll('#ckChartBox svg[viewBox]',.5);a.hold(900);
 }},
thu:{title:['Ghi tiền khách đóng','Record client payments'],sub:['Thu nhập','Income'],intro:['Theo dõi ai đã đóng, ai còn thiếu.','Track who has paid and who still owes.'],
 prep:async({p})=>{await p.evaluate(()=>{pickClient('c_lan');switchTab('tab6')});await p.waitForTimeout(500)},
 run:async(a)=>{
  a.cap('Nhập giá mỗi buổi ở Tổng kết theo gói. Mọi số tiền tính từ đây.','Set each client’s price in Summary by package. All totals use it.');await a.tap('#tab6 .cl-tile[onclick*="pkg"]',{z:1.15,settle:800});await a.price();a.hold(700);
  a.cap('Quay lại, mở Khách đóng tiền.','Go back and open Client payments.');await a.p.evaluate(()=>{revView('');scrollTo(0,0)});await a.p.waitForTimeout(500);await a.shot(200);a.hold(400);await a.tap('#tab6 .cl-tile[onclick*="pay"]',{z:1.15,settle:800});
  a.cap('Khách đóng hết thì bấm Đã đóng đủ.','Paid in full? Tap Paid in full.');await a.tap(`#payList button[onclick="payQuick('c_lan')"]`,{z:1.2,settle:900,after:900});
  a.cap('Đóng một phần thì bấm Ghi số tiền rồi nhập số.','Partial payment? Tap Log an amount and enter it.');await a.tap(`#payList button[onclick^="openPayModal('c1'"][onclick*="add"]`,{z:1.2,settle:900,after:1500});a.wide(400);a.hold(700);await a.closeModal();
  a.cap('Mở Thu nhập tháng để xem tổng đã thu.','Open Monthly income to see the total.');await a.p.evaluate(()=>{revView('');scrollTo(0,0)});await a.p.waitForTimeout(500);await a.shot(200);a.hold(400);await a.tap('#tab6 .cl-tile[onclick*="month"]',{z:1.15,settle:900,after:500});await a.scroll('#revMonthTiles',.45);a.hold(1000);
 }},
thuvien:{title:['Tìm nhanh mọi phần','Find any part fast'],sub:['Thư viện','Library'],intro:['Tất cả phần của app nằm chung một danh sách.','Every part of the app in one list.'],
 prep:async({p})=>{await p.evaluate(()=>{pickClient('c_lan');switchTab('tab8')});await p.waitForTimeout(500)},
 run:async(a)=>{
  a.cap('Không nhớ phần nào ở đâu thì vào Thư viện.','Not sure where something is? Open Library.');await a.scroll('#tab8 button[onclick="libOpen(6,3)"]',.5);a.hold(600);
  a.cap('Bấm vào dòng nào là mở thẳng phần đó.','Tap a row to open that part directly.');await a.tap('#tab8 button[onclick="libOpen(6,3)"]',{z:1.15,settle:900,after:1200});a.wide();
  a.cap('Bấm nút quay lại là về đúng danh sách này.','Tap back to return to this list.');await a.tap('#tab6 .cl-back button',{z:1.2,settle:800,after:1000});
 }},
khach:{title:['Thêm khách mới','Add a new client'],sub:['Thông tin khách','Clients'],intro:['Thêm khách và để app tính sẵn TDEE.','Add a client and let the app work out TDEE.'],
 prep:async({p})=>{await p.evaluate(()=>{switchTab('tab1');clientView('');document.querySelector('#tab1 .cl-tile').scrollIntoView({block:'center'})})},
 run:async(a)=>{
  a.cap('Ở mục Khách, bấm ô Hồ sơ khách.','In Clients, tap Client profile.');await a.tap('#tab1 .cl-tile[data-kind=form]',{z:1.15});
  a.cap('Gõ tên khách.','Type the client’s name.');await a.type('#cName',a.lang==='en'?'Alex Carter':'Trần Hoàng Nam');
  a.cap('Điền tuổi, cân nặng và bodyfat.','Enter age, weight and body fat.');await a.type('#cAge','28');await a.type('#cWeight','74');await a.type('#cBf','20');
  a.cap('Chọn giới tính và mục tiêu tập.','Choose gender and training goal.');await a.pick('#cGender','M');await a.pick('#cGoal','Tăng cơ nạc (Lean Bulk)');
  a.cap('Điền số bước chân mỗi ngày. Càng đúng thì TDEE càng sát.','Enter daily steps. The more accurate, the closer the TDEE.');await a.type('#cSteps','8000');
  a.cap('Bấm Tính TDEE, app tính và gợi ý kcal.','Tap Calculate TDEE to get the number and a kcal suggestion.');await a.tap('#clientForm button[onclick="estimateTdee()"]',{z:1.25,after:1500});
  a.cap('Bấm Lưu. Khách sẽ hiện ở mọi mục khác.','Tap Save. The client now appears in every section.');await a.tap('#clientForm button[type=submit]',{z:1.15,settle:900,after:1200});
 }},
plan:{title:['Tự động xếp plan tập','Build a plan automatically'],sub:['Plan tập','Workout plan'],intro:['App xếp sẵn plan theo nhu cầu của khách.','The app builds a plan around your client’s needs.'],
 prep:async({p})=>{await p.evaluate(()=>{pickClient('c_lan');switchTab('tab3')});await p.waitForTimeout(500)},
 run:async(a)=>{
  a.cap('Mở Plan tập khách.','Open Client workout plan.');await a.tap('#tab3 .cl-tile:nth-of-type(2)',{z:1.15});
  a.cap('Kiểm tra đúng khách, rồi bấm Tự động xếp.','Check the client, then tap Auto build.');await a.move('#wpClientSelect',1.15);await a.tap('#wpHeadCard button[onclick="wpaOpen()"]',{z:1.2,settle:700});
  a.cap('Chọn mục tiêu của khách.','Pick the client’s goal.');await a.tap(`#wpaBody button[onclick="wpaSet('goal','hyp')"]`,{z:1.25});
  a.cap('Chọn số buổi mỗi tuần.','Pick sessions per week.');await a.tap(`#wpaBody button[onclick="wpaSet('n',4)"]`,{z:1.25});
  a.cap('Khách có chấn thương thì tích vào chỗ cần tránh.','If there is an injury, tick the area to avoid.');await a.tap(`#wpaBody button[onclick^="wpaToggle('inj'"]`,{z:1.25});
  a.cap('Bấm Xếp bài để xem thử. Plan cũ chưa bị đổi.','Tap Build plan to preview. The current plan is untouched.');await a.tap('#wpaFoot button[onclick="wpaPreview()"]',{z:1.1,settle:1500,after:900});a.wide();
  a.cap('Mỗi plan có điểm trên 100. Bấm từng số để so sánh.','Each plan is scored out of 100. Tap a score to compare.');await a.tap('#wpaModal .wpa-tabs button:nth-child(2)',{z:1.2,settle:700,after:900});
  a.cap('Kéo xuống để xem bài tập từng ngày.','Scroll down to see each day’s exercises.');a.wide(300);await a.p.evaluate(()=>{window.__b=document.querySelector('#wpaBody');__b.scrollTop=0});await a.anim(70,({k})=>{const e=k<.5?2*k*k:1-2*(1-k)*(1-k);__b.scrollTop=Math.min(760,__b.scrollHeight-__b.clientHeight)*e});a.hold(900);
  a.cap('Ưng plan nào thì bấm Dùng plan này.','Happy with it? Tap Use this plan.');await a.tap('#wpaFoot button[onclick="wpaApply()"]',{z:1.1,settle:1200,after:1200});a.wide();
 }},
ta:{title:['Ghi mức tạ của khách','Log your client’s weights'],sub:['Tăng tạ','Progress'],intro:['Điền số KG từng set, app tự so với tuần trước.','Enter KG per set and the app compares with last week.'],
 prep:async({p})=>{await p.evaluate(()=>{pickClient('c_lan');switchTab('tab4');const o=appState.progWeeks.c_lan,vw=o.viewingWeek;Object.keys(appState.clientWeights).forEach(k=>{if(!k.startsWith('c_lan_'))return;const m=appState.clientWeights[k],v=+m[1];if(v&&vw>1){m[vw-1]=String(v);if(vw>2)m[vw-2]=String(Math.max(1,v-2.5));if(vw>3)m[vw-3]=String(Math.max(1,v-4));delete m[vw]}});renderProgression()}).catch(e=>console.log(e.message));await p.waitForTimeout(500)},
 run:async(a)=>{
  a.cap('Mở Bảng ghi tạ.','Open Weight log.');await a.tap('#tab4 .cl-tile:nth-of-type(2)',{z:1.15});
  a.cap('Chọn khách đang tập.','Choose the client who is training.');await a.move('#progOwnerSel',1.25);a.hold(300);
  a.cap('Chọn buổi tập hôm nay.','Choose today’s session.');await a.tap('#progDayTabs button:nth-of-type(3)',{z:1.2,settle:700});
  const id=await a.p.evaluate(()=>[...document.querySelectorAll('#progDaysContainer input[id^=pkg_]')].filter(x=>x.getBoundingClientRect().width).slice(0,2).map(x=>'#'+x.id));
  const prev=await a.p.evaluate(()=>progKg(document.querySelector('#progDaysContainer .pk-smart').getAttribute('onclick').match(/,([\d.]+)\)$/)?.[1]||'30'));
  a.cap('Điền số KG của set 1. Số được lưu ngay.','Enter the KG for set 1. It saves right away.');await a.p.evaluate(s=>{let q=document.querySelector(s).parentElement;while(q.scrollWidth<=q.clientWidth+2||!/(auto|scroll)/.test(getComputedStyle(q).overflowX))q=q.parentElement;window.__h=q},id[0]);await a.scroll(id[0],.5);await a.anim(18,({k})=>{__h.scrollLeft=(__h.scrollWidth-__h.clientWidth)*(k<.5?2*k*k:1-2*(1-k)*(1-k))});await a.type(id[0],prev+2.5,{z:1.5});a.hold(500);
  a.cap('Không muốn gõ thì bấm nút này để mở bánh xe chọn số.','Prefer not to type? Tap this to open the number wheel.');await a.p.evaluate(()=>document.querySelectorAll('#progDaysContainer .pk-smart')[1].id='gv_smart');await a.tap('#gv_smart',{z:1.3,settle:600});
  a.cap('Vuốt tới số cần chọn, rồi bấm vào số đó để chốt.','Swipe to the number, then tap it to confirm.');await a.move('.pk-l1',1.3);await a.p.evaluate(()=>{window.__w=document.querySelector('.pk-l1');__w0=__w.scrollTop;__w.style.scrollSnapType='none'});await a.anim(24,({k})=>{__w.scrollTop=__w0+80*(k<.5?2*k*k:1-2*(1-k)*(1-k))});a.hold(300);await a.tap('.pk-l1 .whl-it.on',{z:1.3,settle:700,after:900});a.wide();
  a.cap('Mở Biểu đồ tăng tạ để xem bài nào đang lên.','Open Strength chart to see which lifts are going up.');await a.p.evaluate(()=>{progView('');scrollTo(0,0)});await a.p.waitForTimeout(400);await a.shot(200);a.hold(500);await a.tap('#tab4 .cl-tile:nth-of-type(1)',{z:1.15,settle:900});await a.p.evaluate(()=>{const n=[...document.querySelectorAll('#progChartBox .pc-mg')].find(x=>/Lưng|Back/i.test(x.textContent));n.id='gv_mg'});await a.tap('#gv_mg',{z:1.2,settle:700});await a.scroll('#progChartBox svg[viewBox]:not(.x)',.5);a.hold(1500);
 }}
};
