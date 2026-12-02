// Kho bài soạn sẵn đang có trên máy: trang học của học sinh nạp TỪNG KHỐI khi cần (src/lib/grade-loader.ts) để đỡ phải
// tải cả 5 khối (hơn 1 MB mã) mỗi lần mở trang; máy chủ / trang giáo viên nạp đủ 5 khối qua src/lib/content/index.ts.
import type { ContentLesson, ContentQuestion } from './types';

/** Các bài đã nạp, giữ đúng thứ tự trong từng khối */
export const CONTENT_LIVE: ContentLesson[] = [];
const loaded = new Set<number>();
let version = 0;

export function registerContent(grade: number, list: ContentLesson[]) {
  if (loaded.has(grade)) return;
  loaded.add(grade);
  CONTENT_LIVE.push(...list);
  version++;
}
export const contentVersion = () => version;

/**
 * Câu / chuyên đề quản trị soạn thêm (đã xuất bản) của một khối: nối câu vào cuối bài có sẵn, thêm bài chuyên đề mới.
 * Gọi SAU registerContent của khối đó. Gọi lại thì THAY phần soạn thêm cũ của khối (máy chủ làm mới định kỳ — extras-server.ts).
 */
const extraLessonIds = new Map<number, Set<string>>();
export function registerExtras(grade: number, lessons: ContentLesson[], questions: Map<string, ContentQuestion[]>, after?: Map<string, string>) {
  // Bỏ chuyên đề soạn thêm lần trước của khối
  const old = extraLessonIds.get(grade);
  if (old?.size) for (let i = CONTENT_LIVE.length - 1; i >= 0; i--) if (old.has(CONTENT_LIVE[i].id)) CONTENT_LIVE.splice(i, 1);
  const added = lessons.filter((l) => !CONTENT_LIVE.some((x) => x.id === l.id));
  for (const l of added) {
    // Bài mới theo sách: đặt ngay sau bài tổ chọn (giữ thứ tự danh sách bài của học sinh); không có thì cuối
    const prev = after?.get(l.id);
    const at = prev ? CONTENT_LIVE.findIndex((x) => x.id === prev) : -1;
    if (at >= 0) CONTENT_LIVE.splice(at + 1, 0, l); else CONTENT_LIVE.push(l);
  }
  extraLessonIds.set(grade, new Set(added.map((l) => l.id)));
  // Câu soạn thêm: luôn dựng lại từ đầu (câu gốc + câu mới), kể cả bài không còn câu soạn thêm
  const fresh = new Set(added.map((l) => l.id));
  for (const l of CONTENT_LIVE) {
    if (l.grade !== grade || fresh.has(l.id)) continue; // bài / chuyên đề vừa thêm đã mang sẵn câu của nó
    const add = questions.get(l.id) ?? [];
    if (add.length || l.questions.some((q) => q.extra)) l.questions = [...l.questions.filter((q) => !q.extra), ...add];
  }
  version++;
}
export const isContentLoaded = (grade: number) => loaded.has(grade);
