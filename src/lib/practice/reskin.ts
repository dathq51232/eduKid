// 🔁 ĐỔI VỎ CÂU TOÁN (docs/BO-SINH-CAU-PHUONG-AN.md — P1): cùng một mẫu "điền số", đổi sang dạng khác để đề Toán bớt lệch
// "điền" (65%) — không phải viết thêm mẫu cho từng bài:
//   - Bảng Đúng/Sai: 3–4 phép tính đã điền sẵn kết quả, một số kết quả sai (lệch 1–2 hoặc 10 — lỗi tính hay gặp).
//   - Nối: phép tính ↔ kết quả (3–4 cặp).
//   - Sắp xếp: các phép tính theo kết quả từ bé đến lớn.
//   - Chọn 1: câu điền MỘT số (kể cả bài có lời văn) → 3–4 phương án, phương án nhiễu lệch 1–2 / 10.
// An toàn:
//   - Đúng/Sai, Nối, Sắp xếp chỉ dùng dòng là phép tính thuần có ô trống ở KẾT QUẢ ("… = {}"): thay kết quả sai không sinh
//     phép tính chưa học. Mọi dòng mới đều TÍNH LẠI bằng relations() (cùng bộ máy với check:knowledge): dòng đúng phải đúng,
//     dòng sai phải sai; không kiểm được → null → giữ nguyên câu gốc.
//   - Số mới (kết quả sai, phương án nhiễu) không vượt số lớn nhất đã có trong câu gốc và không âm (giữ phạm vi bài).
import { relations } from '../content/verify-math';
import type { Level } from '../content/types';
import { Q, type Meta, type PracticeQuestion } from './kit';
import type { Rng } from './rng';

const PURE = /^[\d\s  .,+\-−×:()=<>{}]+$/;
const ENDS = /=\s*\{\}\s*$/;
const SPACE = /[\s  ]/g;
const digits = (s: string) => s.replace(SPACE, '');

type Line = { line: string; ans: string; n: number; sep: string; cap: number };

const sepOf = (...texts: string[]) => texts.map((t) => t.match(/\d([\s  ])\d{3}/)?.[1]).find(Boolean) ?? '';
const nums = (t: string) => [...t.matchAll(/\d[\d\s  ]*/g)].map((m) => Number(digits(m[0])) || 0);
const fmt = (n: number, sep: string) => (sep && n >= 1000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep) : String(n));
const fill = (l: Line, v: string) => l.line.replace('{}', v);
const isNum = (s: string) => /^\d[\d\s  ]*$/.test(s);

/** Các dòng phép tính thuần "… = {}" của câu điền (một hoặc nhiều dòng, mỗi dòng một ô) — rỗng nếu không đổi được */
export function pureLines(q: PracticeQuestion | null): Line[] {
  if (!q || q.type !== 'fill_blanks' || q.figure || q.optionFigures) return [];
  const lines = q.blanks ?? [];
  const sets = (q.key as { answers?: string[][] }).answers;
  if (!lines.length || !sets || sets.length !== 1 || sets[0].length !== lines.length) return [];
  const out: Line[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const ans = sets[0][i];
    if (line.split('{}').length !== 2 || !PURE.test(line) || !/[+\-−×:]/.test(line) || !ENDS.test(line) || !isNum(ans)) return [];
    const n = Number(digits(ans));
    out.push({ line, ans, n, sep: sepOf(line, ans), cap: Math.max(n, ...nums(line)) });
  }
  return out;
}

/** Câu điền đúng MỘT số (có thể có lời văn) — để đổi sang Chọn 1 */
function oneNumber(q: PracticeQuestion): { ans: string; n: number; sep: string; cap: number } | null {
  if (q.type !== 'fill_blanks' || q.optionFigures) return null;
  const lines = q.blanks ?? [];
  const sets = (q.key as { answers?: string[][] }).answers;
  if (lines.join('\n').split('{}').length !== 2 || !sets || sets.length !== 1 || sets[0].length !== 1 || !isNum(sets[0][0])) return null;
  const ans = sets[0][0];
  const n = Number(digits(ans));
  return { ans, n, sep: sepOf(ans, q.prompt, ...lines), cap: Math.max(n, ...nums(q.prompt), ...lines.flatMap(nums)) };
}

/** Dòng có đúng một quan hệ và quan hệ đó đúng/sai như mong đợi (tính lại bằng phân số chính xác) */
function holds(text: string, expect: boolean): boolean {
  const rels = relations(text);
  return rels.length === 1 && rels[0].ok === expect;
}

/** Số sai "hợp lí": lệch 1–2 hoặc 10 (lỗi tính hay gặp), không âm, không vượt phạm vi số của câu */
const nearMiss = (r: Rng, n: number, cap: number) =>
  [...new Set(r.shuffle([n + 1, n - 1, n + 2, n - 2, n + 10, n - 10]))].filter((v) => v >= 0 && v <= cap && v !== n);

/** Gom thêm các phép tính khác nhau từ cùng mẫu (đã kiểm đúng) */
function collect(first: Line[], more: () => PracticeQuestion | null, need: number): Line[] {
  const out = first.filter((l, i) => first.findIndex((x) => x.line === l.line) === i);
  for (let i = 0; i < 24 && out.length < need; i++) {
    for (const l of pureLines(more())) if (out.length < need && !out.some((x) => x.line === l.line)) out.push(l);
  }
  return out.filter((l) => holds(fill(l, l.ans), true));
}

const meta = (q: PracticeQuestion, e: string, keepSolution = false): Meta =>
  ({ o: q.outcome, f: q.form, l: q.level as Level, e: keepSolution ? q.explanation : e, s: keepSolution ? q.solution ?? e : e, k: q.skill });

export type Skin = 'table' | 'match' | 'order' | 'choice';

/**
 * Đổi vỏ câu `q` (đã sinh) sang dạng `skin`. `more()` sinh thêm câu cùng mẫu, cùng cấp (rng riêng để không làm lệch đề).
 * Trả null nếu câu không đổi được / không kiểm được — khi đó giữ câu gốc.
 */
export function reskin(q: PracticeQuestion, skin: Skin, r: Rng, more: () => PracticeQuestion | null): PracticeQuestion | null {
  if (skin === 'choice') {
    const o = oneNumber(q);
    if (!o) return null;
    const wrong = nearMiss(r, o.n, o.cap).slice(0, 3).map((v) => fmt(v, o.sep));
    if (wrong.length < 2) return null;
    const options = r.shuffle([o.ans, ...wrong]);
    if (new Set(options.map(digits)).size !== options.length) return null;
    const lines = (q.blanks ?? []).map((l) => l.replace('{}', '?'));
    const prompt = [q.prompt, ...lines].join('\n');
    return { ...Q.sc(prompt, options, o.ans, meta(q, '', true)), figure: q.figure };
  }

  const own = pureLines(q);
  if (!own.length) return null;
  const lines = collect(own, more, 4);
  if (lines.length < 3 || !lines.some((l) => l.line === own[0].line)) return null;
  const right = lines.map((l) => fill(l, l.ans));

  if (skin === 'table') {
    // ít nhất 1 dòng đúng, 1 dòng sai; còn lại ngẫu nhiên
    const flags = r.shuffle(lines.map((_, i) => (i === 0 ? true : i === 1 ? false : r.int(0, 1) === 1)));
    const rows: [string, boolean][] = [];
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (flags[i]) { rows.push([right[i], true]); continue; }
      const w = nearMiss(r, l.n, l.cap).map((v) => fill(l, fmt(v, l.sep))).find((t) => holds(t, false));
      if (!w) return null;
      rows.push([w, false]);
    }
    if (new Set(rows.map((x) => x[0])).size !== rows.length) return null;
    const e = `Tính lại từng phép tính: ${right.join('; ')}.`;
    return Q.table('Mỗi phép tính sau đúng hay sai?', rows, meta(q, e));
  }

  // Nối / sắp xếp: kết quả khác nhau, vế trái khác nhau
  const uniq = lines.filter((l, i, a) => a.findIndex((x) => x.n === l.n) === i);
  if (uniq.length < 3) return null;
  const left = (l: Line) => l.line.replace(/\s*=\s*\{\}\s*$/, '').trim();
  if (new Set(uniq.map(left)).size !== uniq.length) return null;
  const e = `${uniq.map((l) => fill(l, l.ans)).join('; ')}.`;
  if (skin === 'match') return Q.mt('Nối mỗi phép tính với kết quả đúng.', uniq.map((l) => [left(l), l.ans]), meta(q, `Tính từng phép tính: ${e}`));
  const sorted = [...uniq].sort((a, b) => a.n - b.n);
  return Q.ord('Sắp xếp các phép tính theo kết quả từ bé đến lớn.', sorted.map(left), meta(q, `Tính kết quả rồi so sánh: ${e} Thứ tự: ${sorted.map((l) => l.ans).join(' < ')}.`));
}

/** Chọn vỏ cho câu (null = giữ nguyên): phép tính thuần đổi ~½ (Đ/S, Nối, Sắp xếp); câu điền một số khác đổi ~¼ sang Chọn 1 */
export function skinFor(q: PracticeQuestion, h: number): Skin | null {
  if (q.type !== 'fill_blanks') return null;
  if (pureLines(q).length) return h % 2 ? (['table', 'match', 'order'] as const)[(h >>> 1) % 3] : null;
  return h % 4 === 1 ? 'choice' : null;
}

// ---------------------------------------------------------------------------------------------------------------
// 🧺 GỘP CÂU "KHO DỮ KIỆN" (P2 — mở rộng không tốn token): nhiều cấp chỉ có 6–20 câu vì mỗi dữ kiện (một câu đố, một
// thành ngữ, đồ vật → khối gì, đơn vị đo…) sinh đúng 1 câu Chọn 1. Gộp 3–4 câu Chọn 1 của CÙNG bài, CÙNG cấp thành:
//   - bảng Đúng/Sai "câu hỏi → câu trả lời" (dòng sai dùng một phương án sai của chính câu đó),
//   - Nối câu hỏi ↔ câu trả lời (các đáp án khác nhau).
// Không tạo nội dung mới: đáp án đúng / sai lấy thẳng từ khoá của câu gốc đã qua máy kiểm; 9 dữ kiện tổ hợp ra hàng trăm đề.
// Chỉ gộp câu tự đủ nghĩa: một dòng, không tranh, không hỏi "… nào" (phải nhìn phương án mới hiểu), không có dấu = < >,
// không phải câu chính tả (phương án sai cố ý viết sai).

const SELF = (q: PracticeQuestion) =>
  q.type === 'single_choice' && !q.figure && !q.optionFigures && q.options.length >= 2 && !q.prompt.includes('\n') &&
  q.prompt.length <= 110 && !/\bnào\b|[=<>]|chính tả|viết đúng|viết sai|dấu thanh|\bvần\b|\bâm\b|hình bên|tranh|dưới đây|sau đây/i.test(q.prompt);

const answerOf = (q: PracticeQuestion) => (q.key as { correct?: string }).correct ?? '';

export type BundleSkin = 'bTable' | 'bMatch';

export function bundle(q: PracticeQuestion, skin: BundleSkin, r: Rng, more: () => PracticeQuestion | null, okExtra: (p: PracticeQuestion) => boolean = () => true): PracticeQuestion | null {
  if (!SELF(q) || !okExtra(q)) return null;
  const picked: PracticeQuestion[] = [q];
  for (let i = 0; i < 30 && picked.length < 4; i++) {
    const x = more();
    if (x && SELF(x) && okExtra(x) && !picked.some((p) => p.prompt === x.prompt)) picked.push(x);
  }
  if (picked.length < 3) return null;
  const right = picked.map((p) => `${p.prompt} → ${answerOf(p)}`);
  const e = `Câu trả lời đúng: ${right.join('; ')}.`;
  const m: Meta = { o: q.outcome, f: q.form, l: q.level as Level, e, s: e, k: q.skill };

  if (skin === 'bTable') {
    const flags = r.shuffle(picked.map((_, i) => (i === 0 ? true : i === 1 ? false : r.int(0, 1) === 1)));
    const rows: [string, boolean][] = picked.map((p, i) => {
      if (flags[i]) return [right[i], true];
      const wrong = r.shuffle(p.options.filter((o) => o !== answerOf(p)))[0];
      return [`${p.prompt} → ${wrong}`, false];
    });
    if (new Set(rows.map((x) => x[0])).size !== rows.length) return null;
    return Q.table('Mỗi câu trả lời sau đúng hay sai?', rows, m);
  }
  const pairs = picked.map((p) => [p.prompt, answerOf(p)] as [string, string]);
  if (new Set(pairs.map((p) => p[1])).size !== pairs.length) return null;
  return Q.mt('Nối mỗi câu hỏi với câu trả lời đúng.', pairs, m);
}

/** Gộp ~⅓ câu Chọn 1 tự đủ nghĩa (mọi môn): ½ bảng Đúng/Sai, ½ Nối */
export function bundleFor(q: PracticeQuestion, h: number): BundleSkin | null {
  if (!SELF(q) || h % 3 !== 0) return null;
  return (h >>> 2) % 2 ? 'bMatch' : 'bTable';
}
