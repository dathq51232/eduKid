// "Mẫu câu" để gom kết quả làm bài (scripts/phan-bien-du-lieu.ts) và để ẩn mẫu nghi sai (data/an-mau.json):
// bài · cấp · dạng · đề bỏ số (số đổi theo seed, khung câu giữ nguyên). Câu gộp / đổi vỏ có đề chung nên lấy thêm dòng đầu.
import BLOCKED from './data/an-mau.json';

type PatternInput = { type: string; level: number; prompt: string; statements?: string[]; left?: string[] };

const norm = (s: string) => s.normalize('NFC').replace(/\d[\d\s  .,/]*/g, '#').replace(/\s+/g, ' ').trim();

/** bookLessonId: mã bài sách (bỏ tiền tố "lt-" của bài luyện tập) */
export function patternOf(bookLessonId: string, q: PatternInput): string {
  const first = (q.statements ?? q.left ?? [])[0] ?? '';
  const type = q.type === 'pair_grid' ? 'matching' : q.type; // mảnh ghép = nối đổi giao diện
  return `${bookLessonId}|L${q.level}|${type}|${norm(`${q.prompt} ${first}`).slice(0, 120)}`;
}

const BLOCK = new Set(BLOCKED as string[]);
/** Mẫu đã bị ẩn vì dữ liệu bài làm cho thấy nghi sai đáp án (chờ sửa mã) */
export const isBlocked = (bookLessonId: string, q: PatternInput) => BLOCK.size > 0 && BLOCK.has(patternOf(bookLessonId, q));
