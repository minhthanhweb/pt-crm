/* =========================================================================
   CHẤN THƯƠNG DO TẬP LUYỆN + GIÃN CƠ: toàn bộ nội dung (giao diện nằm ở gym.js)
   - Chữ viết 'Tiếng Việt|English', KHÔNG cần thêm vào lang-en.js.
     Riêng TÊN BÀI: khi thêm vào plan, tên lưu tiếng Anh, tên Việt nằm ở ô Ghi chú. Thêm / đổi tên bài xong
     chạy tools/build-gym-notes.sh để bản English (cả trang khách) dịch được ô Ghi chú đó.
   - ST  = bài giãn, khởi động, lăn: mã: [loại, 'liều', mỗi bên?, 'Tên|Name', 'Cách làm|How', 'mã video YouTube']
           loại: d = động (trước tập), s = giữ yên (sau tập), r = lăn bọt. Liều 'sets x reps', có chữ s ở cuối là giây.
           Tên bắt đầu bằng @ = mượn tên, cách làm, video của bài đó trong rehab-data.js.
   - MUS = nhóm cơ của mục Giãn cơ: { id, n: tên, mk: mã cơ trong plan (WPA_MUS), d / s / r: mã bài, sore, light, warn }
   - PAIN = chỗ đau hay gặp khi tập: { id, r: vùng, n: tên, at: đau lúc nào, link: mã chấn thương trong rehab-list.js
           (lấy dấu hiệu đi khám + nguồn từ đó, và để tạo kế hoạch 4 giai đoạn), fix: [['Bài hay làm đau|...', 'Đổi thành|...']],
           weak: cơ cần khỏe hơn, pre: 'mã:liều' làm đầu buổi, end: 'mã:liều' làm cuối buổi, src: nguồn thêm }
   ========================================================================= */
(function () {
    'use strict';
    var ST = {
        /* ----- Trước tập: động ----- */
        armcir: ['d', '1x10', 0, 'Vòng tay|Arm circles', 'Dang tay ngang vai, xoay vòng nhỏ rồi to dần, đổi chiều ở nửa số lần.|Arms out at shoulder height. Circle small, then bigger, and switch direction halfway.', 'UVMEnIaY8aU'],
        pullapart: ['d', '1x15', 0, 'Kéo dây ngang ngực mở vai|Band pull-apart', 'Cầm dây trước ngực, kéo hai tay sang ngang tới khi dây chạm ngực, ép nhẹ bả vai.|Hold a band in front of you and pull it apart to your chest, gently squeezing the shoulder blades.', 'bYsgk9SrJ48'],
        wallsl: ['d', '1x10', 0, '@vaituong'],
        inch: ['d', '1x6', 0, 'Sâu đo|Inchworm', 'Cúi người, bò tay ra tới tư thế chống đẩy rồi bò tay về. Gối hơi chùng nếu đùi sau căng.|Fold forward, walk your hands out to a push-up position, then walk them back. Bend the knees a little if the hamstrings are tight.', 'SCJ9qcNPEOQ'],
        catcow: ['d', '1x10', 0, '@meobo'],
        openbook: ['d', '1x8', 1, '@xoaynguc'],
        elbow: ['d', '1x10', 0, '@khuyugap'],
        wristmv: ['d', '1x10', 0, '@cotay'],
        neckmv: ['d', '1x8', 1, '@coxoay'],
        legfb: ['d', '1x12', 1, 'Đá lăng chân trước sau|Leg swings, front to back', 'Vịn tường, đá chân ra trước và ra sau, biên độ tăng dần, lưng giữ yên.|Hold a wall and swing the leg forward and back, building the range while your back stays still.', 'difYoBtZi2s'],
        legside: ['d', '1x12', 1, 'Đá lăng chân sang ngang|Side leg swings', 'Hai tay vịn tường, đá chân qua lại trước người, không vặn lưng.|Hands on a wall, swing the leg side to side in front of you without twisting your back.', 'hgvZKZruwKQ'],
        wgs: ['d', '1x5', 1, 'Chùng chân xoay ngực|World’s greatest stretch', 'Bước chùng chân dài, chống tay cạnh bàn chân, xoay ngực và giơ tay lên trần.|Step into a long lunge, hand down beside your foot, then rotate your chest and reach for the ceiling.', '-CiWQ2IvY34'],
        addrock: ['d', '1x10', 1, 'Quỳ duỗi một chân, đẩy hông ra sau|Adductor rock back', 'Quỳ bốn điểm, một chân duỗi sang ngang, đẩy mông về gót rồi trở lại.|On all fours with one leg straight out to the side, sit your hips back, then return.', '2n2NRG5VqMA'],
        ankle: ['d', '1x10', 1, '@gantuong'],
        hiprot: ['d', '1x10', 0, '@hongxoay'],
        gbridge: ['d', '1x12', 0, '@cau'],
        /* ----- Sau tập: giữ yên ----- */
        doorpec: ['s', '2x30s', 1, 'Giãn ngực ở khung cửa|Doorway pec stretch', 'Đặt cẳng tay lên khung cửa ngang vai, bước chân lên tới khi ngực căng nhẹ. Không ưỡn lưng.|Forearm on a door frame at shoulder height, step through until the chest pulls lightly. Do not arch your back.', 'M850sCj9LHQ'],
        clasp: ['s', '2x30s', 0, 'Đan tay sau lưng mở ngực|Clasped-hands chest stretch', 'Đan tay sau lưng, duỗi khuỷu, nâng nhẹ tay lên và mở ngực. Vai đau phía trước thì bỏ qua bài này.|Clasp your hands behind you, straighten the elbows and lift slightly. Skip it if the front of the shoulder hurts.', 'EswbusODZ7o'],
        benchlat: ['s', '2x30s', 0, 'Giãn xô với ghế|Bench lat stretch', 'Quỳ trước ghế, đặt khuỷu lên ghế, hạ ngực xuống tới khi nách và xô căng.|Kneel in front of a bench, elbows on it, and sink your chest until the lats pull.', '6Fc0u9xPkL8'],
        childside: ['s', '2x30s', 1, 'Tư thế em bé với sang bên|Child’s pose with side reach', 'Quỳ ngồi lên gót, vươn tay dài rồi bò tay sang một bên.|Sit back on your heels, reach long, then walk both hands to one side.', 'xaRrU9sfDbs'],
        crossarm: ['s', '2x30s', 1, '@vaigap'],
        wallbi: ['s', '2x30s', 1, 'Giãn tay trước ở tường|Wall biceps stretch', 'Áp lòng bàn tay vào tường phía sau, tay duỗi, xoay người từ từ ra xa tay.|Palm on the wall behind you, arm straight, slowly turn your body away from it.', 'BzPzDuIn1PA'],
        ohtri: ['s', '2x30s', 1, 'Giãn tay sau qua đầu|Overhead triceps stretch', 'Đưa một tay lên, gập khuỷu ra sau gáy, tay kia đỡ khuỷu kéo nhẹ.|Raise one arm, bend the elbow behind your head, and ease it back with the other hand.', 'MWzR-WE_nhU'],
        wrflex: ['s', '2x30s', 1, 'Giãn mặt trong cẳng tay|Wrist flexor stretch', 'Tay duỗi, lòng bàn tay hướng ra trước, tay kia kéo nhẹ các ngón về phía mình.|Arm straight, palm facing away, gently pull the fingers back toward you.', 'terw732ixVo'],
        wrext: ['s', '2x30s', 1, 'Giãn mặt ngoài cẳng tay|Wrist extensor stretch', 'Tay duỗi, mu bàn tay hướng ra trước, tay kia kéo nhẹ bàn tay về phía mình.|Arm straight, back of the hand facing away, gently draw the hand toward you.', '80Y3HHMgo6w'],
        uptrap: ['s', '2x30s', 1, 'Giãn cầu vai trên|Upper trap stretch', 'Nghiêng tai về vai, tay kia thả lỏng hoặc giữ mép ghế. Không giật đầu.|Tip your ear toward your shoulder with the other hand relaxed or holding the seat. Never yank the head.', 'z4jptepVuq4'],
        levator: ['s', '2x30s', 1, 'Giãn sau cổ|Levator scapulae stretch', 'Xoay mặt chếch một bên rồi cúi nhìn xuống nách, tay đỡ đầu rất nhẹ.|Turn your head halfway, look down toward your armpit and rest a hand on your head very lightly.', 'GSoXPJRnR6E'],
        pressup: ['s', '2x20s', 0, '@uonsap'],
        sidebend: ['s', '2x30s', 1, 'Nghiêng người giãn sườn|Standing side bend', 'Đứng thẳng, giơ một tay qua đầu, nghiêng người sang bên kia, không gập ra trước.|Stand tall, reach one arm overhead and lean to the other side without folding forward.', 'cHYl831f36M'],
        kneehug: ['s', '2x30s', 0, '@omgoi'],
        deepglute: ['s', '2x30s', 1, '@gianmong'],
        nn: ['s', '2x30s', 1, 'Ngồi xoay hông vuông góc|Seated 90/90 hip stretch', 'Ngồi, hai gối gập vuông góc, một chân trước một chân bên, giữ lưng dài và đổ người tới.|Sit with both knees at right angles, one leg in front and one to the side. Keep a long back and lean forward.', 't4Zz6-aG8Iw'],
        hipflex: ['s', '2x30s', 1, '@ganhong'],
        couch: ['s', '2x30s', 1, 'Quỳ gác chân sau lên ghế|Couch stretch', 'Quỳ một gối sát tường hoặc ghế, gác mu bàn chân lên, siết mông và dựng người dần.|Kneel close to a wall or couch with the back foot up on it, squeeze the glute and slowly bring your torso upright.', 'QiKl5UoiG5c'],
        quadst: ['s', '2x30s', 1, '@ganduitruoc'],
        strap: ['s', '2x30s', 1, 'Nằm kéo chân bằng dây|Lying hamstring stretch with strap', 'Nằm ngửa, vòng dây qua bàn chân, nâng chân gần thẳng tới khi sau đùi căng nhẹ.|Lie on your back, loop a strap round the foot and raise a nearly straight leg until the hamstring pulls lightly.', 'Il1L75v6gq0'],
        standham: ['s', '2x30s', 1, 'Đứng gác chân giãn đùi sau|Standing hamstring stretch', 'Gác gót lên bậc thấp, lưng thẳng, gập hông tới khi sau đùi căng nhẹ.|Heel on a low step, flat back, hinge at the hips until the hamstring pulls lightly.', 'qQ26F282VRo'],
        butterfly: ['s', '2x30s', 0, 'Ngồi con bướm|Butterfly stretch', 'Ngồi chụm hai lòng bàn chân, thả gối sang hai bên, lưng dài. Không nhún gối.|Sit with the soles together, let the knees drop out and sit tall. Do not bounce.', '1ZbyKG0LoSc'],
        calfst: ['s', '2x30s', 1, '@ganbap'],
        soleus: ['s', '2x30s', 1, 'Giãn bắp chân gập gối|Bent-knee calf stretch', 'Đứng như giãn bắp chân nhưng gập gối sau, gót vẫn chạm đất.|Stand as for a calf stretch but bend the back knee and keep the heel down.', 'vzg233ClYdU'],
        /* ----- Lăn bọt ----- */
        rback: ['r', '1x60s', 0, 'Lăn lưng trên|Foam roll upper back', 'Đặt ống lăn dưới lưng ngang ngực, lăn chậm. Không lăn thắt lưng và cổ.|Roller under the upper back, roll slowly. Keep off the lower back and neck.', 'aQ565ee0DrE'],
        rlat: ['r', '1x60s', 1, 'Lăn xô|Foam roll lats', 'Nằm nghiêng, ống lăn dưới nách, lăn chậm một đoạn ngắn.|Lie on your side with the roller just below the armpit and roll a short, slow range.', 'ht2_L4wGH4w'],
        rglute: ['r', '1x60s', 1, 'Lăn mông|Foam roll glutes', 'Ngồi lên ống lăn, nghiêng về một bên mông, lăn chậm.|Sit on the roller, lean onto one glute and roll slowly.', 'F3TJyU8ET7k'],
        rquad: ['r', '1x60s', 1, 'Lăn đùi trước|Foam roll quads', 'Nằm sấp, ống lăn dưới đùi, lăn từ hông tới trên gối, không lăn lên khớp gối.|Face down with the roller under the thigh. Roll from hip to just above the knee, not over the joint.', 'asgAWqwC67c'],
        rham: ['r', '1x60s', 1, 'Lăn đùi sau|Foam roll hamstrings', 'Ngồi, ống lăn dưới đùi, chống tay nâng mông và lăn chậm.|Sit with the roller under the thigh, lift your hips on your hands and roll slowly.', '78ZE9Dznsfg'],
        rcalf: ['r', '1x60s', 1, 'Lăn bắp chân|Foam roll calves', 'Ngồi, ống lăn dưới bắp chân, lăn chậm và xoay nhẹ bàn chân.|Sit with the roller under the calf, roll slowly and turn the foot a little.', 'AmQuxR1W2sA']
    };

    /* Mức mỏi: hi = nghiên cứu so 9 nhóm cơ thấy đau hoặc giảm lực nhiều hơn, lo = ít hơn, '' = chưa có so sánh tốt */
    var MUS = [
        { id: 'chest', n: 'Ngực|Chest', mk: 'chest_up chest', d: 'armcir pullapart inch', s: 'doorpec clasp', r: '', sore: 'hi', light: 'Hít đất tay cao trên ghế hoặc tường, đẩy dây rất nhẹ.|Hands-elevated push-ups on a bench or wall, very light band presses.', warn: 'Bầm rộng ở ngực, nách hoặc mất nếp nách.|Wide bruising on the chest or armpit, or a lost armpit fold.' },
        { id: 'back', n: 'Lưng, xô|Back, lats', mk: 'lats midback', d: 'pullapart catcow openbook', s: 'benchlat childside', r: 'rback rlat', sore: '', light: 'Kéo dây nhẹ, chèo máy chậm, đi bộ đánh tay.|Light band rows, easy rowing, brisk walking with arm swing.', warn: 'Đau vòng theo sườn, đau khi hít thở.|Pain wrapping round the ribs or pain when breathing.' },
        { id: 'shoulder', n: 'Vai|Shoulders', mk: 'delt_f delt_s delt_r', d: 'armcir wallsl pullapart', s: 'crossarm clasp', r: '', sore: '', light: 'Trượt tay trên tường, xoay ngoài với dây nhẹ.|Wall slides, light band outward rotations.', warn: 'Không nâng nổi tay, đau về đêm khi nằm đè lên vai.|Unable to raise the arm, or night pain when lying on it.' },
        { id: 'biceps', n: 'Tay trước|Biceps', mk: 'bi', d: 'armcir elbow', s: 'wallbi', r: '', sore: 'hi', light: 'Gập duỗi khuỷu không tạ, cuốn dây thật nhẹ.|Unloaded elbow bends, very light band curls.', warn: 'Nghe tiếng bựt, bắp tay dồn cục.|A pop followed by a bunched-up biceps.' },
        { id: 'triceps', n: 'Tay sau|Triceps', mk: 'tri', d: 'armcir elbow', s: 'ohtri', r: '', sore: 'hi', light: 'Đẩy tay vào tường, duỗi khuỷu với dây nhẹ.|Wall push-ups, light band push-downs.', warn: 'Nghe tiếng bựt, không duỗi được khuỷu.|A pop and you cannot straighten the elbow.' },
        { id: 'forearm', n: 'Cẳng tay|Forearms', mk: 'fore', d: 'wristmv elbow', s: 'wrflex wrext', r: '', sore: '', light: 'Bóp bóng mềm, xoay cổ tay.|Soft ball squeezes, wrist circles.', warn: 'Tê ngón tay, yếu lực nắm.|Numb fingers or a weak grip.' },
        { id: 'neck', n: 'Cổ, cầu vai trên|Neck, upper traps', mk: '', d: 'neckmv', s: 'uptrap levator', r: '', sore: '', light: 'Xoay cổ chậm, thả lỏng vai, đi bộ.|Slow neck turns, relaxed shoulders, walking.', warn: 'Đau đầu dữ dội đột ngột, chóng mặt, tê yếu tay.|Sudden severe headache, dizziness, or a numb, weak arm.' },
        { id: 'core', n: 'Bụng, lưng dưới|Abs, lower back', mk: 'abs lowback', d: 'catcow openbook', s: 'pressup sidebend kneehug', r: '', sore: 'hi', light: 'Đi bộ, mèo bò, chim và chó.|Walking, cat-camel, bird dog.', warn: 'Đau chạy xuống chân, tê vùng yên ngựa, bí tiểu: đi cấp cứu.|Pain down the leg, saddle numbness or trouble passing urine: go to emergency care.' },
        { id: 'glute', n: 'Mông|Glutes', mk: 'glute', d: 'gbridge wgs hiprot', s: 'deepglute nn', r: 'rglute', sore: '', light: 'Cầu mông không tạ, đi bộ.|Unloaded bridges, walking.', warn: 'Đau lan xuống dưới gối kèm tê.|Pain running below the knee with numbness.' },
        { id: 'hip', n: 'Trước hông|Hip flexors', mk: '', d: 'legfb wgs', s: 'hipflex couch', r: '', sore: '', light: 'Đi bộ, đung đưa hông.|Walking, gentle hip rocks.', warn: 'Đau bẹn khi chống chân hoặc khi chạy, ngày càng tăng.|Groin pain with weight on the leg or running that keeps growing.' },
        { id: 'quad', n: 'Đùi trước|Quads', mk: 'quad', d: 'legfb ankle hiprot', s: 'quadst couch', r: 'rquad', sore: 'lo', light: 'Đạp xe nhẹ, đi bộ, ngồi xổm không tạ.|Easy cycling, walking, bodyweight squats.', warn: 'Đùi sưng cứng, nước tiểu sẫm màu.|A swollen, hard thigh or dark urine.' },
        { id: 'ham', n: 'Đùi sau|Hamstrings', mk: 'ham', d: 'legfb inch', s: 'strap standham', r: 'rham', sore: 'mid', light: 'Cầu mông, đi bộ, đạp xe nhẹ.|Bridges, walking, easy cycling.', warn: 'Đau nhói lúc đang tập, bầm sau đùi.|A sharp pain mid-set or bruising at the back of the thigh.' },
        { id: 'add', n: 'Đùi trong|Inner thighs', mk: 'adduct', d: 'legside addrock', s: 'butterfly', r: '', sore: '', light: 'Bước ngang nhẹ, kẹp bóng mềm.|Easy side steps, soft ball squeezes.', warn: 'Khối phồng ở bẹn, bầm rộng.|A lump in the groin or wide bruising.' },
        { id: 'calf', n: 'Bắp chân|Calves', mk: 'calf', d: 'ankle legfb', s: 'calfst soleus', r: 'rcalf', sore: 'lo', light: 'Đi bộ, nhón gót hai chân không tạ.|Walking, two-leg heel raises without load.', warn: 'Một bên bắp chân sưng nóng, đau: nghi cục máu, đi khám ngay.|One calf hot, swollen and sore: possible clot, get checked now.' }
    ];
    var SORE = {
        hi: 'Trong nghiên cứu so 9 nhóm cơ, nhóm này đau hoặc giảm lực nhiều hơn. Tuần đầu nên bắt đầu ít set.|In a study of 9 muscle groups this one got sorer or lost more strength. Start with few sets in week one.',
        mid: 'Giảm lực nhiều hơn đùi trước và bắp chân trong nghiên cứu so 9 nhóm cơ.|Lost more strength than quads and calves in a study of 9 muscle groups.',
        lo: 'Giảm lực ít hơn các nhóm tay trong nghiên cứu so 9 nhóm cơ, nhưng buổi chân nặng vẫn có thể mỏi vài ngày.|Lost less strength than the arm muscles in a study of 9 muscle groups, though a hard leg day can still leave you sore for days.',
        '': 'Chưa có nghiên cứu so sánh tốt cho riêng nhóm này, nên dựa vào cảm giác và mức tạ thực tế.|No good comparison exists for this group, so go by feel and by the loads you can lift.'
    };

    /* ----- Phục hồi sau tập: phần chung, xếp theo mức đáng làm ----- */
    var REC = [
        ['Khi nào tập lại nhóm cơ đó|When to train that muscle again', 'Đa số người tập lấy lại gần hết lực sau khoảng 48 giờ, có bài nặng cần tới 72 giờ. Tập tới kiệt sức thì chậm thêm 1–2 ngày. Dấu hiệu dùng được: khởi động thấy bình thường, đau từ 3/10 trở xuống và nâng được gần mức tạ cũ.|Most lifters are nearly back to full strength after about 48 hours; some heavy lifts need up to 72. Training to failure adds 1–2 days. A usable check: warm-ups feel normal, soreness is 3/10 or less, and you can lift close to your last load.', 'korak fail'],
        ['Vận động nhẹ|Light activity', 'Đi bộ, đạp xe nhẹ hoặc tập rất nhẹ chính nhóm cơ đó giúp bớt đau mỏi. Hiệu quả vừa phải và ngắn.|Walking, easy cycling or very light work for the same muscle eases soreness. The effect is modest and short.', 'dupuy'],
        ['Mát xa|Massage', 'Là cách giảm đau mỏi rõ nhất khi các nghiên cứu được gộp lại.|The clearest reduction in soreness when studies are pooled.', 'dupuy'],
        ['Lăn bọt|Foam rolling', 'Giảm đau mỏi một chút (khoảng 6%). Dùng trước tập giúp dẻo hơn một chút.|A small drop in soreness (about 6%). Before training it adds a little flexibility.', 'roll'],
        ['Giãn cơ sau tập|Stretching after training', 'Không giúp hết đau mỏi hay lấy lại sức nhanh hơn nghỉ thường. Giãn để dẻo hơn, hoặc vì thấy dễ chịu, thì vẫn đáng làm.|It does not clear soreness or restore strength faster than plain rest. It is still worth doing for flexibility, or because it feels good.', 'afonso delphi'],
        ['Ngâm nước lạnh|Cold-water immersion', 'Bớt đau mỏi, nhưng ngâm ngay sau buổi tạ đều đặn có thể làm cơ tăng chậm hơn. Mục tiêu tăng cơ thì không nên dùng thường xuyên.|Less soreness, but regular plunges right after lifting may slow muscle growth. Avoid making it a habit when building muscle.', 'cold dupuy'],
        ['Đổi bài hoặc quay lại sau nghỉ|New exercises or coming back', 'Lần đầu với bài mới luôn đau nhất, lần sau đỡ nhiều. Tuần đầu làm ít set rồi tăng dần.|The first session of anything new is the sorest; the next one is much easier. Start with few sets and build up.', 'nine']
    ];
    var RHABDO = 'Đi khám ngay nếu đau cơ dữ dội hơn hẳn bình thường, cơ sưng cứng, yếu bất thường hoặc nước tiểu màu trà, màu cola. Đó có thể là tiêu cơ vân.|Get medical care right away if muscle pain is far worse than expected, muscles are swollen or unusually weak, or urine is tea or cola coloured. It can be rhabdomyolysis.';

    var PREG = [['vai', 'Vai, ngực|Shoulder, chest'], ['lung', 'Lưng, cổ|Back, neck'], ['goi', 'Gối, cẳng chân|Knee, lower leg'], ['tay', 'Khuỷu, cổ tay|Elbow, wrist'], ['hong', 'Hông, đùi|Hip, thigh']];
    var PAIN = [
        { id: 'p_vai', r: 'vai', link: 'vai_chopxoay', n: 'Đau vai khi đẩy|Shoulder pain when pressing', at: 'Đẩy ngực, đẩy vai, nâng tay ngang.|Bench press, overhead press, lateral raise.', hot: 1,
            fix: [['Đẩy ngực tay rộng|Wide-grip bench', 'Nắm hẹp hơn 1,5 lần vai, kéo bả vai về sau, khuỷu chếch khoảng 45 độ|Grip under 1.5 times shoulder width, shoulder blades back, elbows about 45 degrees'], ['Đẩy vai thanh đòn|Barbell overhead press', 'Đẩy tạ đơn lòng bàn tay hướng vào nhau, hoặc đẩy chếch 60 độ|Neutral-grip dumbbell press, or a 60-degree incline'], ['Nâng tay ngang cao|High lateral raise', 'Nâng chếch ra trước, dừng ở ngang vai|Raise slightly in front of you and stop at shoulder height']],
            weak: 'Chóp xoay, cầu vai dưới, cơ răng trước.|Rotator cuff, lower traps, serratus.', pre: 'vaituong:1x10 xoayday:2x15 keoday:2x12', end: 'ytw:2x10 chongbeo:2x12 vaigap:2x30s', src: 'grip' },
        { id: 'p_dinhvai', r: 'vai', link: 'vai_cungdon', n: 'Đau đỉnh vai|Pain on top of the shoulder', at: 'Xà kép, ép ngực sâu, ép tay ngang ngực.|Dips, deep presses, reaching across the chest.',
            fix: [['Xà kép|Dips', 'Đẩy ngực dốc xuống hoặc đẩy dây|Decline or cable press'], ['Đẩy ngực chạm ngực|Full-depth bench', 'Đẩy tạ từ sàn hoặc đặt tấm kê, nắm hẹp hơn 1,5 lần vai|Floor or board press, grip under 1.5 times shoulder width'], ['Dang tạ sâu|Deep flyes', 'Ép dây tầm ngắn, tay trước mặt|Short-range cable flyes in front of the body']],
            weak: 'Lưng giữa, chóp xoay.|Mid back, rotator cuff.', pre: 'vaituong:1x10 vaitinh:3x30s keoday:2x12', end: 'xoayday:2x15 ytw:2x10', src: 'grip' },
        { id: 'p_nhidau', r: 'vai', link: 'vai_nhidau', n: 'Đau trước vai khi cuốn tay|Front-shoulder pain with curls', at: 'Cuốn tay ghế dốc, đẩy ngực, xách nặng.|Incline curls, bench press, heavy carries.',
            fix: [['Cuốn tay ghế dốc|Incline curl', 'Cuốn tay đứng hoặc ghế đỡ tay, khuỷu ở trước thân|Standing or preacher curl with elbows in front of you'], ['Đẩy ngực sâu|Deep bench press', 'Dừng cách ngực vài phân, hạ có kiểm soát|Stop just above the chest and lower under control']],
            weak: 'Tay trước, chóp xoay, lưng giữa.|Biceps, rotator cuff, mid back.', pre: 'vaituong:1x10 vaitinh:3x30s xoayday:2x15', end: 'curl:3x12 ytw:2x10' },
        { id: 'p_nguc', r: 'vai', link: 'vai_nguc', n: 'Căng cơ ngực khi ép|Chest strain when pressing', at: 'Điểm thấp nhất của đẩy ngực, dang tạ, xà kép.|The bottom of a bench press, fly or dip.',
            fix: [['Đẩy ngực nặng, chạm ngực|Heavy full-depth bench', 'Giảm tạ, dừng trước chỗ đau, hạ chậm|Lighter load, stop before the pain, lower slowly'], ['Dang tạ, xà kép|Flyes, dips', 'Tạm bỏ, thay bằng hít đất tay cao|Pause them; use hands-elevated push-ups']],
            weak: 'Ngực ở tầm dài, lưng trên.|Chest at longer lengths, upper back.', pre: 'vaituong:1x10 keoday:2x12', end: 'epnguc:3x12 chongbeo:2x10' },
        { id: 'p_lungduoi', r: 'lung', link: 'lg_dau', n: 'Đau lưng dưới khi squat, deadlift|Low-back pain with squats or deadlifts', at: 'Gập người có tải, cuối buổi khi đã mỏi.|Loaded bending, late in the session when tired.', hot: 1,
            fix: [['Kéo tạ từ sàn|Deadlift from the floor', 'Kê cao thanh đòn hoặc kéo với tạ lục giác, giảm tạ|Raise the bar on blocks or use a trap bar, with less load'], ['Squat thanh sau gáy|Back squat', 'Squat ôm tạ trước ngực hoặc squat chùng chân|Goblet squat or split squat'], ['Chèo thanh đòn cúi người|Bent-over row', 'Chèo tựa ngực hoặc chèo máy|Chest-supported or machine row']],
            weak: 'Cơ giữ thân, mông.|Trunk muscles, glutes.', pre: 'meobo:1x10 birddog:2x20s cau:2x12', end: 'deadbug:2x10 sideplank:2x20s omgoi:2x30s' },
        { id: 'p_lungtren', r: 'lung', link: 'lg_nguc', n: 'Đau lưng trên, giữa hai bả vai|Upper-back pain between the shoulder blades', at: 'Chèo nặng, deadlift, ngồi lâu.|Heavy rows, deadlifts, long sitting.',
            fix: [['Chèo giật người|Jerky rows', 'Chèo tựa ngực, dừng một nhịp ở cuối|Chest-supported rows with a pause at the end'], ['Nhún vai nặng|Heavy shrugs', 'Giảm tạ hoặc tạm bỏ|Lighter load or pause them']],
            weak: 'Cầu vai giữa và dưới.|Mid and lower traps.', pre: 'nguc:1x10 xoaynguc:1x8 keoday:2x12', end: 'ytw:2x10 birddog:2x20s' },
        { id: 'p_co', r: 'lung', link: 'co_dau', n: 'Đau cổ, căng cầu vai trên|Neck pain, tight upper traps', at: 'Nhún vai, đẩy vai, gập bụng kéo đầu.|Shrugs, overhead press, pulling on the head in sit-ups.',
            fix: [['Kéo xô, đẩy sau gáy|Behind-the-neck work', 'Làm phía trước mặt|Do it in front of the face'], ['Nhún vai nặng|Heavy shrugs', 'Tạm bỏ, thay bằng xách tạ nhẹ|Pause them; use light carries'], ['Rướn cổ khi rặn|Craning the neck', 'Giữ cằm hơi thu, mắt nhìn cố định|Keep the chin slightly tucked and eyes fixed']],
            weak: 'Cơ gập cổ sâu, cầu vai dưới.|Deep neck flexors, lower traps.', pre: 'coxoay:1x8 cochin:2x10 keoday:2x12', end: 'cogap:2x20s ytw:2x10 s.uptrap:2x30s' },
        { id: 'p_goi', r: 'goi', link: 'g_truoc', n: 'Đau trước gối khi squat|Front-knee pain when squatting', at: 'Squat, chùng chân, đạp đùi, lên cầu thang.|Squats, lunges, leg press, stairs.', hot: 1,
            fix: [['Squat sâu nặng|Heavy deep squat', 'Squat xuống ghế ở tầm không đau quá 3/10, hạ chậm|Box squat in a range with pain 3/10 or less, slow lowering'], ['Đá đùi máy nặng|Heavy leg extension', 'Tạ nhẹ, bỏ đoạn đau|Lighter load, skip the painful range'], ['Chùng chân bước tới|Forward lunge', 'Chùng chân bước lùi|Reverse lunge']],
            weak: 'Đùi trước, mông.|Quads, glutes.', pre: 'cau:2x12 dangngang:2x12 duatuong:3x30s', end: 'bucthang:2x10 voso:2x15 ganduitruoc:2x30s' },
        { id: 'p_ganbanhche', r: 'goi', link: 'g_ganbanhche', n: 'Đau dưới bánh chè|Pain just below the kneecap', at: 'Bật nhảy, squat sâu, đá đùi.|Jumps, deep squats, leg extensions.',
            fix: [['Bật bục, nhảy dây|Box jumps, rope skipping', 'Tạm bỏ tới khi squat không đau|Pause until squats are comfortable'], ['Squat nhanh|Fast squats', 'Hạ 3–4 giây, lên 3 giây|Lower for 3–4 seconds, rise for 3']],
            weak: 'Đùi trước tập chậm, nặng dần.|Quads, slow and progressively heavy.', pre: 'duoitinh:4x45s cau:2x12', end: 'duoimay:3x10 legpress:3x10' },
        { id: 'p_gangot', r: 'goi', link: 'cc_gangot', n: 'Đau gân gót, bắp chân|Achilles or calf pain', at: 'Nhón gót, bật nhảy, chạy.|Calf raises, jumps, running.',
            fix: [['Bật nhảy, chạy nhanh|Jumps, sprints', 'Đạp xe hoặc chèo máy|Cycling or rowing'], ['Nhón gót hạ sâu|Deep calf raises', 'Nhón gót trên sàn phẳng, chậm|Slow heel raises on flat ground']],
            weak: 'Bắp chân, cả khi gập gối.|Calves, with straight and bent knees.', pre: 'nhongiu:4x30s', end: 'nhondoi:3x12 nhonngoi:3x12' },
        { id: 'p_ongquyen', r: 'goi', link: 'cc_ongquyen', n: 'Đau ống quyển|Shin pain', at: 'Chạy, nhảy dây, bật nhảy nhiều.|Running, rope skipping, lots of jumping.',
            fix: [['Nhảy dây, chạy máy|Rope skipping, treadmill', 'Đạp xe, chèo máy, xoay vòng thấp|Cycling, rowing, elliptical']],
            weak: 'Bắp chân, cơ trước cẳng chân, vòm bàn chân.|Calves, shin muscles, foot arch.', pre: 'gantuong:1x10 ongquyen:2x15', end: 'nhondoi:3x12 nhonngoi:2x12 vomchan:2x20s' },
        { id: 'p_khuyungoai', r: 'tay', link: 'kh_ngoai', n: 'Đau ngoài khuỷu|Outer-elbow pain', at: 'Kéo nặng tay úp, cuốn ngược, nắm chặt.|Heavy overhand pulls, reverse curls, hard gripping.',
            fix: [['Kéo xô, deadlift tay úp|Overhand pulls, deadlifts', 'Dùng dây kéo, nắm lòng bàn tay hướng vào nhau|Use straps and a neutral grip'], ['Cuốn tay ngược|Reverse curl', 'Cuốn tay búa nhẹ|Light hammer curl']],
            weak: 'Cơ duỗi cổ tay.|Wrist extensors.', pre: 'duoico:3x30s khuyugap:1x10', end: 'duoita:3x12 xoaybua:2x10' },
        { id: 'p_khuyutrong', r: 'tay', link: 'kh_trong', n: 'Đau trong khuỷu|Inner-elbow pain', at: 'Hít xà, cuốn tay nặng, đẩy ngực.|Pull-ups, heavy curls, bench press.',
            fix: [['Hít xà tay ngửa|Chin-ups', 'Kéo xô tay hướng vào nhau, giảm tạ|Neutral-grip pulldown with less load'], ['Cuốn tay thanh thẳng|Straight-bar curl', 'Cuốn thanh cong hoặc tạ đơn|EZ-bar or dumbbell curl']],
            weak: 'Cơ gập cổ tay, cơ xoay cẳng tay.|Wrist flexors, forearm rotators.', pre: 'gapco:3x30s khuyugap:1x10', end: 'gapta:3x12 xoaybua:2x10' },
        { id: 'p_taysau', r: 'tay', link: 'kh_taysau', n: 'Đau sau khuỷu|Back-of-elbow pain', at: 'Nằm hạ tạ xuống trán, xà kép, đẩy tay hẹp.|Skull crushers, dips, close-grip press.',
            fix: [['Nằm hạ tạ xuống trán|Skull crushers', 'Kéo dây tay sau, khuỷu sát thân|Cable push-downs with elbows by your side'], ['Xà kép|Dips', 'Hít đất tay cao|Hands-elevated push-ups']],
            weak: 'Tay sau, tăng tải chậm.|Triceps, loaded gradually.', pre: 'khuyugap:1x12 chongtay:3x20s', end: 'duoitay:3x12' },
        { id: 'p_cotay', r: 'tay', link: 'ct_bonggan', n: 'Đau cổ tay khi đẩy|Wrist pain when pressing', at: 'Đẩy ngực, hít đất, squat trước.|Bench press, push-ups, front squat.',
            fix: [['Hít đất tay phẳng|Flat-hand push-ups', 'Hít đất trên tay cầm hoặc nắm tạ đơn|Push-ups on handles or dumbbells'], ['Thanh đòn lăn ra ngón|Bar drifting to the fingers', 'Đặt thanh trên gốc bàn tay, cổ tay thẳng, dùng băng cổ tay khi nặng|Bar over the heel of the hand, wrist straight, wraps on heavy sets']],
            weak: 'Cơ gập và duỗi cổ tay.|Wrist flexors and extensors.', pre: 'cotay:1x10 khuyugap:1x10', end: 'duoita:2x15 gapta:2x15 bopbong:2x15' },
        { id: 'p_hong', r: 'hong', link: 'hg_fai', n: 'Đau trước hông khi squat sâu|Front-hip pain in deep squats', at: 'Đáy squat, đạp đùi sâu, gập hông nhiều.|The bottom of a squat, deep leg press, deep hip bend.',
            fix: [['Squat quá sâu|Very deep squat', 'Dừng trên chỗ đau, thử đứng rộng và mở mũi chân|Stop above the pain, try a wider stance and turned-out toes'], ['Đạp đùi sâu|Deep leg press', 'Hạ nông hơn, chân đặt cao hơn|Shorter range, feet higher']],
            weak: 'Mông, cơ giữ thân.|Glutes, trunk muscles.', pre: 'hongxoay:1x10 cau:2x12 dangngang:2x12', end: 'birddog:2x20s sideplank:2x20s' },
        { id: 'p_ben', r: 'hong', link: 'hg_khep', n: 'Đau bẹn, đùi trong|Groin, inner-thigh pain', at: 'Squat chân rộng, sumo, máy khép đùi nặng.|Wide squats, sumo pulls, heavy adductor machine.',
            fix: [['Squat, kéo tạ chân rộng|Wide squat or sumo', 'Đứng hẹp hơn, giảm độ sâu|Narrower stance, less depth'], ['Máy khép đùi mở hết tầm|Full-range adductor machine', 'Bắt đầu ở tầm hẹp, tạ nhẹ|Start in a short range with light load']],
            weak: 'Cơ khép đùi.|Adductors.', pre: 'kepbong:3x20s hongxoay:1x10', end: 'khepday:2x12 dangngang:2x12' },
        { id: 'p_duisau', r: 'hong', link: 'dui_ganngoi', n: 'Đau xương ngồi, gốc đùi sau|Sit-bone, upper-hamstring pain', at: 'Kéo tạ chân thẳng, cúi sâu, ngồi lâu.|Romanian deadlifts, deep hinges, long sitting.',
            fix: [['Kéo tạ chân gần thẳng|Romanian deadlift', 'Giảm tạ, dừng ở ngang gối|Less load, stop at knee height'], ['Giãn đùi sau mạnh|Hard hamstring stretching', 'Tạm bỏ, thay bằng gồng giữ|Pause it; use holds instead']],
            weak: 'Đùi sau, mông.|Hamstrings, glutes.', pre: 'cautinh:4x30s cau:2x12', end: 'curlchan:3x12 thrust:3x10' }
    ];

    var SRC = {
        inj: ['Tổng quan 2024 về chấn thương ở người tập tạ|2024 review of injuries in weightlifters and powerlifters', 'https://pubmed.ncbi.nlm.nih.gov/39650568/'],
        gym: ['Tổng quan chấn thương ở phòng tập: vai, lưng dưới, gối|Review of gym injuries: shoulder, low back, knee', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12591260/'],
        grip: ['Độ rộng nắm tay và lực lên vai khi đẩy ngực, 2024|Bench-press grip width and shoulder load, 2024', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11224528/'],
        delphi: ['Đồng thuận chuyên gia về giãn cơ, 2025|Expert consensus on stretching, 2025', 'https://pubmed.ncbi.nlm.nih.gov/40513717/'],
        afonso: ['Giãn cơ sau tập và phục hồi, gộp 11 thử nghiệm, 2021|Post-exercise stretching and recovery, 11 trials, 2021', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8133317/'],
        static60: ['Giãn giữ yên trước tập và sức mạnh, 2019|Static stretching before exercise and strength, 2019', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6895680/'],
        rom: ['Tập tạ hết tầm so với giãn cơ, gộp 11 thử nghiệm, 2021|Strength training versus stretching for range, 11 trials, 2021', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8067745/'],
        dupuy: ['So sánh các cách phục hồi sau tập, 2018|Comparison of recovery methods, 2018', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5932411/'],
        roll: ['Lăn bọt, gộp 21 nghiên cứu, 2019|Foam rolling, 21 studies, 2019', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6465761/'],
        cold: ['Ngâm lạnh và tăng cơ, gộp 8 nghiên cứu, 2024|Cold immersion and muscle growth, 8 studies, 2024', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11235606/'],
        nine: ['So sánh tổn thương ở 9 nhóm cơ|Muscle damage compared across 9 muscles', 'https://pubmed.ncbi.nlm.nih.gov/30663816/'],
        fail: ['Tập tới kiệt sức và thời gian phục hồi, 2017|Training to failure and recovery time, 2017', 'https://pubmed.ncbi.nlm.nih.gov/28965198/'],
        korak: ['Thời gian lấy lại sức ở bài nhiều khớp, 2015|Recovery time for compound lifts, 2015', 'https://digitalcommons.wku.edu/ijes/vol8/iss1/10/'],
        rhabdo: ['Dấu hiệu tiêu cơ vân (CDC)|Signs of rhabdomyolysis (CDC)', 'https://cdc.gov/niosh/rhabdo/signs-symptoms']
    };
    /* Bài của rehab-data.js cần làm từng bên */
    var EACH = 'xoayday vaigap vaitinh duoico duoita gapco gapta xoaybua voso sideplank birddog bucthang ganduitruoc xoaynguc coxoay gantuong khepday dangngang';
    window.GYM_DATA = { EACH: EACH, ST: ST, MUS: MUS, SORE: SORE, REC: REC, RHABDO: RHABDO, PREG: PREG, PAIN: PAIN, SRC: SRC };
})();
