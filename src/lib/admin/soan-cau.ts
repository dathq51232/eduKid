// SOẠN CÂU MỚI cho quản trị: (1) mẫu prompt điền sẵn bài / YCCĐ / kiến thức / cấp độ để đưa cho trợ lý AI;
// (2) đọc lại kết quả (file Word hoặc văn bản dán) theo ĐÚNG định dạng trong prompt; (3) máy kiểm; (4) đổi thành dòng app_questions.
//
// Định dạng mỗi câu (mỗi ý một dòng — chép vào Word được ngay):
//   Câu 1. [L2] [Chọn 1]
//   Đề bài … (có thể nhiều dòng)
//   A. …   B. …   C. …   D. …        (mỗi phương án một dòng)
//   Đáp án: B
//   Lời giải: …
// Dạng khác: [Chọn nhiều] Đáp án: A, C · [Đúng/Sai] Đáp án: Đúng · [Điền] Đáp án: 25 | hai mươi lăm
//            [Sắp xếp] Thứ tự đúng: Em / đi học / đúng giờ. · [Nối] mỗi cặp một dòng "Nối: con mèo = meo meo"
import { draftIssues } from '@/lib/bank/check';
import type { Draft } from '@/lib/bank/parse';
import { identityIssues } from '@/lib/content/rules';
import { knowledgeFor } from '@/lib/content/knowledge';
import type { ContentLesson } from '@/lib/content/types';
import type { Figure } from '@/lib/figures';
import { TOPICS_BY_GRADE } from '@/lib/curriculum';
import { LEVELS, type Level } from '@/lib/levels';
import type { QuestionType, SubjectCode } from '@/lib/types';

export const SUBJECT_NAME: Record<SubjectCode, string> = { toan: 'Toán', 'tieng-viet': 'Tiếng Việt', 'tieng-anh': 'Tiếng Anh' };
export type SoanType = Extract<QuestionType, 'single_choice' | 'multiple_choice' | 'true_false' | 'fill_blank' | 'ordering' | 'matching'>;
export const TYPE_TAG: Record<SoanType, string> = {
  single_choice: 'Chọn 1', multiple_choice: 'Chọn nhiều', true_false: 'Đúng/Sai', fill_blank: 'Điền', ordering: 'Sắp xếp', matching: 'Nối',
};
export const SOAN_TYPES = Object.keys(TYPE_TAG) as SoanType[];

/** Bài (hoặc chuyên đề mới) được soạn câu */
export type SoanTarget = {
  lessonId: string; subject: SubjectCode; grade: number; title: string; description: string;
  topicCode: string; isAdvanced: boolean; samples: string[]; outcomes: string[];
};

export function targetOf(l: ContentLesson): SoanTarget {
  return {
    lessonId: l.id, subject: l.subject, grade: l.grade, title: l.title, description: l.description, topicCode: l.topicCode,
    isAdvanced: /^nc[1-5]-/.test(l.id), samples: l.questions.filter((q) => !q.extra).slice(0, 3).map((q) => q.prompt.replace(/\s+/g, ' ').slice(0, 160)),
    outcomes: [...new Set(l.questions.map((q) => q.outcome).filter(Boolean))],
  };
}

/** YCCĐ của chủ đề bài (danh mục chương trình trong mã) — ưu tiên mã đã gắn trên câu của bài */
function outcomesText(t: SoanTarget): string[] {
  const topics = TOPICS_BY_GRADE[t.grade]?.[t.subject] ?? [];
  const all = topics.flatMap((tp) => tp.outcomes);
  const own = all.filter((o) => t.outcomes.includes(o.code));
  const list = own.length ? own : (topics.find((tp) => tp.code === t.topicCode)?.outcomes ?? []);
  return list.map((o) => `${o.code}: ${o.text}`);
}

/** Mẫu trả lời của từng dạng (chỉ đưa vào prompt các dạng quản trị đã chọn) */
const EXAMPLE: Record<SoanType, string> = {
  single_choice: `[Chọn 1]
<đề bài>
A. <phương án>
B. <phương án>
C. <phương án>
D. <phương án>
Đáp án: B
Lời giải: <giải thích ngắn, từng bước>`,
  multiple_choice: `[Chọn nhiều]
<đề bài, ghi rõ "Chọn TẤT CẢ …">
A. …
B. …
C. …
D. …
Đáp án: A, C
Lời giải: …`,
  true_false: `[Đúng/Sai]
<một nhận định>
Đáp án: Sai
Lời giải: …`,
  fill_blank: `[Điền]
<đề bài, có chỗ trống …>
Đáp án: <đáp án> | <cách viết khác cũng đúng>
Lời giải: …`,
  ordering: `[Sắp xếp]
<yêu cầu sắp xếp>
Thứ tự đúng: <mục 1> / <mục 2> / <mục 3> / <mục 4>
Lời giải: …`,
  matching: `[Nối]
<yêu cầu nối>
Nối: <vế trái 1> = <vế phải 1>
Nối: <vế trái 2> = <vế phải 2>
Nối: <vế trái 3> = <vế phải 3>
Lời giải: …`,
};

/** Ma trận số câu: dạng × cấp */
export type SoanMatrix = Record<SoanType, Record<Level, number>>;
export type PlanItem = { n: number; type: SoanType; level: Level };
const LVS: Level[] = [1, 2, 3, 4, 5];
/** Kế hoạch từng câu: xếp theo cấp tăng dần, các dạng xen kẽ trong cùng cấp */
export function planOf(m: SoanMatrix): PlanItem[] {
  const out: PlanItem[] = [];
  for (const level of LVS) {
    const left = SOAN_TYPES.map((type) => ({ type, k: m[type]?.[level] ?? 0 }));
    while (left.some((x) => x.k > 0)) for (const x of left) if (x.k > 0) { out.push({ n: out.length + 1, type: x.type, level }); x.k--; }
  }
  return out;
}

/** Mẫu prompt điền sẵn — quản trị bấm "Tạo prompt", chép vào trợ lý AI, nạp lại kết quả ở trang Soạn câu */
export function buildPrompt(t: SoanTarget, m: SoanMatrix): string {
  const k = knowledgeFor(t.lessonId);
  const plan = planOf(m);
  const used = SOAN_TYPES.filter((ty) => plan.some((p) => p.type === ty));
  const yccd = outcomesText(t);
  const colSum = LVS.map((l) => used.reduce((a, ty) => a + (m[ty][l] ?? 0), 0));
  const table = used.map((ty) => {
    const row = LVS.map((l) => m[ty][l] ?? 0);
    return `| ${TYPE_TAG[ty]} | ${row.join(' | ')} | ${row.reduce((a, b) => a + b, 0)} |`;
  });
  const lines: string[] = [
    `Bạn là giáo viên tiểu học giỏi, soạn câu hỏi luyện tập môn ${SUBJECT_NAME[t.subject]} lớp ${t.grade} theo Chương trình GDPT 2018 cho ứng dụng học tập EduChain Kids.`,
    '',
    '## Bài cần soạn',
    `- Bài: ${t.title}${t.isAdvanced ? ' (chuyên đề nâng cao — dành cho học sinh khá, giỏi, ôn sân chơi trí tuệ)' : ''}`,
  ];
  if (t.description) lines.push(`- Nội dung: ${t.description}`);
  if (yccd.length) lines.push('- Yêu cầu cần đạt:', ...yccd.map((x) => `  - ${x}`));
  if (k?.points.length) lines.push('- Kiến thức cần nhớ:', ...k.points.map((x) => `  - ${x}`));
  if (t.samples.length) lines.push('- Câu mẫu đang có trong bài (để biết giọng văn và độ khó, KHÔNG chép lại):', ...t.samples.map((x) => `  - ${x}`));
  lines.push(
    '',
    `## Số câu: đúng ${plan.length} câu, theo ma trận dạng × cấp độ`,
    '| Dạng | L1 | L2 | L3 | L4 | L5 | Tổng |',
    '|---|---|---|---|---|---|---|',
    ...table,
    `| Tổng | ${colSum.join(' | ')} | ${plan.length} |`,
    '',
    'Cấp độ:',
    ...LVS.filter((l) => colSum[l - 1] > 0).map((l) => `- L${l} ${LEVELS[l].name}: ${LEVELS[l].describe}`),
    '',
    '## Kế hoạch từng câu (giữ đúng số thứ tự, cấp và dạng)',
    ...plan.map((p) => `- Câu ${p.n}: [L${p.level}] [${TYPE_TAG[p.type]}]`),
    '',
    '## Yêu cầu bắt buộc',
    `- Đúng kiến thức lớp ${t.grade}, không dùng kiến thức hay số lớn hơn chương trình của lớp; cấp độ càng cao càng nhiều bước suy luận.`,
    '- Mọi phép tính, đáp án, lời giải phải tính lại cho chắc đúng. Câu chọn chỉ có MỘT đáp án đúng (trừ dạng Chọn nhiều).',
    '- Phương án nhiễu là lỗi sai học sinh hay mắc, không vô lí. Không lặp câu, không chép nguyên văn sách giáo khoa.',
    '- Đề bài không được để lộ đáp án (vd. gợi ý trong ngoặc không được viết sẵn từ cần điền).',
    '- Lời văn trong sáng, gần gũi với học sinh tiểu học; tên người, đồ vật Việt Nam. Viết đúng chính tả tiếng Việt.',
    '- Không dùng tên khoa cử (thi Hương, thi Hội, thi Đình, Trạng nguyên…) hay tên con giáp làm tên dạng bài.',
    '- Lời giải ngắn gọn, nêu cách làm từng bước để học sinh tự hiểu.',
    '',
    '## Định dạng mỗi câu (BẮT BUỘC đúng y hệt, mỗi ý một dòng)',
    'Dòng đầu: "Câu <số>. [L<cấp>] [<dạng>]", tiếp theo là đề bài và các dòng như mẫu của dạng đó:',
  );
  for (const ty of used) lines.push('', `Câu …. [L…] ${EXAMPLE[ty]}`);
  lines.push(
    '',
    '## Cách trả lời',
    '1. Trả TOÀN BỘ câu hỏi trong MỘT khối mã văn bản (```text … ```) để tôi bấm nút sao chép một lần.',
    '2. Nếu bạn tạo được file, tạo thêm file Word (.docx) có đúng nội dung khối mã đó (mỗi dòng một đoạn, không bảng, không đánh số tự động) để tôi tải về.',
    '3. Không viết thêm lời mở đầu, nhận xét hay kết luận ngoài khối mã.',
  );
  return lines.join('\n');
}

// =====================================================================================================
// Đọc kết quả
// =====================================================================================================
export type SoanDraft = {
  n: number; level: Level; type: SoanType; prompt: string; options: string[]; left?: string[];
  key: Record<string, unknown>; correctText: string[]; explanation: string; outcome: string;
  issues: string[]; include: boolean;
  /** ảnh minh hoạ gắn ở trang Soạn câu (migration 0093) */
  figure?: Extract<Figure, { kind: 'image' }>;
};

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const TAG_TYPE: [RegExp, SoanType][] = [
  [/^chon\s*nhieu/, 'multiple_choice'], [/^chon\s*1|^chon\s*mot|^trac\s*nghiem/, 'single_choice'], [/^dung\s*\/?\s*sai/, 'true_false'],
  [/^dien/, 'fill_blank'], [/^sap\s*xep/, 'ordering'], [/^noi|^ghep/, 'matching'],
];
const HEAD = /^(?:\*\*)?\s*c[aâ]u\s*(\d{1,3})\s*[.:)]?\s*(.*)$/i;
const OPT = /^([A-H])\s*[.)]\s*(.+)$/;
const FIELD = (name: string) => new RegExp(`^(?:\\*\\*)?\\s*${name}\\s*(?:\\*\\*)?\\s*[:：]\\s*(.*)$`, 'i');
const F_ANS = FIELD('(?:đáp án|dap an|đa)');
const F_SOL = FIELD('(?:lời giải|loi giai|giải thích|hướng dẫn)');
const F_ORD = FIELD('(?:thứ tự đúng|thu tu dung)');
const F_PAIR = FIELD('(?:nối|noi|cặp|cap)');
const F_OUT = FIELD('(?:yccđ|yccd)');

type Raw = { n: number; tags: string[]; prompt: string[]; opts: [string, string][]; ans: string; sol: string[]; order: string; pairs: [string, string][]; outcome: string };

function splitRaw(lines: string[]): Raw[] {
  const out: Raw[] = [];
  let cur: Raw | null = null;
  let inSol = false;
  for (const line0 of lines) {
    const line = line0.replace(/\*\*/g, '').trim();
    if (!line || line.startsWith('```')) continue; // khối mã của trợ lý AI
    const h = HEAD.exec(line);
    if (h) {
      const tags = [...h[2].matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].trim());
      const rest = h[2].replace(/\[[^\]]*\]/g, '').trim();
      cur = { n: Number(h[1]), tags, prompt: rest ? [rest] : [], opts: [], ans: '', sol: [], order: '', pairs: [], outcome: '' };
      out.push(cur);
      inSol = false;
      continue;
    }
    if (!cur) continue;
    let m: RegExpExecArray | null;
    if ((m = F_ANS.exec(line))) { cur.ans = m[1].trim(); inSol = false; continue; }
    if ((m = F_SOL.exec(line))) { cur.sol.push(m[1].trim()); inSol = true; continue; }
    if ((m = F_ORD.exec(line))) { cur.order = m[1].trim(); continue; }
    if ((m = F_OUT.exec(line))) { cur.outcome = m[1].trim().split(/\s/)[0]; continue; }
    if ((m = F_PAIR.exec(line)) && m[1].includes('=')) { const [a, ...b] = m[1].split('='); cur.pairs.push([a.trim(), b.join('=').trim()]); continue; }
    if (inSol) { cur.sol.push(line); continue; }
    if ((m = OPT.exec(line)) && !cur.ans) { cur.opts.push([m[1].toUpperCase(), m[2].trim()]); continue; }
    if (!cur.opts.length) cur.prompt.push(line);
  }
  return out;
}

function typeOf(r: Raw): SoanType {
  for (const t of r.tags) for (const [re, ty] of TAG_TYPE) if (re.test(fold(t))) return ty;
  if (r.pairs.length) return 'matching';
  if (r.order) return 'ordering';
  if (/^(đúng|sai)$/i.test(r.ans)) return 'true_false';
  if (r.opts.length) return /[,;]/.test(r.ans) ? 'multiple_choice' : 'single_choice';
  return 'fill_blank';
}
function levelOf(r: Raw): Level {
  for (const t of r.tags) { const m = /^(?:L|mức|muc|cấp|cap)\s*([1-5])$/i.exec(t.trim()); if (m) return Number(m[1]) as Level; }
  return 2;
}

/** Đáp án dạng chữ cái (B / A, C) hoặc ghi thẳng nội dung phương án → các phương án đúng */
function pickOpts(ans: string, opts: [string, string][]): string[] | null {
  const parts = ans.split(/[,;]|\s+và\s+/).map((x) => x.trim().replace(/[.)]$/, '')).filter(Boolean);
  const out: string[] = [];
  for (const p of parts) {
    const byLetter = /^[A-H]$/i.test(p) ? opts.find(([l]) => l === p.toUpperCase()) : undefined;
    const byText = opts.find(([, t]) => fold(t) === fold(p));
    const hit = byLetter ?? byText;
    if (!hit) return null;
    out.push(hit[1]);
  }
  return out.length ? out : null;
}

function toDraft(r: Raw, subject: SubjectCode, grade: number, existing: Set<string>): SoanDraft {
  const type = typeOf(r);
  const level = levelOf(r);
  const prompt = r.prompt.join('\n').trim();
  const explanation = r.sol.join('\n').trim();
  const issues: string[] = [];
  let options: string[] = [];
  let left: string[] | undefined;
  let key: Record<string, unknown> = {};
  let correctText: string[] = [];
  if (!prompt) issues.push('Thiếu đề bài.');
  if (type === 'single_choice' || type === 'multiple_choice') {
    options = r.opts.map(([, t]) => t);
    if (options.length < 2) issues.push('Cần ít nhất 2 phương án (A., B., …).');
    if (new Set(options.map(fold)).size < options.length) issues.push('Có hai phương án trùng nhau.');
    const c = pickOpts(r.ans, r.opts);
    if (!r.ans) issues.push('Thiếu dòng "Đáp án:".');
    else if (!c) issues.push(`Đáp án "${r.ans}" không khớp phương án nào.`);
    else if (type === 'single_choice' && c.length > 1) issues.push('Dạng Chọn 1 nhưng đáp án có nhiều phương án.');
    correctText = c ?? [];
    key = type === 'single_choice' ? { correct: correctText[0] ?? '' } : { correct: correctText };
  } else if (type === 'true_false') {
    const v = /^đúng|^dung/i.test(fold(r.ans)) || /^đúng/i.test(r.ans) ? 'Đúng' : /^sai/i.test(fold(r.ans)) ? 'Sai' : '';
    if (!v) issues.push('Đáp án câu Đúng/Sai phải là "Đúng" hoặc "Sai".');
    correctText = v ? [v] : [];
    key = { correct: v };
  } else if (type === 'fill_blank') {
    const acc = r.ans.split('|').map((x) => x.trim()).filter(Boolean);
    if (!acc.length) issues.push('Thiếu dòng "Đáp án:".');
    correctText = acc;
    key = { accepted: acc };
  } else if (type === 'ordering') {
    const order = r.order.split(' / ').map((x) => x.trim()).filter(Boolean);
    if (order.length < 3) issues.push('Sắp xếp cần dòng "Thứ tự đúng:" có ít nhất 3 mục ngăn bằng " / ".');
    if (new Set(order).size < order.length) issues.push('Có hai mục sắp xếp trùng nhau.');
    options = order;
    correctText = order;
    key = { order };
  } else {
    if (r.pairs.length < 2) issues.push('Nối cần ít nhất 2 dòng "Nối: trái = phải".');
    left = r.pairs.map((p) => p[0]);
    options = r.pairs.map((p) => p[1]);
    if (new Set(left).size < left.length || new Set(options).size < options.length) issues.push('Có hai vế nối trùng nhau.');
    correctText = r.pairs.map(([a, b]) => `${a} – ${b}`);
    key = { pairs: Object.fromEntries(r.pairs) };
  }
  if (!explanation) issues.push('Nên có "Lời giải:" để học sinh hiểu cách làm.');
  // Sắp xếp / Nối thường dùng chung câu lệnh — chỉ so đề với các dạng còn lại
  if (type !== 'ordering' && type !== 'matching' && existing.has(fold(prompt).replace(/\s+/g, ' '))) issues.push('Trùng đề với một câu đã có trong bài.');
  // Máy kiểm dùng chung với Kho câu hỏi của giáo viên: tính lại phép tính, phạm vi số của lớp, bản sắc
  if (type !== 'ordering' && type !== 'matching') {
    const d: Draft = { id: String(r.n), type, prompt, options, correct: correctText, muc: 2, lessonId: '', explanation, source: '', include: true };
    issues.push(...draftIssues(d, subject, grade));
  } else {
    for (const s of [prompt, explanation, ...options, ...(left ?? [])]) issues.push(...identityIssues(s));
  }
  return { n: r.n, level, type, prompt, options, left, key, correctText, explanation, outcome: r.outcome, issues: [...new Set(issues)], include: true };
}

/** Lỗi chặn lưu (khác với cảnh báo "nên có lời giải", phép tính nghi sai… do quản trị tự quyết) */
export const blocking = (d: SoanDraft) => d.issues.some((i) => /^Thiếu đề|^Cần ít nhất|^Thiếu dòng|không khớp|phải là "Đúng"|cần dòng "Thứ tự|^Nối cần|trùng nhau|^Dạng Chọn 1/.test(i));

export function parseSoan(lines: string[], subject: SubjectCode, grade: number, existingPrompts: string[]): SoanDraft[] {
  const existing = new Set(existingPrompts.map((p) => fold(p).replace(/\s+/g, ' ')));
  const drafts = splitRaw(lines).map((r) => toDraft(r, subject, grade, existing));
  const seen = new Map<string, number>();
  for (const d of drafts) {
    const k = `${fold(d.prompt).replace(/\s+/g, ' ')}|${JSON.stringify(d.key)}`; // cùng đề và cùng đáp án mới là trùng
    if (seen.has(k) && d.prompt) d.issues.push(`Trùng đề với Câu ${seen.get(k)} trong file.`);
    else seen.set(k, d.n);
  }
  for (const d of drafts) d.include = !blocking(d);
  return drafts;
}

/** Dòng ghi vào app_questions */
export function toRow(d: SoanDraft, t: Pick<SoanTarget, 'lessonId' | 'subject' | 'grade' | 'outcomes'>, source: string, status: 'draft' | 'published') {
  return {
    lesson_id: t.lessonId, subject: t.subject, grade: t.grade, level: d.level, type: d.type, prompt: d.prompt,
    options: d.options, left_items: d.left ?? null, key: d.key, explanation: d.explanation,
    outcome: d.outcome || t.outcomes[0] || '', status, source: source.slice(0, 160),
    ...(d.figure && d.figure.alt.trim().length >= 3 ? { figure: d.figure } : {}),
  };
}

/** Tên chuyên đề → slug (bỏ dấu, gạch nối) */
export const slugOf = (s: string) => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
