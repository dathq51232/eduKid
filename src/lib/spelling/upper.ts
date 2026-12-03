// Phiếu chính tả lớp 2–5 (Tiếng Việt, Kết nối tri thức) — bám đúng các tuần giáo viên chọn ở Phiếu bài tập:
// • lớp 2–3: cặp cần phân biệt lấy từ nội dung luyện tập của tuần ("phân biệt c/k, ch/tr…"), kho từ tự soạn của lớp 2–3 (practice/tv2g);
// • lớp 4–5: sách không có tiết chính tả riêng → luyện các lỗi hay gặp (r/d/gi, s/x, ch/tr, l/n, hỏi/ngã), kho từ lớp 2–5 (lang-tv25);
// • cả hai: thêm từ lấy ngay trong bài đọc của tuần đã chọn, và đoạn tập chép / nghe – viết trích từ bài đọc đó.
// Chỉ dùng dữ liệu của đúng khối đang mở (bài đọc, mô tả tuần do trang truyền vào).

import { parseSyllable } from '../content/viet-inventory';
import { SPELL } from '../practice/tv2g';
import { HEADS_25 } from '../practice/advanced/lang-tv25';
import { splitWord, toneless } from './bank';
import type { Item, Section, Sheet } from './worksheet';

export type UpperLesson = { title: string; ref: string; description: string; passageTitle?: string; passage?: string };
export type FamKind = 'onset' | 'rime' | 'tone';
export type Family = { id: string; options: string[]; kind: FamKind; label: string };

const ONSET_SET = new Set(['c', 'k', 'ch', 'tr', 'v', 'd', 'g', 'gh', 'gi', 's', 'x', 'ng', 'ngh', 'r', 'l', 'n', 'h', 'th', 'kh']);
/** các lỗi hay gặp luyện ở lớp 4–5 (sách không có tiết chính tả riêng) */
const UPPER_DEFAULT = ['r/d/gi', 's/x', 'ch/tr', 'l/n', 'hỏi/ngã'];

export function family(id: string): Family {
  const options = id.split('/');
  const kind: FamKind = id === 'hỏi/ngã' ? 'tone' : options.every((o) => ONSET_SET.has(o)) ? 'onset' : 'rime';
  const label = kind === 'tone' ? 'dấu hỏi / dấu ngã' : kind === 'rime' ? `vần ${options.join(' / ')}` : options.join(' / ');
  return { id, options, kind, label };
}

/** chuẩn hoá tên cặp trong mô tả tuần về khoá của kho từ: "dấu hỏi/dấu ngã" → "hỏi/ngã", "tr/ch" → "ch/tr", "d/gi" → "r/d/gi" */
function normPair(raw: string): string | null {
  const t = raw.trim().replace(/\.$/, '').replace(/^dấu hỏi\s*\/\s*dấu ngã$/, 'hỏi/ngã').replace(/\s+/g, '');
  if (!t.includes('/')) return null;
  if (t === 'tr/ch') return 'ch/tr';
  if (t === 'd/gi' || t === 'gi/d' || t === 'r/gi/d') return 'r/d/gi';
  if (t === 'ưc/ưt') return 'uc/ut';
  return t;
}
/** các cặp "phân biệt …" ghi trong nội dung luyện tập của một tuần (lớp 2–3) */
export function pairsOfLesson(l: Pick<UpperLesson, 'description'>): string[] {
  const out: string[] = [];
  for (const m of l.description.matchAll(/phân biệt ([^;]+?)(?:;|\.(?:\s|$)|$)/g)) {
    for (const p of m[1].split(/,\s*/)) { const k = normPair(p); if (k && !out.includes(k)) out.push(k); }
  }
  return out;
}

/**
 * Cặp chính tả cho các tuần đã chọn.
 * `learned` = các bài từ đầu năm đến hết tuần cuối đã chọn (để mở thêm cặp lớp đã học trước đó); `chosen` = các tuần đã chọn.
 */
export function familiesFor(grade: number, chosen: UpperLesson[], learned: UpperLesson[]): { all: string[]; picked: string[] } {
  if (grade >= 4) return { all: UPPER_DEFAULT, picked: UPPER_DEFAULT.slice(0, 3) };
  const all: string[] = [];
  for (const l of learned) for (const p of pairsOfLesson(l)) if (!all.includes(p)) all.push(p);
  const picked: string[] = [];
  for (const l of chosen) for (const p of pairsOfLesson(l)) if (!picked.includes(p)) picked.push(p);
  // tuần đã chọn chưa có bài phân biệt: gợi ý cặp lớp vừa học gần nhất
  return { all, picked: picked.length ? picked : all.slice(-2) };
}

/** tách đoạn văn bài đọc từ câu hỏi đọc hiểu: `Đọc bài "…":\n<đoạn>\n\n<câu hỏi>` */
export function passageOf(prompts: string[]): { title: string; text: string } | null {
  for (const p of prompts) {
    const m = p.match(/^Đọc bài "([^"]+)":\n([\s\S]+?)\n\n/);
    if (m) return { title: m[1], text: m[2].trim() };
  }
  return null;
}

// ------------------------------------------------------------------ đánh dấu chỗ cần điền

type Cand = { phrase: string; idx: number; opt: string; from: 'bai' | 'kho' };
/** hư từ: không lấy làm từ cần điền, không ghép làm tiếng bên cạnh ("và kể", "cho cả" đọc rời rạc) */
const STOP = new Set(['và', 'của', 'cho', 'có', 'là', 'thì', 'mà', 'một', 'những', 'các', 'vì', 'với', 'để', 'đã', 'sẽ', 'đang', 'rất', 'cũng', 'còn',
  'lại', 'ra', 'vào', 'lên', 'xuống', 'này', 'kia', 'đó', 'ấy', 'ai', 'gì', 'nào', 'khi', 'nên', 'nhưng', 'hay', 'hoặc', 'chúng', 'thật', 'quá', 'lắm', 'như', 'nhau', 'hơi', 'cả', 'mỗi']);
const clean = (t: string) => t.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');

/** chữ cái trong tiếng `syl` ứng với cặp: âm đầu ("tr"), vần kèm dấu ("àng") hoặc tên dấu ("hỏi") */
function optOf(f: Family, syl: string): string | null {
  const s = parseSyllable(syl);
  if (!s || (s.onset === 'gi' && s.rime === 'i')) return null; // "gì": khó tách chữ cần điền, bỏ qua
  if (f.kind === 'onset') return f.options.includes(s.onset) ? s.onset : null;
  if (f.kind === 'tone') return s.tone === 'hỏi' || s.tone === 'ngã' ? s.tone : null;
  return f.options.includes(toneless(s.rime)) ? toneless(s.rime) : null;
}
/** "cây tre", tiếng 1 → "cây [tr]e" (âm đầu) hoặc "b[àng]" (vần, gồm cả dấu thanh) */
function mark(f: Family, phrase: string, idx: number): string {
  const ws = phrase.split(' ');
  const syl = ws[idx];
  const s = parseSyllable(syl)!;
  const onLen = s.onset.length;
  ws[idx] = f.kind === 'onset' ? `[${syl.slice(0, onLen)}]${syl.slice(onLen)}` : `${syl.slice(0, onLen)}[${syl.slice(onLen)}]`;
  return ws.join(' ');
}
/** đổi dấu hỏi ↔ ngã của một tiếng trong cụm (cách viết sai cho bài khoanh) */
function swapTone(phrase: string, idx: number): string {
  const ws = phrase.split(' ');
  const d = ws[idx].normalize('NFD');
  ws[idx] = (d.includes('̉') ? d.replace('̉', '̃') : d.replace('̃', '̉')).normalize('NFC');
  return ws.join(' ');
}

/** từ trong bài đọc: tiếng chứa chữ cần phân biệt (không lấy tên riêng viết hoa) + một tiếng bên cạnh cho rõ nghĩa ("sân trường") */
function fromPassage(f: Family, text: string): Cand[] {
  const toks = text.split(/\s+/);
  const out: Cand[] = [];
  const seen = new Set<string>();
  const plain = (t: string | undefined) => !!t && /^[\p{Ll}]+$/u.test(t) && !STOP.has(t);
  toks.forEach((t, i) => {
    const w = clean(t);
    if (!plain(w) || seen.has(w)) return;
    const opt = optOf(f, w);
    if (!opt) return;
    // cần một tiếng bên cạnh trong cùng vế câu để rõ nghĩa ("cô [gi]áo", "[tr]ầm ấm"); không có thì bỏ (tiếng đứng riêng dễ hiểu nhầm)
    const next = toks[i + 1], prev = toks[i - 1];
    const nw = next ? clean(next) : '', pw = prev ? clean(prev) : '';
    if (!/[^\p{L}]$/u.test(t) && next && /^\p{L}/u.test(next) && plain(nw)) { out.push({ phrase: `${w} ${nw}`, idx: 0, opt, from: 'bai' }); seen.add(w); }
    else if (prev && /^\p{L}+$/u.test(prev) && t.startsWith(w) && !STOP.has(pw.toLowerCase())) { out.push({ phrase: `${pw} ${w}`, idx: 1, opt, from: 'bai' }); seen.add(w); }
  });
  return out;
}

/** kho từ tự soạn của đúng khối: lớp 2–3 dùng kho [đúng, sai] của Tiếng Việt 2–3; lớp 4–5 dùng kho lỗi hay gặp lớp 2–5 */
function fromBank(f: Family, grade: number): (Cand & { wrong?: string })[] {
  if (grade <= 3) {
    return (SPELL[f.id] ?? []).flatMap(([ok, bad]) => {
      const a = ok.split(' '), b = bad.split(' ');
      const idx = a.findIndex((x, i) => x !== b[i]);
      const opt = idx >= 0 ? optOf(f, a[idx]) : null;
      return opt ? [{ phrase: ok, idx, opt, from: 'kho' as const, wrong: bad }] : [];
    });
  }
  return HEADS_25.filter((h) => h.fam.join('/') === f.id).flatMap((h) => {
    const idx = h.p.split(' ').indexOf(h.w);
    const opt = idx >= 0 ? optOf(f, h.w) : null;
    if (!opt) return [];
    // lớp 4–5: từ trong kho đã chọn sao cho đổi chữ đầu / dấu luôn ra chữ sai
    const alt = f.kind === 'tone' ? swapTone(h.p, idx)
      : h.p.split(' ').map((x, i) => (i === idx ? x.replace(new RegExp(`^${opt}`), f.options.find((o) => o !== opt && !(opt === 'g' && o === 'gi') && !(opt === 'gi' && o === 'g')) ?? opt) : x)).join(' ');
    return [{ phrase: h.p, idx, opt, from: 'kho' as const, wrong: alt !== h.p ? alt : undefined }];
  });
}

/** số ngẫu nhiên lặp lại được theo seed (mulberry32) */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffle<T>(a: T[], r: () => number): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
/** chia đều theo từng chữ của cặp; `first` = lấy trước từ trong bài đọc ('bai') hay trong kho đã soạn ('kho') */
function balanced<T extends Cand>(list: T[], options: string[], n: number, r: () => number, first: Cand['from'] = 'bai'): T[] {
  const groups = options.map((o) => [...shuffle(list.filter((c) => c.opt === o && c.from === first), r), ...shuffle(list.filter((c) => c.opt === o && c.from !== first), r)]);
  const out: T[] = [];
  const used = new Set<string>();
  let i = 0;
  while (out.length < n && groups.some((g) => g.length)) {
    const c = groups[i++ % groups.length].shift();
    if (!c || used.has(c.phrase)) continue;
    used.add(c.phrase);
    out.push(c);
  }
  return shuffle(out, r);
}

/** 2–3 câu liền nhau của bài đọc, vừa sức chép trong một tiết */
function excerpt(text: string, grade: number, r: () => number): string {
  const sents = text.match(/[^.!?…]+[.!?…]+["”]?/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
  const max = grade <= 2 ? 150 : grade === 3 ? 200 : 260;
  const starts = shuffle(sents.map((_, i) => i), r);
  for (const s of starts) {
    let out = '';
    for (let k = s; k < sents.length && (out + ' ' + sents[k]).trim().length <= max; k++) out = `${out} ${sents[k]}`.trim();
    if (out.split(/[.!?…]/).filter((x) => x.trim()).length >= 2) return out;
  }
  return sents.slice(0, 2).join(' ');
}

export type UpperOptions = { grade: number; lessons: UpperLesson[]; families: string[]; wordCount: number; chooseCount: number; copy: boolean; seed: number };

export function makeUpperSheet(o: UpperOptions): Sheet {
  const r = rng(o.seed);
  const notes: string[] = [];
  const sections: Section[] = [];
  const passages = o.lessons.filter((l) => l.passage);
  const text = passages.map((l) => l.passage).join(' ');
  const fams = o.families.map(family);
  const choose: Item[] = [];
  for (const f of fams) {
    const bank = fromBank(f, o.grade);
    const cands = [...fromPassage(f, text), ...bank];
    if (f.kind !== 'tone' && o.wordCount > 0) {
      const chosen = balanced(cands, f.options, o.wordCount, r);
      if (chosen.length) sections.push({ kind: 'words', heading: f.kind === 'rime' ? `Điền ${f.label} vào chỗ chấm (thêm dấu thanh nếu có)` : `Điền ${f.label} vào chỗ chấm`, items: chosen.map((c) => ({ w: mark(f, c.phrase, c.idx), ...splitWord(mark(f, c.phrase, c.idx)) })) });
      if (chosen.length < o.wordCount) notes.push(`${f.label}: bài đọc và kho từ của khối mới đủ ${chosen.length} từ (chọn ${o.wordCount}).`);
    }
    // bài khoanh: dấu hỏi / ngã lấy cả từ trong bài đọc (có tiếng bên cạnh cho rõ nghĩa); các cặp khác chỉ dùng kho đã soạn cách viết sai
    const pool = f.kind === 'tone' ? cands.map((c) => ({ ...c, wrong: swapTone(c.phrase, c.idx) })) : bank.filter((c) => c.wrong);
    // dấu hỏi / ngã không có bài điền → khoanh nhiều hơn một chút; ưu tiên kho đã soạn (cụm từ rõ nghĩa)
    const n = f.kind === 'tone' ? Math.max(o.chooseCount, o.wordCount ? 4 : 0) : o.chooseCount;
    for (const c of balanced(pool, f.options, n, r, 'kho')) if (c.wrong && c.wrong !== c.phrase && !choose.some((x) => x.full === c.phrase)) choose.push({ w: c.phrase, parts: [{ text: c.phrase }], ans: [], full: c.phrase, alt: c.wrong, altFirst: r() < 0.5 });
  }
  if (choose.length) sections.push({ kind: 'choose', heading: 'Khoanh vào từ viết đúng chính tả', items: shuffle(choose, r) });
  if (o.copy) {
    const src = passages.length ? passages[Math.floor(r() * passages.length)] : null;
    if (src?.passage) sections.push({ kind: 'copy', heading: `${o.grade >= 4 ? 'Nghe – viết (hoặc nhìn – viết)' : 'Tập chép'} đoạn trích bài “${src.passageTitle ?? src.title}”`, items: [], sentences: [excerpt(src.passage, o.grade, r)] });
    else notes.push('Các tuần đã chọn chưa có bài đọc để trích đoạn tập chép.');
  }
  if (!fams.length) notes.push('Chưa chọn cặp chính tả nào: phiếu chỉ có bài tập chép.');
  const refs = o.lessons.map((l) => l.ref.split(' · ')[0]);
  const scope = refs.length ? (refs.length === 1 ? refs[0] : `${refs[0]} – ${refs[refs.length - 1]}`) : undefined;
  return {
    title: `Phiếu chính tả lớp ${o.grade}`,
    subtitle: fams.length ? fams.map((f) => (f.kind === 'tone' ? 'hỏi/ngã' : f.options.join('/'))).join(' · ') : 'Tập chép',
    rules: fams.flatMap((f) => (RULES[f.id] ? [RULES[f.id]] : [])),
    sections, seed: o.seed, scope, notes,
  };
}

/** quy tắc ngắn nhắc học sinh (chỉ các cặp có luật rõ ràng) */
const RULES: Record<string, string> = {
  'c/k': 'Viết k trước e, ê, i; viết c trước các âm còn lại.',
  'g/gh': 'Viết gh trước e, ê, i; viết g trước các âm còn lại.',
  'ng/ngh': 'Viết ngh trước e, ê, i; viết ng trước các âm còn lại.',
};
