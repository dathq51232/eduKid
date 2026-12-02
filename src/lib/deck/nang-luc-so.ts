// Nhiệm vụ năng lực số cho bài trình chiếu — theo 6 miền của Khung năng lực số cho người học (Thông tư 02/2025/TT-BGDĐT),
// mức Cơ bản cho học sinh tiểu học: luôn có giáo viên dẫn dắt, dùng thiết bị chung của lớp, nội dung thầy cô chọn sẵn.
// Mỗi bài thêm MỘT trang "Nhiệm vụ số" (trước trang tóm tắt). Câu do app soạn sẵn, không dùng AI; {bai} = tên bài.

export type NlsDomain = { n: number; name: string; icon: string };
export const NLS_DOMAINS: NlsDomain[] = [
  { n: 1, name: 'Khai thác dữ liệu và thông tin', icon: 'eyes' },
  { n: 2, name: 'Giao tiếp và hợp tác trong môi trường số', icon: 'speech-balloon' },
  { n: 3, name: 'Sáng tạo nội dung số', icon: 'artist-palette' },
  { n: 4, name: 'An toàn', icon: 'locked' },
  { n: 5, name: 'Giải quyết vấn đề', icon: 'puzzle-piece' },
  { n: 6, name: 'Ứng dụng trí tuệ nhân tạo', icon: 'light-bulb' },
];

export type NlsTask = { mien: number; title: string; steps: string[]; product: string; note: string; mon?: string[] };

const TASKS: NlsTask[] = [
  // 1. Khai thác dữ liệu và thông tin
  { mien: 1, title: 'Thám tử thông tin', steps: ['Xem tranh / video ngắn cô chiếu trên màn hình', 'Tìm 3 thông tin về bài “{bai}”', 'Ghi vào phiếu, chia sẻ với cả lớp'], product: 'Phiếu “3 điều em tìm được”', note: 'Chọn sẵn 1 video 1–2 phút hoặc 2–3 tranh; dừng hình để HS tìm thông tin. HS nói được nguồn: “em thấy trong video cô chiếu”.' },
  { mien: 1, title: 'Đọc sách điện tử', steps: ['Mở trang sách điện tử cô đã chọn', 'Tìm câu trả lời cho câu hỏi của cô', 'Chỉ trên màn hình chỗ em tìm thấy'], product: 'Câu trả lời kèm vị trí trong sách', note: 'Dùng học liệu số của nhà xuất bản / kho học liệu của trường; chỉ mở đúng trang cần dùng.' },
  // 2. Giao tiếp và hợp tác trong môi trường số
  { mien: 2, title: 'Bảng ý tưởng chung', steps: ['Mỗi nhóm thống nhất một ý về bài “{bai}”', 'Gửi ý lên bảng chung của lớp (cô gõ giúp)', 'Đọc ý nhóm bạn: 1 lời khen + 1 góp ý lịch sự'], product: 'Bảng ý tưởng của cả lớp', note: 'Dùng bảng trắng trực tuyến / trang trình chiếu của lớp; GV gõ thay HS lớp 1–2. Nhắc cách góp ý lịch sự trên môi trường số.' },
  // 3. Sáng tạo nội dung số
  { mien: 3, title: 'Nhà sáng tạo nhí', steps: ['Nhóm chọn điều thích nhất trong bài', 'Chụp ảnh hoặc ghi âm 30 giây giới thiệu', 'Đặt tên sản phẩm, chiếu cho cả lớp xem'], product: 'Ảnh / đoạn ghi âm của nhóm', note: 'Dùng máy tính bảng / điện thoại của lớp; không chụp mặt bạn khi bạn chưa đồng ý. Có thể làm tiếp ở nhà cùng phụ huynh.' },
  { mien: 3, title: 'Giọng đọc của em', steps: ['Luyện đọc đoạn văn trong nhóm', 'Ghi âm giọng đọc bằng máy của lớp', 'Nghe lại, tự nhận xét: rõ ràng, ngắt nghỉ đúng chưa?'], product: 'Bản ghi âm giọng đọc', note: 'Mỗi nhóm 1 thiết bị; nghe lại tối đa 2 bản để giữ thời gian.', mon: ['tieng-viet', 'tieng-anh'] },
  { mien: 3, title: 'Quay video lời giải', steps: ['Làm bài toán cô giao trên bảng con', 'Quay 30 giây: em nói cách làm từng bước', 'Cả lớp xem, tìm cách làm khác'], product: 'Video “Em giảng bài”', note: 'Quay tay và bảng con, không cần quay mặt HS.', mon: ['toan'] },
  // 4. An toàn
  { mien: 4, title: 'Dùng thiết bị số an toàn', steps: ['Chỉ mở trang, ứng dụng thầy cô hoặc bố mẹ cho phép', 'Không chia sẻ tên, địa chỉ, ảnh của mình lên mạng', 'Dùng máy khoảng 20 phút thì nghỉ mắt'], product: 'Bảng “Nên – Không nên” của lớp', note: 'Đưa 3–4 tình huống (người lạ hỏi tên, quảng cáo hiện lên…) để HS giơ thẻ Nên / Không nên.' },
  // 5. Giải quyết vấn đề
  { mien: 5, title: 'Giải đố trên màn hình', steps: ['Làm trò chơi kéo – thả cô chiếu', 'Sai thì đọc gợi ý rồi thử lại', 'Nói cho bạn nghe cách em tìm ra đáp án'], product: 'Kết quả trò chơi của lớp', note: 'Dùng trang trò chơi trong bài trình chiếu này hoặc ứng dụng học tập của lớp; mời 2–3 HS lên thao tác.' },
  { mien: 5, title: 'Lập trình đường đi', steps: ['Xem bản đồ ô vuông cô chiếu', 'Viết dãy mũi tên ↑ → ↓ ← đưa Milo về đích', 'Cả lớp chạy thử từng bước, sửa nếu sai'], product: 'Dãy lệnh đúng của nhóm', note: 'Hoạt động lập trình không cần máy: vẽ lưới 4×4 trên bảng, HS đọc lệnh, một bạn đi theo. Rèn tư duy máy tính.', mon: ['toan', 'tin-hoc', 'hdtn'] },
  // 6. Ứng dụng trí tuệ nhân tạo
  { mien: 6, title: 'Hỏi AI cùng cô', steps: ['Cô hỏi trợ lý AI một câu về bài “{bai}”', 'Cả lớp đọc câu trả lời, so với điều đã học', 'AI đúng chỗ nào? Sai chỗ nào? Vì sao?'], product: 'Thẻ Đúng / Sai cho câu trả lời của AI', note: 'GV tự thao tác trên máy GV, HS không dùng tài khoản AI. Nhấn mạnh: AI có thể sai — luôn kiểm tra lại với sách và thầy cô.' },
  { mien: 6, title: 'AI vẽ tranh theo lời em', steps: ['Nhóm nghĩ một câu tả bức tranh về bài', 'Cô nhập câu đó vào công cụ vẽ AI', 'So tranh với ý của nhóm, sửa câu tả cho rõ hơn'], product: 'Tranh AI và câu tả của nhóm', note: 'GV thao tác; chọn câu tả an toàn, phù hợp lứa tuổi. HS học cách nói rõ yêu cầu và nhận ra tranh AI có thể vẽ sai.' },
  { mien: 6, title: 'Kiểm tra lời giải của AI', steps: ['Cô cho AI giải một bài toán trong tiết', 'Nhóm kiểm tra từng bước bằng phép tính ngược', 'Kết luận: AI làm đúng hay sai?'], product: 'Lời giải đã được nhóm kiểm tra', note: 'Có thể chọn sẵn một lời giải AI làm sai để HS tìm lỗi. GV thao tác, HS không dùng tài khoản AI.', mon: ['toan'] },
];

/** mã băm nhỏ cho tên bài → chọn miền ổn định (cùng bài luôn ra cùng nhiệm vụ) */
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Chọn nhiệm vụ: mien 1–6 = theo miền giáo viên chọn; không chọn = tự đổi miền theo bài. Ưu tiên nhiệm vụ riêng của môn. */
export function pickNlsTask(title: string, subject?: string, mien?: number): NlsTask & { domain: NlsDomain } {
  const h = hash(title);
  const m = mien && mien >= 1 && mien <= 6 ? mien : (h % 6) + 1;
  const fit = TASKS.filter((t) => t.mien === m && (!t.mon || (subject && t.mon.includes(subject))));
  const own = fit.filter((t) => t.mon);
  const pool = own.length ? own : fit;
  const t = pool[h % pool.length];
  // bỏ "Bài 3:" / "Tuần 8:", tên dài cắt ở ranh giới từ để mỗi bước gọn trong 2 dòng
  const full = title.replace(/^(bài|tuần|chủ đề)\s*\d+\s*[:.]\s*/i, '').trim();
  const bai = full.length <= 26 ? full : full.slice(0, full.lastIndexOf(' ', 26)).replace(/[,;:–-]$/, '').trim() + '…';
  return { ...t, steps: t.steps.map((s) => s.replace('{bai}', bai)), domain: NLS_DOMAINS[m - 1] };
}
