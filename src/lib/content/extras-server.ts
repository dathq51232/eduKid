import 'server-only';
import { createAdminClient, hasServiceRole } from '../supabase/admin';
import { buildExtras, type AppLessonRow, type AppQuestionRow, type AppTopicRow } from './extras';
import { registerExtras } from './store';

// MÁY CHỦ nạp câu / chuyên đề quản trị soạn thêm ĐÃ XUẤT BẢN (app_questions, app_topics — 0088) trước khi chấm bài.
// Trước đây chỉ trình duyệt nạp phần này → câu soạn thêm có mã <bài>-q<n> mà máy chủ không biết → /api/tien-do trả
// "question_not_in_lesson" và KHÔNG LƯU cả bài làm. Dựng bằng cùng hàm buildExtras, cùng thứ tự created_at → mã câu trùng.
// Lưu tạm 5 phút; lỗi mạng / chưa cấu hình thì giữ bản cũ (hoặc chỉ có câu soạn sẵn như trước).
const TTL = 5 * 60_000;
let loadedAt = 0;
let pending: Promise<void> | null = null;

async function refresh() {
  const sb = createAdminClient();
  const [qs, ts, ls] = await Promise.all([
    sb.from('app_questions').select('*').eq('status', 'published').order('created_at').limit(20000),
    sb.from('app_topics').select('*').eq('status', 'published').order('created_at'),
    sb.from('app_lessons').select('*').eq('status', 'published').order('created_at'),
  ]);
  if (qs.error || ts.error) return; // giữ bản cũ
  const qRows = (qs.data ?? []) as AppQuestionRow[];
  const tRows = (ts.data ?? []) as AppTopicRow[];
  const lRows = (ls.error ? [] : ls.data ?? []) as AppLessonRow[]; // chưa chạy 0094 → coi như chưa có bài mới
  for (const g of [1, 2, 3, 4, 5]) {
    const x = buildExtras(qRows.filter((r) => r.grade === g), tRows.filter((t) => t.grade === g), lRows.filter((l) => l.grade === g));
    registerExtras(g, x.lessons, x.questions, x.after);
  }
  loadedAt = Date.now();
}

/** Đảm bảo máy chủ có câu soạn thêm mới (≤ 5 phút) — gọi trước gradeLessonSubmission */
export async function ensureServerExtras(): Promise<void> {
  if (!hasServiceRole() || Date.now() - loadedAt < TTL) return;
  pending ??= refresh().catch(() => undefined).finally(() => { pending = null; });
  await pending;
}
