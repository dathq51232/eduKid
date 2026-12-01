// Chuyên đề nâng cao TIẾNG VIỆT LỚP 1 — theo các dạng bài hay gặp trong tài liệu ôn sân chơi Tiếng Việt lớp 1
// (vần và tiếng chứa vần ~14%, âm đầu dễ lẫn ~24%, ghép hình – xếp chữ ~10%, thành ngữ – tục ngữ ~2%).
// Chỉ học DẠNG bài; từ ngữ, câu văn, đoạn thơ do EduChain Kids tự soạn (không chép tài liệu). Thành ngữ, tục ngữ là kho tàng dân gian.
// Vần của mỗi tiếng tính bằng parseSyllable (âm đầu – vần – thanh) nên đáp án luôn đúng, không gõ tay.

import type { Level } from '../../content/types';
import { ONSETS, RIMES, parseSyllable } from '../../content/viet-inventory';
import { Q, type Meta } from '../kit';
import type { Rng } from '../rng';
import type { Tpl, TplPool } from './lessons';

const meta = (l: Level, o: string, f: string, e: string, s?: string, k?: string): Meta => ({ o, f, l, e, s, k });
const q = (s: string) => `“${s}”`;
/** các tiếng (bỏ dấu câu, viết thường) */
const sylls = (text: string) => text.toLowerCase().replace(/[.,!?;:“”"()…–-]/g, ' ').split(/\s+/).filter(Boolean);
const rimeOf = (w: string) => parseSyllable(w)?.rime ?? null;
const rimesOf = (text: string) => new Set(sylls(text).map(rimeOf).filter((x): x is string => !!x));
const countRime = (text: string, r: string) => sylls(text).filter((w) => rimeOf(w) === r).length;

// =========================================================================================
// 1. VẦN VÀ TIẾNG CHỨA VẦN
// =========================================================================================
/** Từ ngữ quen thuộc lớp 1 (tự chọn) */
const WORDS = [
  'quả cam', 'quả chuối', 'quả xoài', 'quả bưởi', 'quả dừa', 'quả nho', 'quả na', 'quả mít', 'quả táo', 'quả lê',
  'con mèo', 'con gà', 'con vịt', 'con ngựa', 'con trâu', 'con voi', 'con hươu', 'con khỉ', 'con sóc', 'con thỏ',
  'con cua', 'con ốc', 'con tôm', 'con chim', 'con bướm', 'con ong', 'con kiến', 'con nhện', 'con rùa', 'con chuột',
  'cái bàn', 'cái ghế', 'cái thước', 'cái bút', 'cái cặp', 'cái nón', 'cái chổi', 'cái giường', 'cái đèn', 'cái bảng',
  'cây bàng', 'cây tre', 'cây xoan', 'cây chuối', 'bông sen', 'bông súng', 'hoa hồng', 'hoa cúc', 'hoa mai', 'hoa đào',
  'mặt trời', 'mặt trăng', 'ngôi sao', 'đám mây', 'cơn mưa', 'cầu vồng', 'dòng sông', 'ngọn núi', 'cánh đồng', 'biển xanh',
  'bánh mì', 'bánh chưng', 'xôi gấc', 'canh cua', 'cơm nắm', 'kẹo dẻo', 'sữa chua', 'nước cam', 'chè đỗ', 'bánh cuốn',
  'xe đạp', 'máy bay', 'tàu thủy', 'ô tô', 'xe khách', 'thuyền buồm', 'diều giấy', 'búp bê', 'gấu bông', 'quả bóng',
  'chăm chỉ', 'ngoan ngoãn', 'vui vẻ', 'siêng năng', 'thông minh', 'xinh xắn', 'lễ phép', 'gọn gàng', 'sạch sẽ', 'khỏe mạnh',
  'ông nội', 'bà ngoại', 'bố mẹ', 'anh trai', 'chị gái', 'em bé', 'cô giáo', 'bạn thân', 'cả nhà', 'hàng xóm',
];
/** Các vần dễ lẫn với nhau (làm đáp án nhiễu) */
const NEAR: string[][] = [
  ['an', 'ang', 'anh', 'am'], ['ăn', 'ăng', 'ăm'], ['ân', 'âng', 'âm'], ['en', 'eng', 'em'], ['ên', 'ênh', 'êm'],
  ['in', 'inh', 'im'], ['on', 'ong', 'om'], ['ôn', 'ông', 'ôm'], ['ơn', 'ơm', 'ơi'], ['un', 'ung', 'um'], ['ưn', 'ưng', 'ưu'],
  ['iên', 'iêng', 'iêm'], ['uôn', 'uông', 'uôm'], ['ươn', 'ương', 'ươm'], ['at', 'ac', 'ach'], ['ăt', 'ăc', 'ăp'], ['ât', 'âc', 'âp'],
  ['ot', 'oc', 'op'], ['ôt', 'ôc', 'ôp'], ['ut', 'uc', 'up'], ['it', 'ich', 'ip'], ['ưt', 'ưc', 'ươc'], ['iêt', 'iêc', 'iêp'],
  ['uôt', 'uôc', 'uôi'], ['ươt', 'ươc', 'ươi'], ['ai', 'ay', 'ây'], ['oi', 'ôi', 'ơi'], ['ui', 'ưi', 'uôi'], ['ao', 'au', 'âu'],
  ['eo', 'êu', 'iu'], ['ia', 'ua', 'ưa'], ['oa', 'oe', 'uê'], ['a', 'ă', 'â'], ['o', 'ô', 'ơ'], ['u', 'ư', 'ua'], ['e', 'ê', 'i'],
  ['uy', 'ui', 'uya'], ['oan', 'oang', 'oanh'], ['ep', 'êp', 'ip'], ['anh', 'ach', 'ang'], ['inh', 'ich', 'in'], ['ươu', 'iêu', 'ưu'],
];
// chỉ giữ vần có trong sách lớp 1 (bỏ ă, â, eng, ưn… không đứng riêng làm vần)
const ALL_RIMES = [...new Set(NEAR.flat())].filter((x) => x in RIMES);
/** 3 vần nhiễu cho vần r: ưu tiên vần gần âm, thiếu thì lấy vần khác bất kỳ; luôn khác r và khác các vần cấm */
function nearRimes(r: Rng, rime: string, ban: Set<string> = new Set()): string[] {
  const near = [...new Set(NEAR.filter((g) => g.includes(rime)).flat())].filter((x) => x !== rime && !ban.has(x) && x in RIMES);
  const rest = ALL_RIMES.filter((x) => x !== rime && !ban.has(x) && !near.includes(x));
  return [...r.shuffle(near), ...r.shuffle(rest)].slice(0, 3);
}
/** Câu tự soạn (đọc được với vốn vần lớp 1) */
const SENTS = [
  'Bé đi học sớm.', 'Mẹ mua cá ở chợ.', 'Đàn vịt bơi trên ao.', 'Bố trồng cây bàng.', 'Chị Lan hái hoa.', 'Ông kể chuyện cổ tích.',
  'Mèo con nằm sưởi nắng.', 'Gió thổi lá bay vèo.', 'Bé tưới nước cho cây.', 'Hà vẽ ông mặt trời.', 'Cún con vẫy đuôi mừng.',
  'Bà nấu canh cua.', 'Bầu trời trong xanh.', 'Em quét nhà giúp mẹ.', 'Chú gà trống gáy vang.', 'Bạn Minh chăm học.',
  'Cô giáo dạy em đọc.', 'Đôi bạn đi chơi công viên.', 'Bé cất đồ chơi gọn gàng.', 'Nhà em có vườn rau.', 'Mưa rơi tí tách.',
  'Thỏ con ăn cà rốt.', 'Trăng rằm tròn vành vạnh.', 'Bé xếp hàng ngay ngắn.', 'Hoa sen nở thơm ngát.', 'Bố đọc báo buổi sáng.',
];
/** Đoạn thơ bốn dòng tự soạn */
const POEMS = [
  'Sáng nay trời nắng\nBé dắt xe ra\nChào ông chào bà\nBé đi học sớm',
  'Mèo con lười biếng\nNằm sưởi bên hiên\nChuột kêu rúc rích\nMèo vẫn ngủ yên',
  'Đàn vịt lon ton\nXuống ao bơi lội\nCạc cạc gọi nhau\nVui ơi là vui',
  'Cây bàng sân trường\nLá xanh mát rượi\nChúng em vui chơi\nDưới tán bàng tươi',
  'Mưa rơi lộp độp\nẾch kêu ộp ộp\nCây cối hả hê\nĐón mưa mùa hè',
  'Ông trăng tròn tròn\nTreo trên ngọn tre\nBé ngồi lắng nghe\nBà kể chuyện xưa',
];
const VO = 'V1.AM.03';

/** L1: Tiếng X có vần gì? */
const vanCuaTieng: Tpl = (r, c, l) => {
  const w = r.pick(WORDS);
  const s = r.pick(sylls(w).filter((x) => x !== 'con' && x !== 'cái' && x !== 'quả'));
  const rime = s && rimeOf(s);
  if (!rime) return null;
  const opts = r.shuffle([rime, ...nearRimes(r, rime)]);
  return Q.sc(`Tiếng ${q(s)} trong ${q(w)} có vần gì?`, opts, rime, meta(l, VO, 'TV.GHEPVAN',
    `Tách tiếng ${q(s)}: bỏ âm đầu và dấu thanh, còn lại vần ${q(rime)}.`, `Đánh vần: ${s} → vần ${rime}.`, 'van_tieng'));
};
/** L2: Các từ sau có chung vần gì? (đúng một vần chung) */
const vanChung: Tpl = (r, c, l) => {
  for (let t = 0; t < 40; t++) {
    const rime = rimeOf(r.pick(sylls(r.pick(WORDS))));
    if (!rime) continue;
    const has = r.shuffle(WORDS.filter((w) => rimesOf(w).has(rime)));
    if (has.length < 3) continue;
    const three = has.slice(0, 3);
    const common = [...rimesOf(three[0])].filter((x) => three.every((w) => rimesOf(w).has(x)));
    // đúng một vần chung, và tiếng mang vần đó phải khác nhau (không lấy "quả… quả… quả…")
    const carriers = new Set(three.flatMap((w) => sylls(w).filter((x) => rimeOf(x) === rime)));
    if (common.length !== 1 || carriers.size < 3) continue;
    const opts = r.shuffle([rime, ...nearRimes(r, rime)]);
    return Q.sc(`Các từ ngữ sau có chung vần gì? ${three.join(', ')}`, opts, rime, meta(l, VO, 'TV.GHEPVAN',
      `Cả ba từ đều có tiếng chứa vần ${q(rime)}.`, three.map((w) => `${w}: ${sylls(w).filter((x) => rimeOf(x) === rime).join(', ')}`).join('\n'), 'van_chung'));
  }
  return null;
};
/** L2–L3: Từ nào chứa tiếng có vần R? (đúng 1 từ) */
const tuChuaVan: Tpl = (r, c, l) => {
  for (let t = 0; t < 40; t++) {
    const rime = rimeOf(r.pick(sylls(r.pick(WORDS))));
    if (!rime) continue;
    const yes = WORDS.filter((w) => rimesOf(w).has(rime));
    const no = WORDS.filter((w) => !rimesOf(w).has(rime) && [...rimesOf(w)].some((x) => NEAR.some((g) => g.includes(x) && g.includes(rime))));
    const pool = no.length >= 3 ? no : WORDS.filter((w) => !rimesOf(w).has(rime));
    if (!yes.length || pool.length < 3) continue;
    const ans = r.pick(yes);
    const opts = r.shuffle([ans, ...r.sample(pool, 3)]);
    return Q.sc(`Từ ngữ nào chứa tiếng có vần ${q(rime)}?`, opts, ans, meta(l, VO, 'TV.GHEPVAN',
      `${q(ans)} có tiếng ${q(sylls(ans).find((x) => rimeOf(x) === rime)!)} chứa vần ${q(rime)}.`, 'Đánh vần từng tiếng, tìm tiếng có đúng vần đề hỏi (cẩn thận vần gần giống).', 'van_tim'));
  }
  return null;
};
/** L3: Chọn TẤT CẢ từ chứa tiếng có vần R */
const tatCaChuaVan: Tpl = (r, c, l) => {
  for (let t = 0; t < 40; t++) {
    const rime = rimeOf(r.pick(sylls(r.pick(WORDS))));
    if (!rime) continue;
    const yes = WORDS.filter((w) => rimesOf(w).has(rime));
    const no = WORDS.filter((w) => !rimesOf(w).has(rime));
    if (yes.length < 2) continue;
    const pick = r.sample(yes, Math.min(3, yes.length));
    const opts = r.shuffle([...pick, ...r.sample(no, 6 - pick.length)]);
    return Q.mc(`Chọn TẤT CẢ các từ ngữ có tiếng chứa vần ${q(rime)}: ${opts.join(', ')}`, opts, pick, meta(l, VO, 'TV.GHEPVAN',
      `Các từ có vần ${q(rime)}: ${pick.join(', ')}.`, 'Đánh vần lần lượt từng tiếng của mỗi từ.', 'van_tim'));
  }
  return null;
};
/** L3: Xếp từ vào nhóm theo vần (Hộp màu) */
const xepNhomVan: Tpl = (r, c, l) => {
  for (let t = 0; t < 60; t++) {
    const g = r.pick(NEAR).filter((x) => x in RIMES);
    if (g.length < 2) continue;
    const [a, b] = r.sample(g, 2);
    const ya = WORDS.filter((w) => rimesOf(w).has(a) && !rimesOf(w).has(b));
    const yb = WORDS.filter((w) => rimesOf(w).has(b) && !rimesOf(w).has(a));
    if (ya.length < 2 || yb.length < 2) continue;
    const items: [string, string][] = [...r.sample(ya, 2).map((w) => [w, `vần ${a}`] as [string, string]), ...r.sample(yb, 2).map((w) => [w, `vần ${b}`] as [string, string])];
    return Q.grp(`Xếp mỗi từ vào hộp có vần đúng với một tiếng trong từ đó.`, [`vần ${a}`, `vần ${b}`], r.shuffle(items), meta(l, VO, 'TV.GHEPVAN',
      items.map(([w, box]) => `${w} → ${box}`).join('; ') + '.', `Hai vần ${q(a)} và ${q(b)} gần giống nhau: đọc chậm, nghe kỹ phần cuối của tiếng.`, 'van_nhom'));
  }
  return null;
};
/** L4: Đoạn thơ có mấy tiếng chứa vần R? */
const demVanTho: Tpl = (r, c, l) => {
  for (let t = 0; t < 30; t++) {
    const poem = r.pick(POEMS);
    const counts = new Map<string, number>();
    for (const w of sylls(poem)) { const x = rimeOf(w); if (x) counts.set(x, (counts.get(x) ?? 0) + 1); }
    const cand = [...counts].filter(([, n]) => n >= 2 && n <= 5);
    if (!cand.length) continue;
    const [rime, n] = r.pick(cand);
    const opts = r.shuffle([n, n - 1, n + 1, n + 2].map(String));
    const which = sylls(poem).filter((w) => rimeOf(w) === rime);
    return Q.sc(`Đọc đoạn thơ:\n${poem}\nTrong đoạn thơ có mấy tiếng chứa vần ${q(rime)}?`, opts, String(n), meta(l, VO, 'TV.GHEPVAN',
      `Có ${n} tiếng chứa vần ${q(rime)}: ${which.join(', ')}.`, 'Đọc từng dòng, gạch chân tiếng có vần đề hỏi rồi đếm (tiếng lặp lại cũng đếm).', 'van_dem'));
  }
  return null;
};
/** L5: Câu nào có ĐÚNG 2 tiếng chứa vần R? */
const cauHaiTieng: Tpl = (r, c, l) => {
  for (let t = 0; t < 60; t++) {
    const s = r.pick(SENTS);
    const rimes = [...rimesOf(s)].filter((x) => countRime(s, x) === 2);
    if (!rimes.length) continue;
    const rime = r.pick(rimes);
    const others = SENTS.filter((x) => x !== s && countRime(x, rime) !== 2);
    const near1 = others.filter((x) => countRime(x, rime) === 1);
    const pool = [...r.shuffle(near1), ...r.shuffle(others.filter((x) => !near1.includes(x)))].slice(0, 3);
    if (pool.length < 3) continue;
    const opts = r.shuffle([s, ...pool]);
    return Q.sc(`Câu nào có ĐÚNG HAI tiếng chứa vần ${q(rime)}?`, opts, s, meta(l, 'V1.DOC.02', 'TV.GHEPVAN',
      `${q(s)} có hai tiếng chứa vần ${q(rime)}: ${sylls(s).filter((w) => rimeOf(w) === rime).join(', ')}.`, 'Đếm số tiếng chứa vần ở từng câu; câu chỉ có một tiếng là câu bẫy.', 'van_cau'));
  }
  return null;
};
export const TV1_VAN: TplPool = {
  1: [vanCuaTieng], 2: [vanChung, tuChuaVan], 3: [tatCaChuaVan, xepNhomVan, vanChung], 4: [demVanTho, xepNhomVan], 5: [cauHaiTieng, demVanTho],
};

// =========================================================================================
// 2. ÂM ĐẦU DỄ LẪN: r/d/gi, s/x, ch/tr, l/n
// =========================================================================================
/** Một cụm từ có tiếng dễ viết sai: p cụm từ, w tiếng đó, on chữ đầu (hoặc 'hỏi' / 'ngã' với nhóm dấu thanh), fam nhóm dễ lẫn */
export type Head = { p: string; w: string; on: string; fam: string[] };
export const H = (fam: string, list: [string, string, string][]): Head[] => list.map(([p, w, on]) => ({ p, w, on, fam: fam.split('/') }));
/** Câu văn tự soạn có đúng một tiếng dễ viết sai: [câu, tiếng, chữ đầu / dấu đúng, chữ đầu / dấu sai] */
export type SpellSent = [string, string, string, string];
const HEADS: Head[] = [
  ...H('r/d/gi', [['cái rổ', 'rổ', 'r'], ['con rùa', 'rùa', 'r'], ['mớ rau', 'rau', 'r'], ['con rắn', 'rắn', 'r'], ['con dê', 'dê', 'd'],
    ['quả dừa', 'dừa', 'd'], ['đôi dép', 'dép', 'd'], ['giỏ hoa', 'giỏ', 'gi'], ['cái giường', 'giường', 'gi'], ['đôi giày', 'giày', 'gi'], ['gió thổi', 'gió', 'gi']]),
  ...H('s/x', [['xe đạp', 'xe', 'x'], ['xà phòng', 'xà', 'x'], ['xôi gấc', 'xôi', 'x'], ['xinh xắn', 'xinh', 'x'], ['sư tử', 'sư', 's'],
    ['quả sấu', 'sấu', 's'], ['sân trường', 'sân', 's'], ['con sóc', 'sóc', 's']]),
  ...H('ch/tr', [['con trâu', 'trâu', 'tr'], ['cây tre', 'tre', 'tr'], ['ông trăng', 'trăng', 'tr'], ['cái trống', 'trống', 'tr'], ['chú chó', 'chó', 'ch'],
    ['quả chuối', 'chuối', 'ch'], ['cái chổi', 'chổi', 'ch'], ['chim sẻ', 'chim', 'ch']]),
  ...H('l/n', [['quả na', 'na', 'n'], ['cái nón', 'nón', 'n'], ['nước mát', 'nước', 'n'], ['nắng vàng', 'nắng', 'n'], ['lá cây', 'lá', 'l'],
    ['con lợn', 'lợn', 'l'], ['lúa chín', 'lúa', 'l'], ['lọ hoa', 'lọ', 'l']]),
  // quy tắc chính tả: k, gh, ngh đứng trước e, ê, i; c, g, ng đứng trước các âm còn lại
  ...H('c/k', [['con kiến', 'kiến', 'k'], ['cái kéo', 'kéo', 'k'], ['thước kẻ', 'kẻ', 'k'], ['kể chuyện', 'kể', 'k'],
    ['con cá', 'cá', 'c'], ['bãi cỏ', 'cỏ', 'c'], ['cái cốc', 'cốc', 'c'], ['quả cam', 'cam', 'c']]),
  ...H('g/gh', [['cái ghế', 'ghế', 'gh'], ['ghế đá', 'ghế', 'gh'], ['ghé thăm', 'ghé', 'gh'], ['con gà', 'gà', 'g'],
    ['bàn gỗ', 'gỗ', 'g'], ['gấu bông', 'gấu', 'g'], ['gói quà', 'gói', 'g']]),
  ...H('ng/ngh', [['củ nghệ', 'nghệ', 'ngh'], ['nghe nhạc', 'nghe', 'ngh'], ['nghỉ ngơi', 'nghỉ', 'ngh'], ['bắp ngô', 'ngô', 'ng'],
    ['ngõ nhỏ', 'ngõ', 'ng'], ['con ngựa', 'ngựa', 'ng'], ['ngủ ngon', 'ngủ', 'ng']]),
];
/** nhóm theo quy tắc chính tả (k, gh, ngh trước e, ê, i) */
const RULE_FAM: Record<string, string> = {
  'c/k': 'k đứng trước e, ê, i; c đứng trước các âm còn lại (a, o, ô, ơ, u, ư…)',
  'g/gh': 'gh đứng trước e, ê, i; g đứng trước các âm còn lại',
  'ng/ngh': 'ngh đứng trước e, ê, i; ng đứng trước các âm còn lại',
  'hỏi/ngã': 'đọc chậm, nhớ mặt chữ của từ quen; dấu hỏi giọng đi lên rồi gãy, dấu ngã giọng ngân và nặng hơn',
};
const TONE = new Set(['hỏi', 'ngã']);
/** đổi dấu hỏi ↔ dấu ngã trên một tiếng */
const toggleTone = (w: string) => w.normalize('NFD').replace(/[̉̃]/, (m) => (m === '̉' ? '̃' : '̉')).normalize('NFC');
/** tiếng w viết sai: đổi chữ đầu `on` thành `to`, hoặc đổi dấu hỏi / ngã */
const swapWord = (w: string, on: string, to: string) => (TONE.has(on) ? toggleTone(w) : to + w.slice(on.length));
const wrongPhrase = (h: Head, to: string) => h.p.replace(h.w, swapWord(h.w, h.on, to));
const wrongOns = (h: Head) => h.fam.filter((x) => x !== h.on);
const mark = (on: string) => (TONE.has(on) ? `dấu ${on}` : `chữ ${on}`);
const famWhy = (h: Head) => RULE_FAM[h.fam.join('/')] ? `Quy tắc: ${RULE_FAM[h.fam.join('/')]}.` : `Phân biệt ${h.fam.join(' / ')}: nhớ mặt chữ của từ quen, đọc to cả cụm từ để kiểm tra nghĩa.`;
const blank = (h: Head) => h.p.replace(h.w, `…${h.w.slice(h.on.length)}`);
/** đổi tiếng w trong câu (chỉ thay đúng một lần, giữ chữ hoa đầu câu) */
const wrongSent = ([s, w, on, bad]: SpellSent) => {
  const ws = s.split(' ');
  const k = ws.findIndex((x) => x.replace(/[.,!?]$/, '') === w);
  if (k < 0) return s;
  ws[k] = ws[k].replace(w, swapWord(w, on, bad));
  return ws.join(' ');
};

/**
 * Bộ dạng bài chính tả dùng chung mọi khối: chọn cách viết đúng, điền chữ đầu, tìm từ viết sai, xếp hộp chữ cái,
 * điền hai chỗ chấm, chọn tất cả từ viết đúng, tìm câu có từ viết sai. `o` = mã yêu cầu cần đạt theo khối.
 * Nhóm dấu hỏi / ngã chỉ dùng ở các dạng không cần "điền chữ đầu".
 */
export function spellPool(heads: Head[], sents: SpellSent[], o: (grade: number) => string): TplPool {
  const onset = heads.filter((h) => !TONE.has(h.on));
  // nhóm dùng được cho hộp chữ / hai chỗ chấm: mỗi chữ đầu có ít nhất 2 cụm từ
  const fams = [...new Set(onset.map((h) => h.fam.join('/')))].filter((f) => f.split('/').every((on) => onset.filter((h) => h.fam.join('/') === f && h.on === on).length >= 2));
  const M = (c: { grade: number }, l: Level, e: string, s: string) => meta(l, o(c.grade), 'TV.CHINHTA', e, s, 'am_dau');
  /** L1: Chọn cách viết đúng (2 lựa chọn) */
  const pick: Tpl = (r, c, l) => {
    const h = r.pick(heads);
    const bad = wrongPhrase(h, r.pick(wrongOns(h)));
    return Q.sc(`Chọn cách viết đúng:`, r.shuffle([h.p, bad]), h.p, M(c, l, `Viết đúng là ${q(h.p)} (${mark(h.on)}).`, famWhy(h)));
  };
  /** L2: Điền chữ đầu còn thiếu */
  const fill: Tpl = (r, c, l) => {
    const h = r.pick(onset);
    return Q.sc(`Chọn chữ thích hợp điền vào chỗ chấm: ${blank(h)}`, [...h.fam], h.on, M(c, l, `Viết là ${q(h.p)}.`, famWhy(h)));
  };
  /** L3: Tìm cụm từ viết SAI trong 4 cụm */
  const findWrong: Tpl = (r, c, l) => {
    const [bad, ...ok] = r.sample(heads, 4);
    const w = wrongPhrase(bad, r.pick(wrongOns(bad)));
    const opts = r.shuffle([w, ...ok.map((x) => x.p)]);
    if (new Set(opts).size < 4) return null;
    return Q.sc(`Từ ngữ nào viết SAI chính tả?`, opts, w, M(c, l, `${q(w)} viết sai, phải viết ${q(bad.p)}.`, famWhy(bad)));
  };
  /** L3: Xếp vào hộp chữ đầu đúng (Hộp màu) */
  const group: Tpl = (r, c, l) => {
    if (!fams.length) return null;
    const fam = r.pick(fams.filter((f) => f !== 'r/d/gi').length ? fams.filter((f) => f !== 'r/d/gi') : fams).split('/');
    const list = onset.filter((h) => h.fam.join('/') === fam.join('/'));
    const items: [string, string][] = [];
    for (const on of fam) for (const h of r.sample(list.filter((x) => x.on === on), 2)) items.push([blank(h), `chữ ${on}`]);
    if (items.length < 4) return null;
    return Q.grp(`Xếp mỗi từ vào hộp chữ cái đúng để điền vào chỗ chấm.`, fam.map((x) => `chữ ${x}`), r.shuffle(items), M(c, l,
      items.map(([a, b]) => `${a} → ${b}`).join('; ') + '.', `Đọc cả cụm từ, nhớ mặt chữ của từ quen.`));
  };
  /** L4: Chọn cặp chữ lần lượt điền vào hai chỗ chấm */
  const two: Tpl = (r, c, l) => {
    if (!fams.length) return null;
    const fam = r.pick(fams);
    const [a, b] = r.sample(onset.filter((h) => h.fam.join('/') === fam), 2);
    const right = `${a.on} – ${b.on}`;
    const all = a.fam.flatMap((x) => a.fam.map((y) => `${x} – ${y}`)).filter((x) => x !== right);
    const opts = r.shuffle([right, ...r.sample(all, 3)]);
    return Q.sc(`Chọn chữ thích hợp lần lượt điền vào chỗ chấm: ${blank(a)}; ${blank(b)}`, opts, right, M(c, l, `Viết là ${q(a.p)} và ${q(b.p)}.`, famWhy(a)));
  };
  /** L5: Chọn TẤT CẢ cụm từ viết đúng */
  const allRight: Tpl = (r, c, l) => {
    const picks = r.sample(heads, 5);
    const nBad = r.int(2, 3);
    const items = picks.map((h, i) => (i < nBad ? { t: wrongPhrase(h, r.pick(wrongOns(h))), ok: false } : { t: h.p, ok: true }));
    const opts = r.shuffle(items.map((x) => x.t));
    if (new Set(opts).size < 5) return null;
    const right = items.filter((x) => x.ok).map((x) => x.t);
    return Q.mc(`Chọn TẤT CẢ các từ ngữ viết đúng chính tả: ${opts.join(', ')}`, opts, right, M(c, l,
      `Viết đúng: ${right.join(', ')}.`, `Đọc to từng cụm, nhớ mặt chữ (${[...new Set(picks.map((h) => h.fam.join('/')))].join(', ')}).`));
  };
  /** L4–L5: Câu nào có từ viết SAI chính tả? */
  const sentWrong: Tpl = (r, c, l) => {
    const [bad, ...ok] = r.sample(sents, 4);
    const w = wrongSent(bad);
    if (w === bad[0]) return null;
    const opts = r.shuffle([w, ...ok.map((x) => x[0])]);
    return Q.sc('Câu nào dưới đây có từ viết SAI chính tả?', opts, w, M(c, l,
      `Câu ${q(w)} viết sai ${q(swapWord(bad[1], bad[2], bad[3]))}, phải viết ${q(bad[1])}: ${q(bad[0])}`, 'Đọc chậm từng tiếng trong câu, chú ý chữ đầu và dấu thanh của tiếng dễ lẫn.'));
  };
  return { 1: [pick], 2: [fill, pick], 3: [findWrong, group], 4: [two, group, sentWrong], 5: [allRight, two, sentWrong] };
}

/** Câu văn tự soạn, mỗi câu có đúng một tiếng "dễ viết sai"; đổi chữ đầu của tiếng đó luôn ra chữ sai (không ra từ có nghĩa khác) */
const SPELL_SENTS: SpellSent[] = [
  ['Bà nhổ cỏ ngoài vườn.', 'cỏ', 'c', 'k'], ['Bé cất cốc vào tủ.', 'cốc', 'c', 'k'], ['Mẹ mua củ nghệ ở chợ.', 'nghệ', 'ngh', 'ng'],
  ['Em ngồi nghe cô kể chuyện.', 'nghe', 'ngh', 'ng'], ['Con gà trống gáy sáng.', 'gà', 'g', 'gh'], ['Ông ngồi trên ghế gỗ.', 'ghế', 'gh', 'g'],
  ['Bé tô màu con kiến.', 'kiến', 'k', 'c'], ['Bạn Lan có thước kẻ mới.', 'kẻ', 'k', 'c'], ['Bé quét sân trường.', 'trường', 'tr', 'ch'],
  ['Bé đi đôi dép mới.', 'dép', 'd', 'r'], ['Chú chó vẫy đuôi.', 'chó', 'ch', 'tr'], ['Bé ăn bắp ngô.', 'ngô', 'ng', 'ngh'],
];
export const TV1_AM_DAU: TplPool = spellPool(HEADS, SPELL_SENTS, () => 'V1.AM.04');

// =========================================================================================
// 3. GHÉP HÌNH – XẾP CHỮ THÀNH TIẾNG
// =========================================================================================
/** [hình, tên, tiếng chính của tên] */
const PICS: [string, string, string][] = [
  ['🐱', 'con mèo', 'mèo'], ['🐶', 'con chó', 'chó'], ['🐔', 'con gà', 'gà'], ['🦆', 'con vịt', 'vịt'], ['🐴', 'con ngựa', 'ngựa'],
  ['🐟', 'con cá', 'cá'], ['🐢', 'con rùa', 'rùa'], ['🐰', 'con thỏ', 'thỏ'], ['🐝', 'con ong', 'ong'], ['🐘', 'con voi', 'voi'],
  ['🦀', 'con cua', 'cua'], ['🐌', 'con ốc', 'ốc'], ['🍊', 'quả cam', 'cam'], ['🍌', 'quả chuối', 'chuối'], ['🍉', 'dưa hấu', 'dưa'],
  ['🌙', 'mặt trăng', 'trăng'], ['⭐', 'ngôi sao', 'sao'], ['🌧', 'cơn mưa', 'mưa'], ['🌈', 'cầu vồng', 'vồng'], ['🚲', 'xe đạp', 'đạp'],
  ['✈', 'máy bay', 'bay'], ['⛵', 'thuyền buồm', 'buồm'], ['🎈', 'bóng bay', 'bóng'], ['🪁', 'cánh diều', 'diều'], ['🏠', 'ngôi nhà', 'nhà'],
  ['🌸', 'bông hoa', 'hoa'], ['🌲', 'cây thông', 'thông'], ['📚', 'quyển sách', 'sách'], ['✏', 'bút chì', 'chì'], ['🪑', 'cái ghế', 'ghế'],
];
const NO = 'V1.DOC.01';
/** L1 (3 cặp) / L4 (4 cặp, lưới Mảnh ghép): nối hình với tên */
const picName = (n: number, grid: boolean): Tpl => (r, c, l) => {
  const ps = r.sample(PICS, n);
  const pairs = ps.map(([e, name]) => [e, name] as [string, string]);
  const m = meta(l, NO, 'TV.NOITU', pairs.map(([a, b]) => `${a} – ${b}`).join('; ') + '.', 'Nhìn hình, nói tên sự vật rồi tìm thẻ chữ đúng.', 'noi_hinh');
  return grid ? Q.grid('Ghép mỗi hình với tên đúng của nó.', pairs, m) : Q.mt('Nối mỗi hình với tên đúng của nó.', pairs, m);
};
/** L2: nối hình với vần có trong tiếng chính (các vần khác nhau) */
const picRime: Tpl = (r, c, l) => {
  for (let t = 0; t < 40; t++) {
    const ps = r.sample(PICS, 3);
    const rimes = ps.map(([, , s]) => rimeOf(s));
    if (rimes.some((x) => !x) || new Set(rimes).size < 3) continue;
    const pairs = ps.map(([e], i) => [e, `vần ${rimes[i]}`] as [string, string]);
    return Q.mt('Nối mỗi hình với vần có trong tên của nó.', pairs, meta(l, VO, 'TV.NOITU',
      ps.map(([e, name, s], i) => `${e} ${name}: tiếng ${q(s)} có vần ${rimes[i]}`).join('; ') + '.', 'Nói tên hình, đánh vần tiếng chính để tìm vần.', 'noi_van'));
  }
  return null;
};
/** L3: sắp xếp chữ cái thành tiếng (tên hình) — chỉ dùng tiếng có các chữ cái khác nhau */
const letters = (w: string) => [...w.normalize('NFC')];
const picSpell: Tpl = (r, c, l) => {
  // chữ cái nào cũng phải là âm đọc được một mình (bỏ tiếng có "p" đứng riêng…)
  const readable = (x: string) => !!parseSyllable(x) || x.normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC') in ONSETS;
  const cand = PICS.filter(([, , s]) => { const ls = letters(s); return ls.length >= 3 && ls.length <= 5 && new Set(ls).size === ls.length && ls.every(readable); });
  const [e, , s] = r.pick(cand);
  return Q.ord(`Sắp xếp các chữ cái thành tiếng chính trong tên của hình ${e}.`, letters(s), meta(l, NO, 'TV.XEPCAU',
    `Xếp đúng: ${letters(s).join(' – ')} → ${q(s)}.`, 'Đánh vần tên hình: âm đầu trước, rồi vần; dấu thanh nằm trên chữ cái nguyên âm.', 'xep_chu'));
};
export const TV1_GHEP_HINH: TplPool = {
  1: [picName(3, false)], 2: [picRime, picName(3, false)], 3: [picSpell, picRime], 4: [picName(4, true), picSpell], 5: [picSpell, picRime],
};

// =========================================================================================
// 4. THÀNH NGỮ, TỤC NGỮ QUEN THUỘC (kho tàng dân gian)
// =========================================================================================
/** [câu, từ bị che, 3 từ nhiễu, nghĩa ngắn] */
const SAYINGS: [string, string, string[], string][] = [
  ['Uống nước nhớ nguồn', 'nguồn', ['sông', 'biển', 'mưa'], 'biết ơn người đi trước'],
  ['Ăn quả nhớ kẻ trồng cây', 'trồng', ['hái', 'tưới', 'chặt'], 'biết ơn người làm ra thành quả'],
  ['Quê cha đất tổ', 'cha', ['nhà', 'hương', 'ông'], 'nơi tổ tiên, gia đình mình sinh sống lâu đời'],
  ['Lá lành đùm lá rách', 'đùm', ['che', 'bỏ', 'ôm'], 'giúp đỡ người khó khăn hơn mình'],
  ['Anh em như thể tay chân', 'tay', ['đầu', 'mắt', 'môi'], 'anh em gắn bó, thương yêu nhau'],
  ['Kính trên nhường dưới', 'nhường', ['nhớ', 'thương', 'mời'], 'lễ phép với người lớn, nhường nhịn em nhỏ'],
  ['Tiên học lễ hậu học văn', 'lễ', ['chữ', 'toán', 'vẽ'], 'học lễ phép trước, học chữ sau'],
  ['Gần mực thì đen gần đèn thì rạng', 'đen', ['xanh', 'tím', 'đỏ'], 'chơi với bạn tốt thì mình tốt lên'],
  ['Thương người như thể thương thân', 'thân', ['nhà', 'con', 'mình'], 'yêu thương người khác như yêu chính mình'],
  ['Một con ngựa đau cả tàu bỏ cỏ', 'cỏ', ['cơm', 'lúa', 'rơm'], 'cùng chia sẻ khi bạn gặp chuyện buồn'],
  ['Có chí thì nên', 'chí', ['tiền', 'bạn', 'sức'], 'quyết tâm thì làm được việc'],
  ['Học thầy không tày học bạn', 'bạn', ['anh', 'chị', 'em'], 'học hỏi ở bạn bè cũng rất quý'],
  ['Một nắng hai sương', 'sương', ['mưa', 'gió', 'mây'], 'làm lụng vất vả từ sáng sớm đến tối'],
  ['Đi một ngày đàng học một sàng khôn', 'sàng', ['rổ', 'thúng', 'bát'], 'đi nhiều nơi thì học được nhiều điều hay'],
  ['Tốt gỗ hơn tốt nước sơn', 'sơn', ['màu', 'vôi', 'mực'], 'tính nết tốt quý hơn vẻ ngoài đẹp'],
  ['Chị ngã em nâng', 'nâng', ['chạy', 'đứng', 'ngồi'], 'anh chị em thương yêu, giúp đỡ nhau'],
  ['Lời chào cao hơn mâm cỗ', 'chào', ['nói', 'mời', 'khen'], 'lễ phép chào hỏi là điều rất quý'],
  ['Không thầy đố mày làm nên', 'thầy', ['bạn', 'anh', 'cha'], 'thầy cô dạy dỗ giúp em nên người'],
  ['Ăn có nhai nói có nghĩ', 'nghĩ', ['cười', 'hát', 'khóc'], 'nghĩ kĩ trước khi nói'],
  ['Có công mài sắt có ngày nên kim', 'kim', ['dao', 'búa', 'đinh'], 'kiên trì thì làm được việc khó'],
  ['Một cây làm chẳng nên non', 'non', ['nhà', 'rừng', 'hoa'], 'một mình khó làm nên việc lớn, phải đoàn kết'],
  ['Ở hiền gặp lành', 'lành', ['dữ', 'buồn', 'khó'], 'sống tốt bụng thì gặp điều tốt'],
  ['Đói cho sạch rách cho thơm', 'thơm', ['mới', 'đẹp', 'dài'], 'dù nghèo khó vẫn sống trong sạch'],
  ['Ăn trông nồi ngồi trông hướng', 'hướng', ['nhà', 'bàn', 'cửa'], 'ăn uống, ngồi đứng phải biết lễ phép, ý tứ'],
];
const SO = 'V1.VIET.04';
/** L1–L3: điền từ còn thiếu */
const sayFill: Tpl = (r, c, l) => {
  const [s, w, bad, mean] = r.pick(SAYINGS);
  const shown = s.split(' ').map((x) => (x.toLowerCase() === w ? '…' : x)).join(' ');
  return Q.sc(`Chọn từ thích hợp điền vào chỗ chấm: ${shown}`, r.shuffle([w, ...bad]), w, meta(l, SO, 'TV.TUNGU',
    `${q(s)} — nghĩa là ${mean}.`, 'Đọc thuộc câu thành ngữ, tục ngữ quen thuộc.', 'thanh_ngu'));
};
/** L3: câu nào viết đúng */
const sayRight: Tpl = (r, c, l) => {
  const [s, w, bad] = r.pick(SAYINGS);
  const wrong = r.sample(bad, 3).map((b) => s.split(' ').map((x) => (x.toLowerCase() === w ? b : x)).join(' '));
  return Q.sc('Câu thành ngữ, tục ngữ nào viết ĐÚNG?', r.shuffle([s, ...wrong]), s, meta(l, SO, 'TV.TUNGU', `Câu đúng: ${q(s)}.`, 'Đọc to từng câu, chọn câu quen thuộc đúng từng tiếng.', 'thanh_ngu'));
};
/** L4: sắp xếp các tiếng thành câu thành ngữ (chỉ câu không lặp tiếng, 4–6 tiếng) */
const sayOrder: Tpl = (r, c, l) => {
  const cand = SAYINGS.filter(([s]) => { const ws = s.toLowerCase().split(' '); return ws.length >= 4 && ws.length <= 6 && new Set(ws).size === ws.length; });
  const [s, , , mean] = r.pick(cand);
  return Q.ord('Sắp xếp các tiếng thành câu thành ngữ, tục ngữ đúng.', s.split(' '), meta(l, SO, 'TV.XEPCAU', `${q(s)} — ${mean}.`, 'Tìm tiếng mở đầu (viết hoa) rồi ghép tiếp theo câu đã thuộc.', 'thanh_ngu'));
};
/** L5: nối vế đầu với vế sau (3 câu) */
const sayMatch: Tpl = (r, c, l) => {
  const ps = r.sample(SAYINGS.filter(([s]) => s.split(' ').length >= 4), 3);
  const pairs = ps.map(([s]) => { const ws = s.split(' '); const k = Math.floor(ws.length / 2); return [ws.slice(0, k).join(' '), ws.slice(k).join(' ')] as [string, string]; });
  if (new Set(pairs.map((p) => p[1])).size < 3) return null;
  return Q.mt('Nối vế bên trái với vế bên phải để được câu thành ngữ, tục ngữ đúng.', pairs, meta(l, SO, 'TV.TUNGU',
    ps.map(([s]) => q(s)).join('; ') + '.', 'Đọc thử từng cặp, chọn cặp thành câu quen thuộc.', 'thanh_ngu'));
};
export const TV1_TUC_NGU: TplPool = {
  1: [sayFill], 2: [sayFill], 3: [sayRight, sayFill], 4: [sayOrder, sayRight], 5: [sayMatch, sayOrder],
};

/** Dùng trong kiểm tra: mọi tiếng của ngữ liệu đều phân tích được âm – vần – thanh */
export const TV1_TEXTS = [...WORDS, ...SENTS, ...POEMS, ...HEADS.map((h) => h.p), ...SPELL_SENTS.map((x) => x[0]), ...PICS.map((p) => p[1]), ...SAYINGS.map((s) => s[0])];
