// Nối ma trận theo mạch với CHƯƠNG TRÌNH của đúng khối, đúng kì:
//   - YCCĐ: lấy từ danh mục chương trình (src/lib/curriculum, stage 1 = đầu HK1, 2 = cuối HK1, 3 = HK2);
//   - Phạm vi kiến thức: chủ đề / chủ điểm / unit và bài trong sách (bookLessons) thuộc kì kiểm tra.
// Dòng của mẫu được gắn với nhóm YCCĐ theo tên dòng (bảng LINK); giáo viên chọn lại YCCĐ từng dòng tuỳ ý.
import { TOPICS_BY_GRADE } from '@/lib/curriculum';
import type { SubjectCode } from '@/lib/types';
import { bookLessons, type BookLesson } from './matrix';
import type { SmKind, SmRow, StrandMatrix } from './strand-matrix';

export type CurOutcome = { code: string; text: string };
export type CurTopic = { code: string; title: string; outcomes: CurOutcome[] };

const STAGES: Record<SmKind, number[]> = { gk1: [1], ck1: [1, 2], gk2: [3], ck2: [1, 2, 3], khac: [1, 2, 3] };

/** YCCĐ trong phạm vi kì kiểm tra (bỏ phần nâng cao / mở rộng) */
export function curriculumTopics(subject: SubjectCode, grade: number, kind: SmKind): CurTopic[] {
  const st = STAGES[kind];
  return (TOPICS_BY_GRADE[grade]?.[subject] ?? [])
    .filter((t) => t.isCore !== false && !/\.TD$/.test(t.code))
    .map((t) => ({ code: t.code, title: t.title, outcomes: t.outcomes.filter((o) => o.isCore !== false && st.includes(o.stage)).map((o) => ({ code: o.code, text: o.text })) }))
    .filter((t) => t.outcomes.length > 0);
}

/** Bài trong sách thuộc kì: giữa kì = nửa đầu học kì, cuối kì = cả học kì (cuối năm: học kì II) */
export function scopeLessons(subject: SubjectCode, grade: number, kind: SmKind): BookLesson[] {
  const all = bookLessons(subject, grade).filter((l) => !/nâng cao/i.test(l.unit.title));
  if (kind === 'khac') return all;
  const sem = kind === 'gk1' || kind === 'ck1' ? 1 : 2;
  const list = all.filter((l) => l.semester === sem);
  return kind.startsWith('gk') ? list.slice(0, Math.ceil(list.length / 2)) : list;
}

/** Câu "Phạm vi kiến thức" in dưới tên ma trận */
export function scopeText(subject: SubjectCode, grade: number, kind: SmKind): string {
  const ls = scopeLessons(subject, grade, kind);
  if (!ls.length) return '';
  // Tiếng Anh: kể tên unit; môn khác: chủ đề / chủ điểm + bài (tuần) đầu – cuối
  if (subject === 'tieng-anh') return ls.filter((l) => /^Unit/i.test(l.title)).map((l) => l.title).join('; ') + '.';
  const units = [...new Set(ls.map((l) => l.unit.title.replace(/^Chủ điểm:\s*/i, '')))].filter((u) => !/^Ôn tập$/i.test(u));
  const tag = (l: BookLesson) => (l.ref ?? l.title).match(/^(Tuần|Bài)\s*\d+/i)?.[0] ?? l.ref ?? l.title;
  const a = tag(ls[0]), b = tag(ls[ls.length - 1]);
  const range = a === b ? a : `${a} – ${b}`;
  return `${ls.some((l) => /^Chủ điểm/i.test(l.unit.title)) ? 'Chủ điểm: ' : ''}${units.join('; ')} (${range}).`;
}

/** Tên dòng của mẫu → nhóm YCCĐ: hậu tố mã chủ đề (T4.SO → SO), lọc thêm theo chữ trong YCCĐ */
type Link = { t: string[]; only?: RegExp; not?: RegExp };
const SOLVE = /bài toán|giải/i;
const LINK: [RegExp, Link][] = [
  // Toán
  [/^Số và cấu tạo số/i, { t: ['SO', 'STP', 'PS', 'TS'], not: /cộng|trừ|nhân|chia|bài toán|tính/i }],
  [/^Phép tính/i, { t: ['PT', 'NC', 'BT', 'PS', 'STP', 'TS'], only: /cộng|trừ|nhân|chia|tính|biểu thức/i, not: SOLVE }],
  [/^Giải toán/i, { t: ['PT', 'NC', 'BT', 'PS', 'STP', 'TS'], only: SOLVE }],
  [/^Hình học/i, { t: ['HH'], not: /đo|đồng hồ|giờ|lịch|tiền|đơn vị/i }],
  [/^Đo lường/i, { t: ['DL', 'HH'], only: /đo|giờ|lịch|tiền|đơn vị|khối lượng|dung tích|nhiệt|diện tích|thể tích|chu vi/i }],
  [/^Thống kê/i, { t: ['TK'] }],
  // Tiếng Việt
  [/^Đọc âm, vần|^Bài tập chính tả âm/i, { t: ['AM'] }],
  [/^Đọc tiếng|^Đọc câu/i, { t: ['DOC', 'NN'], only: /đọc|ghép|nghe|nói/i, not: /trả lời|hiểu/i }],
  [/^Hiểu nghĩa|^Đọc đoạn văn ngắn|^Hiểu nội dung bài đọc/i, { t: ['DOC'] }],
  [/^Từ ngữ, câu/i, { t: ['TU', 'CAU'] }],
  [/^Nhìn – viết|^Nghe – viết|^Bài tập chính tả/i, { t: ['CT', 'VIET'], only: /chính tả|viết đúng|chữ|viết hoa|nghe – viết|nhìn – viết|tập chép/i }],
  [/^Bài tập về câu/i, { t: ['VIET', 'CAU'], only: /câu/i }],
  [/^Viết đoạn|^Viết bài văn/i, { t: ['VIET'], only: /viết (đoạn|bài)|kể|tả/i }],
];

/** YCCĐ gợi ý cho một dòng theo tên dòng */
export function suggestOutcomes(topics: CurTopic[], content: string, used?: Set<string>): CurOutcome[] {
  const link = LINK.find(([re]) => re.test(content.trim()))?.[1];
  if (!link) return [];
  const out: CurOutcome[] = [];
  for (const t of topics) {
    if (!link.t.includes(t.code.split('.').pop() ?? '')) continue;
    for (const o of t.outcomes) if (!used?.has(o.code) && (!link.only || link.only.test(o.text)) && (!link.not || !link.not.test(o.text))) out.push(o);
  }
  return out;
}

export const yccdText = (os: CurOutcome[]) => os.map((o) => o.text.trim().replace(/\.$/, '')).join('; ');

/** Gán YCCĐ + phạm vi theo chương trình cho cả ma trận (dòng không khớp chương trình giữ nguyên) */
export function linkCurriculum(m: StrandMatrix): StrandMatrix {
  const subject = m.subject as SubjectCode;
  const topics = curriculumTopics(subject, m.grade, m.kind);
  return {
    ...m,
    scope: scopeText(subject, m.grade, m.kind) || m.scope,
    papers: m.papers.map((p) => {
      const used = new Set<string>(); // mỗi YCCĐ chỉ gán cho một dòng trong một bài kiểm tra
      const link = (r: SmRow): SmRow => {
        const os = suggestOutcomes(topics, r.content, used);
        os.forEach((o) => used.add(o.code));
        if (os.length) return { ...r, yccd: yccdText(os), codes: os.map((o) => o.code) };
        // dòng đã gắn chương trình nhưng kì này không còn YCCĐ nào → để trống, codes = [] để báo giáo viên
        return r.codes ? { ...r, yccd: '', codes: [] } : r;
      };
      return { ...p, strands: p.strands.map((s) => ({ ...s, rows: s.rows.map(link) })) };
    }),
  };
}

/** Dòng đã gắn chương trình mà kì này không có YCCĐ nào */
export function unlinkedRows(m: StrandMatrix): string[] {
  return m.papers.flatMap((p) => p.strands.flatMap((s) => s.rows.filter((r) => r.codes && r.codes.length === 0).map((r) => r.content || s.name)));
}
