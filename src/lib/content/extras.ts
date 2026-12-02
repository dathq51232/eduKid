// CÂU & CHUYÊN ĐỀ QUẢN TRỊ SOẠN THÊM (migration 0088: app_questions, app_topics).
// Trang học (chọn bài, làm bài) nạp phần đã xuất bản của từng khối ngay sau khi nạp bài soạn sẵn của khối đó
// (src/lib/grade-loader.ts) — câu được nối vào cuối bài như câu soạn sẵn, chuyên đề mới hiện ở tab Nâng cao.
// Không có mạng / chưa chạy migration: bỏ qua, app vẫn chạy bằng bài soạn sẵn.
import type { Figure } from '../figures';
import type { AnswerKey, SubjectCode } from '../types';
import { ADV_BOOK, advId } from './knowledge-nc';
import type { ContentLesson, ContentQuestion, Level, Scope } from './types';

export type AppQuestionRow = {
  id: string; lesson_id: string; subject: SubjectCode; grade: number; level: number; type: ContentQuestion['type'];
  prompt: string; options: string[]; left_items: string[] | null; key: AnswerKey; explanation: string; solution: string | null;
  outcome: string; status: 'draft' | 'published' | 'hidden'; source: string; created_at: string;
  /** ảnh minh hoạ (migration 0093) — chỉ kind 'image', kiểm safeImageSrc khi vẽ */
  figure?: Figure | null;
};
export type AppTopicRow = {
  id: string; subject: SubjectCode; grade: number; slug: string; name: string; description: string;
  status: 'draft' | 'published' | 'archived'; created_at: string; updated_at: string;
};

export type AppLessonRow = {
  id: string; lesson_id: string; subject: SubjectCode; grade: number; semester: number; book: string; ref: string; title: string;
  description: string; topic_code: string; after_lesson: string | null; status: 'draft' | 'published' | 'archived'; created_at: string; updated_at: string;
};

/** Học sinh chỉ thấy bài / chuyên đề mới khi có ≥ 8 câu đã xuất bản phủ đủ L1–L5 */
export const READY_MIN = 8;
export function isReady(qs: { level: number }[]): boolean {
  return qs.length >= READY_MIN && [1, 2, 3, 4, 5].every((l) => qs.some((q) => q.level === l));
}
const DEFAULT_BOOK: Record<SubjectCode, string> = { toan: 'Kết nối tri thức', 'tieng-viet': 'Kết nối tri thức', 'tieng-anh': 'Global Success' };
/** Mã bài mới theo sách: <toan|tv|ta><lớp>-moi-<slug> */
export const newLessonId = (subject: SubjectCode, grade: number, slug: string) => `${subject === 'toan' ? 'toan' : subject === 'tieng-viet' ? 'tv' : 'ta'}${grade}-moi-${slug}`;

/** Mã bài của chuyên đề quản trị tạo: nc<lớp>-x-<slug> (vẫn khớp /^nc[1-5]-/ nên dùng 3 mức Khởi động / Nâng cao / Đỉnh cao) */
export const topicLessonId = (grade: number, slug: string) => advId(grade, `x-${slug}`);
const LETTER: Record<SubjectCode, string> = { toan: 'T', 'tieng-viet': 'V', 'tieng-anh': 'A' };
const TITLE: Record<SubjectCode, string> = { toan: 'Chuyên đề nâng cao · Tư duy', 'tieng-viet': 'Chuyên đề nâng cao · Tiếng Việt', 'tieng-anh': 'Chuyên đề nâng cao · Tiếng Anh' };
const scopeOf = (s: SubjectCode, g: number): Scope =>
  s === 'tieng-viet' ? (g === 1 ? { kind: 'viet', lessonNo: 90 } : { kind: 'viet2', grade: g as 2 | 3 | 4 | 5 })
    : s === 'tieng-anh' ? { kind: 'english', unit: 20 }
    : { kind: 'math2', maxNumber: 999999999, ops: ['+', '-', '×', ':'], carry: true };

export function toContentQuestion(r: AppQuestionRow): ContentQuestion {
  return {
    type: r.type, prompt: r.prompt, options: r.options ?? [], ...(r.left_items?.length ? { left: r.left_items } : {}),
    key: r.key, explanation: r.explanation, ...(r.solution ? { solution: r.solution } : {}),
    level: Math.min(5, Math.max(1, r.level)) as Level, outcome: r.outcome, form: 'QT.SOAN', extra: true,
    ...(r.figure?.kind === 'image' ? { figure: r.figure } : {}),
  };
}

export function topicLesson(t: AppTopicRow, questions: ContentQuestion[]): ContentLesson {
  return {
    id: topicLessonId(t.grade, t.slug), subject: t.subject, grade: t.grade as ContentLesson['grade'], semester: 2, book: ADV_BOOK,
    ref: 'Chuyên đề mới', unit: { code: `NC.${LETTER[t.subject]}${t.grade}`, title: TITLE[t.subject] },
    topicCode: t.subject === 'toan' ? `T${t.grade}.TD` : t.subject === 'tieng-viet' ? `V${t.grade}.TU` : `A${t.grade}.LANG`,
    title: t.name, description: t.description, scope: scopeOf(t.subject, t.grade), questions,
  };
}

export type Extras = { lessons: ContentLesson[]; questions: Map<string, ContentQuestion[]>; after?: Map<string, string> };

function bookLesson(r: AppLessonRow, questions: ContentQuestion[]): ContentLesson {
  return {
    id: r.lesson_id, subject: r.subject, grade: r.grade as ContentLesson['grade'], semester: r.semester === 2 ? 2 : 1, book: r.book || DEFAULT_BOOK[r.subject],
    ref: r.ref || 'Bài mới', unit: { code: r.topic_code || 'MOI', title: r.title }, topicCode: r.topic_code, title: r.title,
    description: r.description, scope: scopeOf(r.subject, r.grade), kind: 'book', questions,
  };
}

/**
 * Dựng câu / chuyên đề soạn thêm từ các dòng ĐÃ XUẤT BẢN của MỘT khối, câu theo thứ tự created_at.
 * Dùng chung cho trình duyệt (fetchExtras) và máy chủ (extras-server.ts) để mã câu (<bài>-q<n>) ở hai nơi trùng nhau khi chấm.
 */
export function buildExtras(qRows: AppQuestionRow[], tRows: AppTopicRow[], lRows: AppLessonRow[] = []): Extras {
  const map = new Map<string, ContentQuestion[]>();
  for (const r of qRows) map.set(r.lesson_id, [...(map.get(r.lesson_id) ?? []), toContentQuestion(r)]);
  // Chuyên đề mới + bài mới theo sách: chỉ hiện khi đủ câu L1–L5 (isReady)
  const topics = tRows.map((t) => topicLesson(t, map.get(topicLessonId(t.grade, t.slug)) ?? [])).filter((l) => isReady(l.questions));
  const books = lRows.map((r) => bookLesson(r, map.get(r.lesson_id) ?? [])).filter((l) => isReady(l.questions));
  const after = new Map(lRows.filter((r) => r.after_lesson).map((r) => [r.lesson_id, r.after_lesson as string]));
  // câu của bài / chuyên đề mới (kể cả chưa đủ điều kiện) không nối vào bài nào khác
  for (const t of tRows) map.delete(topicLessonId(t.grade, t.slug));
  for (const r of lRows) map.delete(r.lesson_id);
  return { lessons: [...topics, ...books], questions: map, after };
}

/** Đọc phần đã xuất bản của khối (trình duyệt, khoá công khai). Lỗi / chậm quá 4 giây → rỗng. */
export async function fetchExtras(grade: number): Promise<Extras> {
  const empty = { lessons: [], questions: new Map<string, ContentQuestion[]>() };
  if (typeof window === 'undefined') return empty;
  try {
    const { createClient } = await import('../supabase/client');
    const sb = createClient();
    const timeout = new Promise<null>((ok) => setTimeout(() => ok(null), 4000));
    const res = await Promise.race([
      Promise.all([
        sb.from('app_questions').select('*').eq('grade', grade).eq('status', 'published').order('created_at').limit(5000),
        sb.from('app_topics').select('*').eq('grade', grade).eq('status', 'published').order('created_at'),
        sb.from('app_lessons').select('*').eq('grade', grade).eq('status', 'published').order('created_at'),
      ]),
      timeout,
    ]);
    if (!res) return empty;
    const [qs, ts, ls] = res;
    return buildExtras((qs.data ?? []) as AppQuestionRow[], (ts.data ?? []) as AppTopicRow[], (ls.error ? [] : ls.data ?? []) as AppLessonRow[]);
  } catch {
    return empty;
  }
}
