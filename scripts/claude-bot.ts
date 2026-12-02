// Công cụ dòng lệnh cho lịch Claude Code chạy trên PC quản trị (Trợ lý Claude — migration 0089, /api/claude-bot).
// Đọc CLAUDE_BOT_URL (vd. https://educhainkids.com) và CLAUDE_BOT_TOKEN từ .env.local.
// Chạy: npx tsx scripts/claude-bot.ts <lệnh> …
//   viec                                   việc quản trị đang giao (chưa làm)
//   bat-dau <taskId>                       đánh dấu đang làm
//   xong <taskId> <ok|loi> "<ghi chú>"     báo xong / lỗi
//   so-lieu [số ngày=7]                    số liệu tổng hợp (UTM, lượt xem, học phí) — JSON
//   chon-bai [lớp] [môn]                   gợi ý bài soạn tay đang mỏng câu / thiếu L4–L5
//   de-bai <lessonId> [số câu=12]          in đề bài (prompt) soạn câu cho bài, đúng định dạng trang Soạn câu
//   kiem <lessonId> <file.txt>             máy kiểm câu đã soạn (như trang Soạn câu); thoát 1 nếu có câu bị chặn
//   nop-cau <lessonId> <file.txt> [taskId] nộp câu NHÁP cho quản trị duyệt
//   nop-ban <kind> "<tiêu đề>" <file.md> [taskId]   nộp bản nháp marketing (kind: bao-cao|ke-hoach|bai-viet|video|khac)
import { readFileSync, existsSync } from 'node:fs';
import { CONTENT } from '../src/lib/content';
import { blocking, buildPrompt, parseSoan, SOAN_TYPES, TYPE_TAG, targetOf, type SoanMatrix, type SoanType } from '../src/lib/admin/soan-cau';
import type { ContentLesson } from '../src/lib/content/types';
import type { Level } from '../src/lib/levels';

function env(name: string): string {
  if (process.env[name]) return process.env[name] as string;
  for (const f of ['.env.local', '.env']) {
    if (!existsSync(f)) continue;
    const m = readFileSync(f, 'utf8').match(new RegExp(`^${name}\\s*=\\s*"?([^"\\r\\n]*)"?`, 'm'));
    if (m) return m[1].trim();
  }
  return '';
}

async function call(action: string, data: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
  const url = env('CLAUDE_BOT_URL').replace(/\/$/, '');
  const token = env('CLAUDE_BOT_TOKEN');
  if (!url || !token) die('Thiếu CLAUDE_BOT_URL hoặc CLAUDE_BOT_TOKEN trong .env.local.');
  const res = await fetch(`${url}/api/claude-bot`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ action, ...data }), signal: AbortSignal.timeout(60_000),
  });
  const json = (await res.json().catch(() => ({ error: `HTTP ${res.status}` }))) as Record<string, unknown>;
  if (!res.ok) { console.error(JSON.stringify(json, null, 2)); die(`Lỗi ${res.status}: ${String(json.error ?? '')}`); }
  return json;
}

function die(msg: string): never { console.error(`✗ ${msg}`); process.exit(1); }
const out = (v: unknown) => console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 2));

function lessonOf(id: string | undefined): ContentLesson {
  const l = CONTENT.find((x) => x.id === id);
  if (!l) die(`Không thấy bài "${id}" trong src/lib/content.`);
  return l;
}

/** Ma trận mặc định: n câu rải L1–L5 (≈ 20/25/25/18/12 %), xoay vòng các dạng bài đang dùng */
function defaultMatrix(l: ContentLesson, n: number): SoanMatrix {
  const used = SOAN_TYPES.filter((t) => l.questions.some((q) => q.type === t));
  const types: SoanType[] = used.length >= 2 ? used : ['single_choice', 'fill_blank', 'true_false', 'multiple_choice'];
  const share = [0.2, 0.25, 0.25, 0.18, 0.12];
  const perLevel = share.map((s) => Math.max(1, Math.round(n * s)));
  while (perLevel.reduce((a, b) => a + b, 0) > n) perLevel[perLevel.indexOf(Math.max(...perLevel))]--;
  while (perLevel.reduce((a, b) => a + b, 0) < n) perLevel[2]++;
  const m = Object.fromEntries(SOAN_TYPES.map((t) => [t, { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }])) as SoanMatrix;
  let k = 0;
  perLevel.forEach((cnt, i) => { for (let j = 0; j < cnt; j++) m[types[k++ % types.length]][(i + 1) as Level]++; });
  return m;
}

async function existingPrompts(l: ContentLesson): Promise<string[]> {
  const own = l.questions.map((q) => q.prompt);
  if (!env('CLAUDE_BOT_URL') || !env('CLAUDE_BOT_TOKEN')) {
    console.error('! Chưa có CLAUDE_BOT_URL / CLAUDE_BOT_TOKEN — chỉ so trùng với câu soạn sẵn trong mã.');
    return own;
  }
  const r = await call('cau-da-co', { lessonId: l.id });
  return [...own, ...((r.questions as { prompt: string }[]) ?? []).map((q) => q.prompt)];
}

async function main() {
  const [cmd, a, b, c, d] = process.argv.slice(2);
  switch (cmd) {
    case 'viec': return out(await call('viec'));
    case 'bat-dau': return out(await call('bat-dau', { taskId: a }));
    case 'xong': return out(await call('xong', { taskId: a, ok: b !== 'loi', note: c ?? '' }));
    case 'so-lieu': return out(await call('so-lieu', { days: Number(a) || 7 }));
    case 'chon-bai': {
      const grade = Number(a) || 0;
      const rows = CONTENT
        .filter((l) => l.kind !== 'review' && (!grade || l.grade === grade) && (!b || l.subject === b) && !/^nc\d-x-/.test(l.id))
        .map((l) => {
          const per = [1, 2, 3, 4, 5].map((lv) => l.questions.filter((q) => q.level === lv).length);
          const types = new Set(l.questions.map((q) => q.type)).size;
          return { id: l.id, title: l.title, grade: l.grade, subject: l.subject, total: l.questions.length, L: per.join('/'), types, score: l.questions.length + per[3] * 2 + per[4] * 3 + types };
        })
        .sort((x, y) => x.score - y.score).slice(0, 15);
      return out(rows);
    }
    case 'de-bai': {
      const l = lessonOf(a);
      const m = defaultMatrix(l, Math.max(4, Math.min(40, Number(b) || 12)));
      const prompts = await existingPrompts(l);
      out(buildPrompt(targetOf(l), m));
      out(`\n## Câu đã có (${prompts.length}) — KHÔNG soạn trùng\n${prompts.slice(0, 80).map((p) => `- ${p.replace(/\s+/g, ' ').slice(0, 140)}`).join('\n')}`);
      return;
    }
    case 'kiem':
    case 'nop-cau': {
      const l = lessonOf(a);
      if (!b || !existsSync(b)) die(`Không thấy file ${b}.`);
      const text = readFileSync(b, 'utf8');
      const drafts = parseSoan(text.split(/\r?\n/), l.subject, l.grade, await existingPrompts(l));
      if (!drafts.length) die('Không đọc được câu nào — mỗi câu phải bắt đầu bằng "Câu 1. [L2] [Chọn 1]".');
      const blocked = drafts.filter(blocking);
      for (const x of drafts) {
        const mark = blocking(x) ? '✗' : x.issues.length ? '!' : '✓';
        console.log(`${mark} Câu ${x.n} [L${x.level}] [${TYPE_TAG[x.type]}] ${x.prompt.replace(/\s+/g, ' ').slice(0, 70)}${x.issues.length ? `\n    → ${x.issues.join('\n    → ')}` : ''}`);
      }
      console.log(`\n${drafts.length - blocked.length}/${drafts.length} câu qua máy kiểm.`);
      if (cmd === 'kiem') { if (blocked.length) process.exit(1); return; }
      const t = targetOf(l);
      return out(await call('nop-cau', { lessonId: l.id, subject: l.subject, grade: l.grade, outcomes: t.outcomes, title: l.title, text, taskId: c }));
    }
    case 'nop-ban': {
      if (!c || !existsSync(c)) die(`Không thấy file ${c}.`);
      return out(await call('nop-ban', { kind: a, title: b, body: readFileSync(c, 'utf8'), taskId: d }));
    }
    default:
      die('Lệnh: viec | bat-dau | xong | so-lieu | chon-bai | de-bai | kiem | nop-cau | nop-ban (xem đầu file scripts/claude-bot.ts).');
  }
}

void main();
