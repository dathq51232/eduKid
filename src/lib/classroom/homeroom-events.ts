// Sổ chủ nhiệm: các mốc trong năm học (cuộc thi, ngày lễ, kiểm tra định kỳ) và kế hoạch theo tuần.
// Ngày lễ cố định là ngày thật; MỌI mốc cuộc thi / kiểm tra chỉ là DỰ KIẾN theo nhịp các năm trước —
// thầy cô chỉnh theo thông báo của trường / Phòng. Không phải lịch chính thức của ban tổ chức.

export type EvKind = 'thi' | 'kt' | 'le' | 'khac';
export type Contest = 'tntv' | 'ioe' | 'violympic';
export type Ev = {
  id: string;
  title: string;
  kind: EvKind;
  date: string; // YYYY-MM-DD
  note: string;
  hidden?: boolean;
  /** mốc gợi ý sẵn (giữ để "Khôi phục mốc gợi ý" không thêm trùng) */
  preset?: string;
  /** cuộc thi có lộ trình ôn 4 tuần */
  contest?: Contest;
  /** true = ngày là dự kiến, thầy cô cần chỉnh theo thông báo */
  estimate?: boolean;
};

export const KIND_LABEL: Record<EvKind, string> = { thi: 'Cuộc thi', kt: 'Kiểm tra', le: 'Ngày lễ', khac: 'Việc lớp' };

/** Năm bắt đầu của năm học "2026–2027" → 2026 (sai định dạng thì theo hôm nay). */
export function startYear(year: string, now = new Date()): number {
  const y = Number(/(\d{4})/.exec(year)?.[1]);
  if (y > 2000) return y;
  return now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
}

/** Năm dương lịch của tháng m trong năm học bắt đầu từ y0 (tháng 8–12 → y0, tháng 1–7 → y0 + 1). */
export const yearOfMonth = (m: number, y0: number) => (m >= 8 ? y0 : y0 + 1);

const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const fmtDm = (s: string) => { const d = parseIso(s); return `${d.getDate()}/${d.getMonth() + 1}`; };
export const daysBetween = (a: Date, b: Date) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000);

/** Tết Nguyên đán (mùng 1) các năm gần — ngày thật theo âm lịch. */
const TET: Record<number, string> = { 2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03' };

/**
 * Mốc gợi ý cho năm học bắt đầu từ y0. Ngày cuộc thi đặt giữa khoảng thường diễn ra các năm trước,
 * luôn đánh dấu estimate = true.
 */
export function presetEvents(y0: number): Ev[] {
  const y1 = y0 + 1;
  const d = (y: number, md: string) => `${y}-${md}`;
  const ev = (preset: string, title: string, kind: EvKind, date: string, note: string, extra: Partial<Ev> = {}): Ev =>
    ({ id: `p-${preset}`, preset, title, kind, date, note, ...extra });
  const list: Ev[] = [
    ev('kt-gk1', 'Kiểm tra giữa học kỳ I', 'kt', d(y0, '11-02'), 'Toán, Tiếng Việt (lớp 4–5 thêm môn theo quy định)', { estimate: true }),
    ev('le-2011', 'Ngày Nhà giáo Việt Nam 20/11', 'le', d(y0, '11-20'), 'Thi đua, văn nghệ chào mừng'),
    ev('le-2212', 'Ngày thành lập QĐND 22/12', 'le', d(y0, '12-22'), 'Sinh hoạt dưới cờ, kể chuyện chú bộ đội'),
    ev('kt-ck1', 'Kiểm tra cuối học kỳ I', 'kt', d(y0, '12-28'), 'Ôn tập theo ma trận đề của trường', { estimate: true }),
    ev('tntv-truong', 'Trạng Nguyên Tiếng Việt — vòng cấp trường', 'thi', d(y1, '01-14'), 'Chọn đội tuyển của lớp', { contest: 'tntv', estimate: true }),
    ev('ioe-truong', 'IOE (Tiếng Anh) — vòng cấp trường', 'thi', d(y1, '01-21'), 'Khối 3–5 (tuỳ trường)', { contest: 'ioe', estimate: true }),
    ev('vio-truong', 'Violympic Toán — vòng cấp trường', 'thi', d(y1, '01-28'), 'Đăng ký tài khoản cho các em trước', { contest: 'violympic', estimate: true }),
    ev('le-tet', 'Nghỉ Tết Nguyên đán', 'le', d(y1, TET[y1] ?? '02-01'), 'Dặn dò an toàn dịp Tết, bài ôn nhẹ', { estimate: !TET[y1] }),
    ev('tntv-huyen', 'Trạng Nguyên Tiếng Việt — vòng cấp huyện', 'thi', d(y1, '03-04'), 'Em đạt giải vòng trường', { contest: 'tntv', estimate: true }),
    ev('le-0803', 'Quốc tế Phụ nữ 8/3', 'le', d(y1, '03-08'), 'Làm thiệp tặng mẹ, cô'),
    ev('ioe-huyen', 'IOE (Tiếng Anh) — vòng cấp huyện', 'thi', d(y1, '03-11'), '', { contest: 'ioe', estimate: true }),
    ev('kt-gk2', 'Kiểm tra giữa học kỳ II', 'kt', d(y1, '03-16'), '', { estimate: true }),
    ev('le-2603', 'Thành lập Đoàn TNCS Hồ Chí Minh 26/3', 'le', d(y1, '03-26'), 'Sinh hoạt Sao Nhi đồng / Đội'),
    ev('le-2104', 'Ngày Sách và Văn hoá đọc 21/4', 'le', d(y1, '04-21'), 'Góc đọc của lớp, đổi sách'),
    ev('le-3004', 'Nghỉ lễ 30/4 – 1/5', 'le', d(y1, '04-30'), ''),
    ev('kt-ck2', 'Kiểm tra cuối năm học', 'kt', d(y1, '05-12'), 'Nhận xét học bạ sau kiểm tra', { estimate: true }),
    ev('le-1905', 'Ngày sinh Bác Hồ 19/5', 'le', d(y1, '05-19'), ''),
  ];
  return list.sort((a, b) => a.date.localeCompare(b.date));
}

/** Lộ trình ôn 4 tuần trước vòng thi: [4 tuần trước, 3, 2, tuần thi]. */
export const ROUTE: Record<Contest, string[]> = {
  tntv: [
    'Từ vựng – chính tả: c/k, g/gh, ng/ngh, s/x, ch/tr, dấu hỏi – ngã',
    'Câu đố, thành ngữ – tục ngữ, từ ghép – từ láy',
    'Sắp xếp từ thành câu, so sánh – nhân hoá, đọc hiểu đoạn ngắn',
    'Làm đề thử bấm giờ, xem lại câu sai, dặn dò ngày thi',
  ],
  ioe: [
    'Từ vựng theo chủ đề đã học (gia đình, trường lớp, màu sắc…)',
    'Nghe – chọn tranh, điền chữ cái còn thiếu',
    'Mẫu câu, sắp xếp từ thành câu, đọc hiểu ngắn',
    'Làm đề thử bấm giờ, luyện thao tác trên máy',
  ],
  violympic: [
    'Tính nhanh, so sánh số trong phạm vi đã học',
    'Bài toán có lời văn, tìm số còn thiếu',
    'Hình học, quy luật dãy số, toán tư duy',
    'Làm đề thử bấm giờ, luyện thao tác trên máy',
  ],
};

export type Tool = { label: string; href: string };
/** Nút dẫn sang công cụ ôn sẵn có trong app. */
export function toolsFor(e: Ev, classId: string, grade: number): Tool[] {
  const g = Math.min(5, Math.max(1, grade || 1));
  const room = { label: 'Phòng thi lớp', href: `/giao-vien/lop/${classId}/phong-thi` };
  const assign = { label: 'Giao bài', href: `/giao-vien/lop/${classId}/giao-bai` };
  if (e.contest === 'tntv') return [{ label: 'Nâng cao Tiếng Việt', href: `/chon-bai?subject=tieng-viet&grade=${g}&nc=1` }, room, assign];
  if (e.contest === 'ioe') return [{ label: 'Nâng cao Tiếng Anh', href: `/chon-bai?subject=tieng-anh&grade=${g}&nc=1` }, { label: 'Tiếng Anh của lớp', href: `/giao-vien/lop/${classId}/tieng-anh` }, room];
  if (e.contest === 'violympic') return [{ label: 'Nâng cao Toán', href: `/chon-bai?subject=toan&grade=${g}&nc=1` }, room, assign];
  if (e.kind === 'kt') return [{ label: 'Đề kiểm tra', href: `/giao-vien/lop/${classId}/de-kiem-tra` }, assign];
  return [];
}

/** Tuần ôn hiện tại của cuộc thi: 0–3 (đang trong lộ trình), -1 (chưa tới), 4 (đã qua). */
export function routeWeek(e: Ev, now: Date): number {
  const left = daysBetween(now, parseIso(e.date));
  if (left < 0) return 4;
  if (left >= 28) return -1;
  return 3 - Math.floor(left / 7);
}

export type Week = { n: number; from: Date; to: Date; key: string };
/** Các tuần (thứ Hai → Chủ nhật) có ngày thuộc tháng m — đánh số Tuần 1, 2, … trong tháng. */
export function weeksOfMonth(m: number, y: number): Week[] {
  const first = new Date(y, m - 1, 1);
  const last = new Date(y, m, 0);
  const start = new Date(first);
  start.setDate(first.getDate() - ((first.getDay() + 6) % 7)); // lùi về thứ Hai
  const out: Week[] = [];
  for (let d = start, n = 1; d <= last; n++) {
    const to = new Date(d); to.setDate(d.getDate() + 6);
    out.push({ n, from: new Date(d), to, key: `${m}.${n}` });
    d = new Date(d); d.setDate(d.getDate() + 7);
  }
  return out;
}

/** Gợi ý nội dung tuần: việc chuẩn bị cho các mốc rơi vào hoặc ngay sau tuần đó. */
export function weekHint(w: Week, events: Ev[]): string {
  const lines: string[] = [];
  for (const e of events) {
    if (e.hidden) continue;
    const d = parseIso(e.date);
    const left = daysBetween(w.from, d);
    if (d >= w.from && d <= w.to) lines.push(`Chuẩn bị: ${e.title}`);
    else if (e.contest && left > 0 && left < 28) lines.push(`Ôn ${e.title.split(' — ')[0]}: ${ROUTE[e.contest][3 - Math.floor(left / 7)] ?? ''}`);
  }
  return lines.join('\n');
}
