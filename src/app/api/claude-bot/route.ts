import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createAdminClient, hasServiceRole } from '@/lib/supabase/admin';
import { blocking, parseSoan, toRow } from '@/lib/admin/soan-cau';
import type { SubjectCode } from '@/lib/types';

// Cổng cho lịch Claude Code chạy trên PC quản trị (scripts/claude-bot.ts) — migration 0089.
// Xác thực bằng CLAUDE_BOT_TOKEN (≥ 32 kí tự, chỉ đặt ở máy chủ + .env.local của PC quản trị).
// Trợ lý chỉ được: đọc việc, đổi trạng thái việc, đọc số liệu TỔNG HỢP, nộp bản nháp / câu hỏi NHÁP.
// Không có đường nào để xuất bản câu hay sửa / xoá dữ liệu khác — việc đó quản trị làm ở /quan-tri/tro-ly-claude.

export const dynamic = 'force-dynamic';

const MAX_DRAFTS_PER_DAY = 30;
const MAX_QUESTIONS = 40;
const DRAFT_KINDS = ['bao-cao', 'ke-hoach', 'bai-viet', 'video', 'khac'] as const;
const LESSON_RE = /^[a-z0-9-]{3,80}$/;
const UUID_RE = /^[0-9a-f-]{36}$/i;

function authorized(req: Request): boolean {
  const want = process.env.CLAUDE_BOT_TOKEN ?? '';
  if (want.length < 32) return false;
  const got = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const a = createHash('sha256').update(got).digest();
  const b = createHash('sha256').update(want).digest();
  return timingSafeEqual(a, b);
}

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
// Lỗi DB: ghi log ở máy chủ, chỉ trả thông báo chung (giới hạn của trigger 0089 trả 429 kèm lời rõ)
const CAP: Record<string, string> = {
  claude_cap_drafts: 'Đã đủ 30 bản nháp trong 24 giờ.',
  claude_cap_questions: 'Đã đủ 200 câu nháp trong 24 giờ.',
  claude_cap_lesson: 'Bài này đã có 3 lô câu chờ duyệt — chờ quản trị duyệt rồi nộp tiếp.',
};
function dbErr(e: { message?: string } | null | undefined) {
  const m = e?.message ?? '';
  const cap = Object.keys(CAP).find((k) => m.includes(k));
  if (cap) return bad(CAP[cap], 429);
  console.error('[claude-bot]', m);
  return bad('Lỗi cơ sở dữ liệu — xem log máy chủ.', 500);
}
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isSubject = (s: unknown): s is SubjectCode => s === 'toan' || s === 'tieng-viet' || s === 'tieng-anh';

export async function POST(req: Request) {
  if (!authorized(req)) return bad('Sai hoặc thiếu CLAUDE_BOT_TOKEN.', 401);
  if (!hasServiceRole()) return bad('Máy chủ thiếu SUPABASE_SERVICE_ROLE_KEY.', 503);
  let body: Record<string, unknown>;
  try { body = (await req.json()) as Record<string, unknown>; } catch { return bad('Thân yêu cầu không phải JSON.'); }
  const sb = createAdminClient();
  const taskId = typeof body.taskId === 'string' && UUID_RE.test(body.taskId) ? body.taskId : null;

  // Giới hạn số bản nháp mỗi ngày (chặn vòng lặp chạy hỏng)
  const underCap = async () => {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count } = await sb.from('claude_drafts').select('id', { count: 'exact', head: true }).gte('created_at', since);
    return (count ?? 0) < MAX_DRAFTS_PER_DAY;
  };

  switch (body.action) {
    case 'viec': {
      const { data, error } = await sb.from('claude_tasks')
        .select('id, kind, lesson_id, lesson_title, subject, grade, count, note, created_at')
        .eq('status', 'cho').order('created_at').limit(5);
      if (error) return dbErr(error);
      return NextResponse.json({ tasks: data ?? [] });
    }
    case 'bat-dau':
    case 'xong': {
      if (!taskId) return bad('Thiếu taskId.');
      const patch = body.action === 'bat-dau'
        ? { status: 'dang-lam', picked_at: new Date().toISOString() }
        : { status: body.ok === false ? 'loi' : 'xong', result_note: str(body.note, 1000), done_at: new Date().toISOString() };
      const { error } = await sb.from('claude_tasks').update(patch).eq('id', taskId).in('status', ['cho', 'dang-lam']);
      if (error) return dbErr(error);
      return NextResponse.json({ ok: true });
    }
    case 'so-lieu': {
      const days = Math.max(1, Math.min(60, Number(body.days) || 7));
      const { data, error } = await sb.rpc('claude_bot_stats', { p_days: days });
      if (error) return dbErr(error);
      return NextResponse.json({ stats: data });
    }
    case 'cau-da-co': {
      const lessonId = str(body.lessonId, 80);
      if (!LESSON_RE.test(lessonId)) return bad('Mã bài không hợp lệ.');
      const { data } = await sb.from('app_questions').select('prompt, level, type, status').eq('lesson_id', lessonId).neq('status', 'hidden').limit(500);
      return NextResponse.json({ questions: data ?? [] });
    }
    case 'nop-cau': {
      const lessonId = str(body.lessonId, 80);
      const grade = Number(body.grade);
      if (!LESSON_RE.test(lessonId) || !isSubject(body.subject) || !(grade >= 1 && grade <= 5)) return bad('Thiếu / sai lessonId, subject, grade.');
      const text = str(body.text, 60000);
      if (!text) return bad('Thiếu nội dung câu hỏi (text).');
      if (!(await underCap())) return bad(`Đã đủ ${MAX_DRAFTS_PER_DAY} bản nháp trong 24 giờ.`, 429);
      const outcomes = Array.isArray(body.outcomes) ? body.outcomes.filter((o): o is string => typeof o === 'string').slice(0, 20) : [];
      const { data: have } = await sb.from('app_questions').select('prompt').eq('lesson_id', lessonId).limit(2000);
      // Máy chủ tự kiểm lại bằng đúng bộ máy của trang Soạn câu — không tin kết quả kiểm ở PC
      const drafts = parseSoan(text.split(/\r?\n/), body.subject, grade, (have ?? []).map((h) => h.prompt as string));
      const ok = drafts.filter((d) => !blocking(d)).slice(0, MAX_QUESTIONS);
      const rejected = drafts.filter((d) => blocking(d)).map((d) => ({ n: d.n, issues: d.issues }));
      if (!ok.length) return NextResponse.json({ error: 'Không có câu nào qua máy kiểm.', rejected }, { status: 422 });
      const title = str(body.title, 120) || lessonId;
      const warn = ok.filter((d) => d.issues.length).map((d) => `- Câu ${d.n}: ${d.issues.join('; ')}`);
      const summary = [`${ok.length} câu mới cho bài ${title} (${lessonId}).`, str(body.note, 2000), warn.length ? `Lưu ý của máy kiểm:\n${warn.join('\n')}` : '']
        .filter(Boolean).join('\n\n');
      const { data: draft, error: e1 } = await sb.from('claude_drafts')
        .insert({ kind: 'cau-hoi', title: `Câu hỏi mới — ${title}`.slice(0, 160), body: summary, lesson_id: lessonId, question_count: ok.length, task_id: taskId })
        .select('id').single();
      if (e1 || !draft) return dbErr(e1);
      const rows = ok.map((d) => toRow(d, { lessonId, subject: body.subject as SubjectCode, grade, outcomes }, `claude:${draft.id}`, 'draft'));
      const { error: e2 } = await sb.from('app_questions').insert(rows);
      if (e2) {
        await sb.from('claude_drafts').delete().eq('id', draft.id);
        return dbErr(e2);
      }
      return NextResponse.json({ ok: true, draftId: draft.id, saved: ok.length, rejected });
    }
    case 'nop-ban': {
      const kind = DRAFT_KINDS.find((k) => k === body.kind);
      const title = str(body.title, 160);
      const text = str(body.body, 60000);
      if (!kind || !title || !text) return bad('Thiếu kind / title / body.');
      if (!(await underCap())) return bad(`Đã đủ ${MAX_DRAFTS_PER_DAY} bản nháp trong 24 giờ.`, 429);
      const { data, error } = await sb.from('claude_drafts').insert({ kind, title, body: text, task_id: taskId }).select('id').single();
      if (error) return dbErr(error);
      return NextResponse.json({ ok: true, draftId: data.id });
    }
    default:
      return bad('action phải là: viec, bat-dau, xong, so-lieu, cau-da-co, nop-cau, nop-ban.');
  }
}
