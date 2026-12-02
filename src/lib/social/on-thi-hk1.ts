// Bộ bài chiến dịch "Ôn thi cuối HK1 miễn phí" (2/12/2026 → 15/1/2027): miễn phí cả HK1 để kéo giáo viên, phụ huynh;
// phụ huynh thấy kết quả của con ở Góc phụ huynh → thu học phí HK2. Kế hoạch: docs/marketing/2026-12-02-10-ngay-du-chi-phi.md
// Quản trị › Marketing › "Bộ bài chiến dịch": bấm một bài → điền sẵn nội dung, mã chiến dịch, link; media = ảnh / kịch bản video.
// Chỉ nói đúng những gì app có; không hứa điểm số, không chê app khác.

export type CampaignPost = {
  id: string; day: number; who: 'Phụ huynh' | 'Giáo viên'; kind: 'Bài' | 'Video' | 'Tin Zalo';
  label: string; title: string; campaign: string; path: string; body: string; hashtags: string; media?: string;
};

const L = (...lines: string[]) => lines.join('\n');
const PH = 'EduChainKids, ôn thi cuối kì 1, tiểu học, phụ huynh, học cùng con';
const GV = 'EduChainKids, giáo viên tiểu học, ôn tập cuối học kì 1, đề kiểm tra';

export const ON_THI_HK1: CampaignPost[] = [
  // ——— Bài đăng (Fanpage, nhóm Facebook, Zalo) ———
  {
    id: 'ph-mo-dau', day: 1, who: 'Phụ huynh', kind: 'Bài', label: 'PH · Mở đầu mùa ôn thi', title: 'Ôn thi HK1 miễn phí — mở đầu',
    campaign: 'on-thi-hk1', path: '/dang-ky', hashtags: PH,
    media: 'Ảnh 1: màn hình con đang làm bài (câu có hình, Milo khen). Ảnh 2: Góc phụ huynh — thẻ tiến độ 3 môn của con.',
    body: L('Còn khoảng 3 tuần nữa là con kiểm tra cuối học kì 1 📚', '',
      'Mỗi tối 15 phút cùng cú Milo:',
      '✅ Toán, Tiếng Việt, Tiếng Anh lớp 1–5, đúng chương trình sách Kết nối tri thức',
      '✅ Câu dễ trước, câu khó sau; làm xong biết ngay đúng sai và lời giải',
      '✅ Ba mẹ xem được con hay sai dạng nào để ôn đúng chỗ', '',
      '🎁 MIỄN PHÍ toàn bộ đến hết học kì 1, không cần thẻ ngân hàng.',
      'Đăng ký tài khoản phụ huynh, thêm con (tối đa 4 con) là học được ngay.'),
  },
  {
    id: 'gv-mo-dau', day: 2, who: 'Giáo viên', kind: 'Bài', label: 'GV · Giao bài ôn cả lớp', title: 'Giáo viên — giao bài ôn HK1 cho cả lớp',
    campaign: 'on-thi-hk1-gv', path: '/dang-ky', hashtags: GV,
    media: 'Ảnh 1: trang giao bài cho cả lớp. Ảnh 2: bảng kết quả lớp — em nào đã làm, dạng bài nào cả lớp hay sai.',
    body: L('Thầy cô ơi, mùa ôn thi cuối kì 1 nhẹ tay hơn một chút nhé 🦉', '',
      '✅ Giao bài ôn cho cả lớp trong 2 phút, học sinh làm ở nhà bằng mã thẻ (không cần email)',
      '✅ Máy chấm tự động, sáng hôm sau cô biết em nào chưa làm, dạng bài nào cả lớp hay sai',
      '✅ Đề kiểm tra theo ma trận 3 mức, in ra giấy được, có đáp án',
      '✅ Phụ huynh thấy kết quả của con, cô bớt phải nhắn từng nhà', '',
      'Miễn phí cho thầy cô. Học sinh và phụ huynh cũng miễn phí đến hết học kì 1.'),
  },
  {
    id: 'ph-ho-kien-thuc', day: 3, who: 'Phụ huynh', kind: 'Bài', label: 'PH · Con hổng chỗ nào', title: 'Biết con hổng kiến thức ở đâu',
    campaign: 'on-thi-hk1', path: '/dang-ky', hashtags: PH,
    media: 'Ảnh Góc phụ huynh: thẻ chi tiết của con (đúng trung bình, bài đã làm 7 ngày, gợi ý môn còn yếu). Che tên thật của con.',
    body: L('“Con làm bài ở lớp được mà sao kiểm tra lại sai?” 🤔', '',
      'Thường là con hổng một dạng nhỏ mà cả nhà không để ý: đặt tính có nhớ, so sánh số, chính tả vần khó…', '',
      'Trên EduChain Kids, mỗi bài con làm đều được ghi lại. Ba mẹ mở Góc phụ huynh là thấy:',
      '• Con đúng bao nhiêu phần trăm ở từng môn',
      '• Bài nào con làm chưa tốt, nên ôn lại',
      '• Con học liền mấy ngày rồi', '',
      'Miễn phí đến hết học kì 1. Ôn đúng chỗ, con đỡ áp lực, ba mẹ đỡ lo.'),
  },
  {
    id: 'gv-de-in', day: 4, who: 'Giáo viên', kind: 'Bài', label: 'GV · Đề in ngay', title: 'Đề kiểm tra cuối HK1 in ngay',
    campaign: 'on-thi-hk1-gv', path: '/dang-ky', hashtags: GV,
    media: 'Ảnh chụp một trang đề đã xuất (ma trận mức 1–3) và trang đáp án.',
    body: L('Đề ôn cuối học kì 1 cho lớp mình, in được ngay 🖨️', '',
      '• Chọn khối, chọn môn → app ra đề theo ma trận 3 mức (Nhận biết – Kết nối – Vận dụng)',
      '• Mỗi lần ra một đề khác, có đáp án đi kèm',
      '• Muốn làm trên máy: giao luôn cho cả lớp, máy chấm giúp cô', '',
      'Miễn phí cho thầy cô. Thầy cô cần dạng đề nào mà app chưa có, nhắn page để EduChain bổ sung ạ.'),
  },
  {
    id: 'ph-15-phut', day: 6, who: 'Phụ huynh', kind: 'Bài', label: 'PH · 15 phút mỗi tối', title: 'Thói quen 15 phút mỗi tối',
    campaign: 'on-thi-hk1', path: '/dang-ky', hashtags: PH,
    media: 'Ảnh rương quà / chuỗi ngày học liền của con. Video ngắn con mở rương sau khi học xong (nếu phụ huynh đồng ý).',
    body: L('Bí quyết ôn thi không cần ép: 15 phút mỗi tối, đều đặn 🔥', '',
      '🦉 Mỗi ngày làm xong 1 bài, con được mở rương quà, sưu tầm sticker',
      '🗺️ Bài học thành bản đồ phiêu lưu, học xong cắm cờ',
      '📈 Ba mẹ thấy con học liền bao nhiêu ngày, tiến bộ ở môn nào', '',
      'Không xếp hạng, không so với bạn: chỉ để con thấy muốn học mỗi ngày.',
      'Miễn phí đến hết học kì 1.'),
  },
  {
    id: 'ph-dem-nguoc', day: 9, who: 'Phụ huynh', kind: 'Bài', label: 'PH · Đếm ngược ngày thi', title: 'Đếm ngược ngày kiểm tra',
    campaign: 'on-thi-hk1', path: '/dang-ky', hashtags: PH,
    media: 'Ảnh tờ lịch đếm ngược, Milo cầm bảng “Còn … ngày”.',
    body: L('Còn khoảng 2 tuần nữa là kiểm tra cuối kì 1 ⏳', '',
      'Gợi ý lịch ôn nhẹ nhàng mỗi tối:',
      '• Thứ 2, 4, 6: Toán (1 bài + 1 đề ngắn)',
      '• Thứ 3, 5: Tiếng Việt (đọc hiểu, chính tả)',
      '• Thứ 7: Tiếng Anh, Chủ nhật: làm 1 đề tổng hợp có tính giờ', '',
      'Tất cả có sẵn trên EduChain Kids, miễn phí đến hết học kì 1. Cả nhà dùng chung một tài khoản phụ huynh, tối đa 4 con.'),
  },

  // ——— Video TikTok / Reels (body = chú thích, media = kịch bản quay) ———
  {
    id: 'vd-15-giay', day: 3, who: 'Phụ huynh', kind: 'Video', label: 'Video · Con làm bài 15 giây', title: 'Video — con làm một câu cùng Milo',
    campaign: 'on-thi-hk1', path: '/dang-ky', hashtags: 'EduChainKids, ôn thi cuối kì 1, học cùng con, lớp 1, lớp 2',
    media: L('Video dọc 9:16, 15–20 giây, quay màn hình điện thoại.',
      'Cảnh 1 (0–3s): chữ to “Con ôn thi kiểu này nè 👇”.',
      'Cảnh 2 (3–12s): làm 2 câu Toán lớp 2 (một câu có hình đếm), trả lời đúng → Milo khen.',
      'Cảnh 3 (12–17s): mở Góc phụ huynh, thẻ tiến độ của con.',
      'Cảnh 4 (17–20s): chữ “Miễn phí đến hết HK1 — link ở bio”. Nhạc vui, nhỏ.'),
    body: L('Con ôn thi cuối kì 1 mỗi tối 15 phút cùng cú Milo 🦉', 'Làm xong biết ngay đúng sai, ba mẹ xem được con hay sai chỗ nào.', 'Miễn phí đến hết học kì 1.'),
  },
  {
    id: 'vd-gv-2-phut', day: 4, who: 'Giáo viên', kind: 'Video', label: 'Video · GV giao bài 2 phút', title: 'Video — giao bài ôn cả lớp trong 2 phút',
    campaign: 'on-thi-hk1-gv', path: '/dang-ky', hashtags: 'EduChainKids, giáo viên tiểu học, mẹo giáo viên, ôn tập cuối kì',
    media: L('Video dọc 9:16, 25–30 giây, quay màn hình máy tính (phóng to vùng bấm).',
      'Cảnh 1 (0–3s): chữ “Giao bài ôn cho 35 em trong 2 phút?”.',
      'Cảnh 2 (3–15s): vào lớp → Giao bài về nhà → chọn bài ôn → hạn nộp → Giao.',
      'Cảnh 3 (15–25s): bảng kết quả hôm sau: em đã làm / chưa làm, dạng bài cả lớp hay sai.',
      'Cảnh 4 (25–30s): chữ “Miễn phí cho thầy cô — link ở bio”.'),
    body: L('Thầy cô thử cách giao bài ôn cuối kì 1 cho cả lớp trong 2 phút 👩‍🏫', 'Máy chấm tự động, sáng mai biết em nào chưa làm.', 'Miễn phí cho thầy cô.'),
  },
  {
    id: 'vd-de-in', day: 6, who: 'Giáo viên', kind: 'Video', label: 'Video · Ra đề in ngay', title: 'Video — ra đề cuối HK1 có đáp án',
    campaign: 'on-thi-hk1-gv', path: '/dang-ky', hashtags: 'EduChainKids, đề kiểm tra cuối kì 1, giáo viên tiểu học',
    media: L('Video dọc 9:16, 20 giây, quay màn hình.',
      'Cảnh 1 (0–3s): chữ “Đề cuối kì 1 có đáp án, ra trong 30 giây”.',
      'Cảnh 2 (3–14s): chọn khối, môn → ra đề → cuộn qua 3 mức.',
      'Cảnh 3 (14–20s): bấm in / xuất, hiện trang đáp án. Chữ “Miễn phí cho thầy cô”.'),
    body: L('Ra đề ôn cuối kì 1 theo ma trận 3 mức, có đáp án, in ngay 🖨️', 'Mỗi lần bấm là một đề mới.', 'Miễn phí cho thầy cô.'),
  },
  {
    id: 'vd-ket-qua', day: 8, who: 'Phụ huynh', kind: 'Video', label: 'Video · Ba mẹ xem kết quả', title: 'Video — ba mẹ xem con tiến bộ',
    campaign: 'on-thi-hk1', path: '/dang-ky', hashtags: 'EduChainKids, phụ huynh, học cùng con, ôn thi cuối kì 1',
    media: L('Video dọc 9:16, 15 giây, quay Góc phụ huynh trên điện thoại (che tên thật của con).',
      'Cảnh 1 (0–3s): chữ “Một tuần con ôn bài, ba mẹ thấy gì?”.',
      'Cảnh 2 (3–12s): lướt thẻ của con: đúng trung bình, bài đã làm 7 ngày, ngày học liền, môn còn yếu.',
      'Cảnh 3 (12–15s): chữ “Miễn phí đến hết HK1 — link ở bio”.'),
    body: L('Một tuần con ôn bài trên EduChain Kids, ba mẹ thấy được những gì? 👀', 'Môn nào con chắc, môn nào cần ôn thêm, rõ ràng từng bài.', 'Miễn phí đến hết học kì 1.'),
  },

  // ——— Tin Zalo (giáo viên gửi nhóm phụ huynh lớp; Trưởng phòng gửi giáo viên quen) ———
  {
    id: 'zl-gv-gui-ph', day: 4, who: 'Phụ huynh', kind: 'Tin Zalo', label: 'Zalo · Cô gửi nhóm phụ huynh', title: 'Tin cô giáo gửi nhóm phụ huynh lớp',
    campaign: 'on-thi-hk1-lop', path: '/dang-nhap', hashtags: '',
    media: 'Gửi kèm ảnh thẻ đăng nhập của lớp (cô in ở Lớp & học sinh → In thẻ). Không gửi ảnh có tên học sinh lên nhóm công khai.',
    body: L('Kính gửi quý phụ huynh lớp mình,', '',
      'Để các con ôn tập cuối học kì 1, cô đã giao bài ôn trên EduChain Kids. Mỗi tối con làm khoảng 15 phút, máy tự chấm, cô xem được kết quả từng em.', '',
      'Cách vào: mở link bên dưới → đăng nhập bằng mã trên thẻ cô gửi cho con.',
      'Ba mẹ muốn xem kết quả của con thì vào Góc phụ huynh. Miễn phí đến hết học kì 1.', '',
      'Cảm ơn quý phụ huynh đã đồng hành cùng các con ạ.'),
  },
  {
    id: 'zl-moi-gv', day: 2, who: 'Giáo viên', kind: 'Tin Zalo', label: 'Zalo · Mời giáo viên quen', title: 'Tin mời giáo viên quen dùng thử',
    campaign: 'moi-gv-hk1', path: '/dang-ky', hashtags: '',
    body: L('Chào cô/thầy, em đang làm app EduChain Kids cho học sinh tiểu học ôn bài ở nhà 🦉', '',
      'Mùa ôn cuối kì 1 này cô/thầy dùng thử giúp em nhé: giao bài ôn cho cả lớp, máy tự chấm, có đề in sẵn có đáp án. Miễn phí cho thầy cô, học sinh cũng miễn phí đến hết học kì 1.', '',
      'Cô/thầy thấy chỗ nào chưa tiện cứ nói, em sửa ngay ạ. Link đăng ký:'),
  },
];
