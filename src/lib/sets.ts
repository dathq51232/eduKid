// "Đổi bộ câu hỏi" và "Chọn mức độ" cho MỌI bài học.
//
// - Không có seed: dùng bộ câu gốc của bài.
// - Có seed: tạo một bộ 10 câu mới theo mức độ em chọn; cùng (bài, seed, mức) luôn ra cùng một bộ, nên tải lại trang
//   hay bấm "Làm lại" vẫn đúng bộ đó, còn "Đổi bộ câu hỏi" là seed mới.
//
// Nguồn câu:
//   - Toán (bài theo sách): sinh mới bằng bộ sinh ngẫu nhiên của chính bài (src/lib/practice) — đủ cả L1 → L5.
//   - Các bài khác: câu của bài đó + câu của các bài HỌC TRƯỚC cùng môn + câu ngân hàng (đề ôn) nằm trong phạm vi
//     kiến thức của bài (kiểm bằng scopeProblems — không vượt trước). Đề ôn tập lấy từ toàn bộ học kì của môn.

import { CONTENT_LIVE as CONTENT, contentVersion } from './content/store';
import { scopeProblems } from './content/scope';
import type { ContentLesson, Level } from './content/types';
import { generateOne, isPracticeId, practiceIdFor, signature, type GeneratedQuestion } from './practice/core';
import { makeRng, type Rng } from './practice/rng';

import { DEFAULT_COUNT, mucTable, scaleQuota, type Muc } from './basics';
export { MUC, MUC_LIST, MUC_NC, mucTable, COUNT_LIST, DEFAULT_COUNT, parseCount, parseMuc, type Muc } from './basics';
export const SET_SIZE = 10;

export type SetPick = { kind: 'demo'; id: string } | { kind: 'gen'; q: GeneratedQuestion };
export type BuiltSet = { picks: SetPick[]; note?: string };
/** Câu cần tránh (câu của bộ trước): mã câu soạn sẵn, đề câu, chữ ký câu sinh ngẫu nhiên */
export type Avoid = { ids: Set<string>; prompts: Set<string>; sigs: Set<string>; cores: Set<string> };
const NO_AVOID: Avoid = { ids: new Set(), prompts: new Set(), sigs: new Set(), cores: new Set() };
/**
 * "Lõi" của câu: đề + hình + đáp án (bỏ qua thứ tự/lựa chọn nhiễu). Hai câu cùng lõi là CÙNG một câu với học sinh
 * (vd. "\"bag\" nghĩa là gì?" chỉ khác lựa chọn sai) nên không được lặp. Câu cùng đề chung ("Tranh vẽ gì?")
 * nhưng khác tranh/đáp án thì khác lõi.
 */
export const coreSig = (q: { prompt: string; figure?: unknown; key?: unknown }) => {
  // Sắp xếp / nối / xếp nhóm: đề thường in sẵn các mảnh theo thứ tự đã xáo ("… : vào chủ nhật. / Cả nhà / …"),
  // nên cùng một câu lại ra đề khác chữ → so theo NỘI DUNG đáp án (thứ tự đúng, các cặp), không theo đề.
  const k = q.key as { order?: unknown[]; pairs?: Record<string, unknown> } | undefined;
  if (k && Array.isArray(k.order)) return JSON.stringify(['ord', k.order, q.figure ?? null]);
  if (k && k.pairs && typeof k.pairs === 'object') return JSON.stringify(['pairs', Object.entries(k.pairs).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)), q.figure ?? null]);
  return JSON.stringify([q.prompt, q.figure ?? null, q.key ?? null]);
};

const LEVELS: Level[] = [1, 2, 3, 4, 5];
const demoId = (lessonId: string, index: number) => `${lessonId}-q${index + 1}`; // trùng cách đặt mã ở demo-data.ts

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// ---------------------------------------------------------------------------
// Câu được phép dùng cho từng bài (tính một lần rồi nhớ)
// ---------------------------------------------------------------------------
type Entry = { id: string; level: Level; own: boolean; prompt: string; core: string; extra?: boolean };
const poolCache = new Map<string, Entry[]>();
let poolVer = -1;

export function eligiblePool(lessonId: string): Entry[] {
  if (poolVer !== contentVersion()) { poolCache.clear(); poolVer = contentVersion(); } // có khối / câu quản trị mới nạp
  const hit = poolCache.get(lessonId);
  if (hit) return hit;
  const target = CONTENT.find((l) => l.id === lessonId);
  if (!target) return [];
  const isReview = (l: ContentLesson) => l.kind === 'review';
  // Chỉ trong cùng học kì: đề ôn học kì 1 không lấy câu của học kì 2 (chưa học)
  const same = CONTENT.filter((l) => l.subject === target.subject && l.grade === target.grade && l.semester === target.semester);
  const bookOrder = same.filter((l) => !isReview(l));
  const posOf = (l: ContentLesson) => bookOrder.indexOf(l);
  const out: Entry[] = [];
  const seenPrompt = new Set<string>();
  for (const l of same) {
    l.questions.forEach((q, i) => {
      let ok: boolean;
      if (isReview(target)) ok = true; // đề ôn: cả học kì
      else if (!isReview(l)) ok = posOf(l) <= posOf(target); // bài này hoặc bài học trước
      else ok = scopeProblems(q, target.scope).length === 0; // câu ngân hàng: phải nằm trong phạm vi bài
      if (!ok || seenPrompt.has(q.prompt)) return;
      seenPrompt.add(q.prompt);
      out.push({ id: demoId(l.id, i), level: q.level, own: l.id === target.id, prompt: q.prompt, core: coreSig(q), ...(q.extra ? { extra: true } : {}) });
    });
  }
  poolCache.set(lessonId, out);
  return out;
}

/** Bộ sinh câu ngẫu nhiên dùng cho bài (đề ôn tập dùng bộ sinh của bài cuối học kì cùng môn) */
const REVIEW_GENERATOR: Record<string, string> = {
  toan: 'lt-toan1-kntt-b20',
  'tieng-viet': 'lt-tv1-kntt-t17',
  'tieng-anh': 'lt-ta1-gs-review2',
};
export function generatorFor(lessonId: string): string | null {
  if (isPracticeId(lessonId)) return lessonId;
  const direct = practiceIdFor(lessonId);
  if (direct) return direct;
  const l = CONTENT.find((x) => x.id === lessonId);
  return l?.kind === 'review' ? REVIEW_GENERATOR[l.subject] ?? null : null;
}
/** Toán (bài theo sách): chỉ dùng câu sinh mới; các bài khác: trộn câu soạn sẵn với câu sinh mới */
const generatorOnly = (lessonId: string) => isPracticeId(lessonId) || /^toan\d-kntt-/.test(lessonId);
const isAdvanced = (lessonId: string) => /^nc[1-5]-/.test(lessonId);
/** Chuyên đề nâng cao: bộ đổi / chọn mức KHÔNG lấy lại câu của bộ câu gốc (em đã làm bộ gốc rồi — mức nào cũng phải là câu mới) */
function withBase(lessonId: string, avoid: Avoid): Avoid {
  const own = eligiblePool(lessonId).filter((e) => e.own && !e.extra); // câu quản trị soạn thêm vẫn được dùng
  return { ...avoid, ids: new Set([...avoid.ids, ...own.map((e) => e.id)]), cores: new Set([...avoid.cores, ...own.map((e) => e.core)]) };
}

// ---------------------------------------------------------------------------
// Tạo bộ câu
// ---------------------------------------------------------------------------
export function buildSet(lessonId: string, seed: number, muc: Muc, avoid: Avoid = NO_AVOID, n: number = DEFAULT_COUNT): BuiltSet {
  const r = makeRng((seed ^ hash(`${lessonId}|${muc}`)) >>> 0);
  const plan = mucTable(lessonId)[muc];
  const quota = scaleQuota(plan.quota, n);
  const gen = generatorFor(lessonId);
  if (gen && generatorOnly(lessonId)) return withExtras(r, lessonId, generatedSet(r, gen, quota, avoid), quota, avoid);
  return mixedSet(r, lessonId, { ...plan, quota }, gen, isAdvanced(lessonId) && gen ? withBase(lessonId, avoid) : avoid);
}

/** Bài chỉ dùng bộ sinh câu (Toán theo sách): thay tối đa một nửa số câu mỗi cấp bằng câu quản trị soạn thêm cùng cấp */
function withExtras(r: Rng, lessonId: string, set: BuiltSet, quota: Partial<Record<Level, number>>, avoid: Avoid): BuiltSet {
  const extras = r.shuffle(eligiblePool(lessonId).filter((e) => e.own && e.extra && !avoid.ids.has(e.id) && !avoid.cores.has(e.core)));
  if (!extras.length) return set;
  const picks = [...set.picks];
  const used: Partial<Record<Level, number>> = {};
  for (const e of extras) {
    const cap = Math.ceil((quota[e.level] ?? 0) / 2);
    if ((used[e.level] ?? 0) >= cap) continue;
    const i = picks.findIndex((p) => p.kind === 'gen' && p.q.level === e.level);
    if (i < 0) continue;
    picks[i] = { kind: 'demo', id: e.id };
    used[e.level] = (used[e.level] ?? 0) + 1;
  }
  return { ...set, picks };
}

const REPEAT_NOTE = 'Bài này còn ít dạng câu nên có vài câu giống bộ trước.';

function generatedSet(r: Rng, gen: string, quota: Partial<Record<Level, number>>, avoid: Avoid): BuiltSet {
  const picks: SetPick[] = [];
  const seen = new Set<string>();
  let repeated = 0;
  for (const lv of LEVELS) {
    const need = quota[lv] ?? 0;
    let got = 0;
    // Lượt 1: tránh câu của bộ trước; lượt 2 (hiếm, bài ít dạng câu): cho phép lặp để đủ câu
    for (const allowRepeat of [false, true]) {
      for (let tries = 0; got < need && tries < 60; tries++) {
        const q = generateOne(gen, r.int(1, 2147483646), lv);
        if (!q) continue;
        const sig = signature(q);
        const core = coreSig(q);
        if (seen.has(sig) || seen.has(core)) continue;
        const old = avoid.sigs.has(sig) || avoid.cores.has(core);
        if (old && !allowRepeat) continue;
        seen.add(sig);
        seen.add(core);
        picks.push({ kind: 'gen', q });
        if (old) repeated++;
        got++;
      }
    }
  }
  // Bộ sinh còn ít câu khác nhau ở một cấp độ (vd. xếp câu lớp 1, bộ 20–30 câu): bù bằng câu KHÔNG TRÙNG ở cấp kề bên
  const want = LEVELS.reduce((a, lv) => a + (quota[lv] ?? 0), 0);
  for (let tries = 0; picks.length < want && tries < 400; tries++) {
    const lv = LEVELS[tries % LEVELS.length];
    if (!quota[lv] && !quota[(lv - 1) as Level] && !quota[(lv + 1) as Level]) continue;
    const q = generateOne(gen, r.int(1, 2147483646), lv);
    if (!q) continue;
    const sig = signature(q);
    const core = coreSig(q);
    if (seen.has(sig) || seen.has(core)) continue;
    seen.add(sig);
    seen.add(core);
    picks.push({ kind: 'gen', q });
  }
  picks.sort((a, b) => (a.kind === 'gen' ? a.q.level : 0) - (b.kind === 'gen' ? b.q.level : 0));
  const notes = [repeated ? REPEAT_NOTE : '', picks.length < want ? `Chủ đề này hiện có ${picks.length} câu khác nhau, nên bộ có ${picks.length} câu (không lặp câu nào).` : ''].filter(Boolean);
  return { picks, note: notes.join(' ') || undefined };
}

/**
 * Trộn: mỗi cấp độ lấy khoảng một nửa từ kho câu soạn sẵn (ưu tiên câu của chính bài), còn lại sinh mới.
 * Kho soạn sẵn thiếu câu khó (thường gặp ở tuần/unit đầu) thì bộ sinh bù đủ, nên mức Khá/Giỏi luôn đúng cấp độ.
 */
function mixedSet(r: Rng, lessonId: string, plan: { name: string; minLevel: Level; quota: Partial<Record<Level, number>> }, gen: string | null, avoid: Avoid): BuiltSet {
  // Câu soạn sẵn của bộ trước không dùng lại
  // Chuyên đề nâng cao: chỉ lấy câu soạn sẵn của CHÍNH chuyên đề (không bù câu bài thường khác chủ đề)
  const advanced = isAdvanced(lessonId);
  const pool = eligiblePool(lessonId).filter((e) => (!advanced || e.own) && !avoid.ids.has(e.id) && !avoid.prompts.has(e.prompt) && !avoid.cores.has(e.core));
  const picks: SetPick[] = [];
  const seenPrompt = new Set<string>();
  const seenSig = new Set<string>();
  let deficit = 0;
  const genOne = (lv: Level): GeneratedQuestion | null => {
    if (!gen) return null;
    for (let t = 0; t < 30; t++) {
      const q = generateOne(gen, r.int(1, 2147483646), lv);
      if (!q) return null;
      const sig = signature(q);
      const core = coreSig(q);
      if (seenSig.has(sig) || seenSig.has(core) || avoid.sigs.has(sig) || avoid.cores.has(core) || seenPrompt.has(q.prompt + JSON.stringify(q.left ?? q.options))) continue;
      if (seenPrompt.has(q.prompt) && !q.figure && !q.optionFigures && q.type !== 'ordering') continue; // trùng đề với câu soạn sẵn trong bộ
      seenSig.add(sig);
      seenSig.add(core);
      return q;
    }
    return null;
  };
  for (const lv of LEVELS) {
    const need = plan.quota[lv] ?? 0;
    if (!need) continue;
    const own = r.shuffle(pool.filter((e) => e.level === lv && e.own));
    const other = r.shuffle(pool.filter((e) => e.level === lv && !e.own));
    // Chuyên đề nâng cao: kho soạn sẵn chỉ còn câu quản trị soạn thêm (bộ gốc đã loại ở buildSet)
    const fromBank = gen ? Math.min(need, r.int(Math.floor(need / 2), Math.ceil(need / 2))) : need;
    let got = 0;
    for (const e of [...own, ...other]) {
      if (got >= fromBank) break;
      if (seenPrompt.has(e.prompt) || seenSig.has(e.core)) continue;
      seenPrompt.add(e.prompt);
      seenSig.add(e.core);
      picks.push({ kind: 'demo', id: e.id });
      got++;
    }
    while (got < need) {
      const q = genOne(lv);
      if (!q) break;
      picks.push({ kind: 'gen', q });
      got++;
    }
    // Bộ sinh không ra được câu: lấy tiếp từ kho soạn sẵn
    for (const e of [...own, ...other]) {
      if (got >= need) break;
      if (seenPrompt.has(e.prompt) || seenSig.has(e.core)) continue;
      seenPrompt.add(e.prompt);
      seenSig.add(e.core);
      picks.push({ kind: 'demo', id: e.id });
      got++;
    }
    deficit += need - got;
  }
  if (deficit <= 0) return { picks };
  // Vẫn thiếu: bù bằng câu mức thấp hơn (có ghi chú)
  const min = plan.minLevel;
  let added = 0;
  for (const lv of [...LEVELS].reverse()) {
    if (deficit <= 0) break;
    if (lv >= min && (plan.quota[lv] ?? 0) > 0) continue;
    for (const e of r.shuffle(pool.filter((x) => x.level === lv))) {
      if (deficit <= 0) break;
      if (seenPrompt.has(e.prompt) || seenSig.has(e.core)) continue;
      seenPrompt.add(e.prompt);
      seenSig.add(e.core);
      picks.push({ kind: 'demo', id: e.id });
      deficit--;
      added++;
    }
  }
  // Còn thiếu mà có bộ sinh: sinh thêm câu KHÔNG TRÙNG, ưu tiên cấp độ của mức rồi đến cấp LIỀN KỀ
  // (trên mức trước, dưới mức sau) — không để câu L1 lọt vào bộ Đỉnh cao khi còn câu L2, L3
  const inQuota = LEVELS.filter((lv) => (plan.quota[lv] ?? 0) > 0);
  const top = inQuota.length ? inQuota[inQuota.length - 1] : 5;
  const fillOrder = [...[...inQuota].reverse(), ...LEVELS.filter((lv) => lv > top), ...LEVELS.filter((lv) => lv < min).reverse()];
  for (const lv of fillOrder) {
    for (let t = 0; gen && deficit > 0 && t < 60; t++) {
      const q = genOne(lv);
      if (!q) continue;
      picks.push({ kind: 'gen', q });
      deficit--;
      if (lv < min) added++;
    }
  }
  // Hết câu mới thật sự (bài rất ít câu, không có bộ sinh): đành dùng lại câu của bộ trước để đủ bộ
  let repeated = 0;
  if (deficit > 0) {
    for (const e of r.shuffle(eligiblePool(lessonId).filter((x) => !advanced || x.own))) {
      if (deficit <= 0) break;
      if (seenPrompt.has(e.prompt) || seenSig.has(e.core)) continue;
      seenPrompt.add(e.prompt);
      seenSig.add(e.core);
      picks.push({ kind: 'demo', id: e.id });
      deficit--;
      repeated++;
    }
  }
  // Vẫn thiếu: sinh câu được phép giống bộ TRƯỚC (vẫn không trùng câu nào trong bộ này)
  for (let t = 0; gen && deficit > 0 && t < 300; t++) {
    const q = generateOne(gen, r.int(1, 2147483646), LEVELS[t % LEVELS.length]);
    if (!q) continue;
    const sig = signature(q);
    const core = coreSig(q);
    if (seenSig.has(sig) || seenSig.has(core)) continue;
    seenSig.add(sig);
    seenSig.add(core);
    picks.push({ kind: 'gen', q });
    deficit--;
    repeated++;
  }
  const notes = [
    added && min > 1 ? `Bài này chưa có đủ câu khó theo mức ${plan.name}, nên có thêm ${added} câu mức thấp hơn.` : '',
    repeated ? REPEAT_NOTE : '',
    deficit > 0 ? `Chủ đề này hiện có ${picks.length} câu khác nhau, nên bộ có ${picks.length} câu (không lặp câu nào).` : '',
  ].filter(Boolean);
  return { picks, note: notes.join(' ') || undefined };
}
