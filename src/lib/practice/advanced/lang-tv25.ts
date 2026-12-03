// Chuyên đề nâng cao TIẾNG VIỆT LỚP 2–5 — theo tỉ lệ dạng bài trong tài liệu ôn sân chơi Tiếng Việt các khối
// (chính tả âm / dấu thanh dễ lẫn 8–12%, từ ghép – từ láy 7–12%, so sánh – nhân hoá 5–9%).
// Chỉ học DẠNG bài; từ ngữ và câu văn do EduChain Kids tự soạn. Mỗi từ dễ viết sai đã chọn sao cho đổi chữ đầu / dấu
// luôn ra chữ SAI (không ra một từ có nghĩa khác, vd. bỏ "xinh → sinh", "nghĩ → nghỉ").

import type { Level } from '../../content/types';
import { Q, type Meta } from '../kit';
import { H, spellPool, type Head, type SpellSent } from './lang-tv1';
import type { Tpl, TplPool } from './lessons';

const q = (s: string) => `“${s}”`;
const meta = (l: Level, o: string, f: string, e: string, s: string, k: string): Meta => ({ o, f, l, e, s, k });

// =========================================================================================
// 1. CHÍNH TẢ: s/x, ch/tr, r/d/gi, l/n, dấu hỏi / dấu ngã (lớp 2–5)
// =========================================================================================
export const HEADS_25: Head[] = [
  ...H('r/d/gi', [['rộn ràng', 'rộn', 'r'], ['rực rỡ', 'rực', 'r'], ['rét buốt', 'rét', 'r'], ['dũng cảm', 'dũng', 'd'], ['dịu dàng', 'dịu', 'd'],
    ['dạy bảo', 'dạy', 'd'], ['giản dị', 'giản', 'gi'], ['giọt sương', 'giọt', 'gi'], ['giọng hát', 'giọng', 'gi']]),
  ...H('s/x', [['sáng sủa', 'sáng', 's'], ['sạch sẽ', 'sạch', 's'], ['siêng năng', 'siêng', 's'], ['xôn xao', 'xôn', 'x'], ['xúm xít', 'xúm', 'x'], ['xì xào', 'xì', 'x']]),
  ...H('ch/tr', [['trìu mến', 'trìu', 'tr'], ['trắng tinh', 'trắng', 'tr'], ['tròn xoe', 'tròn', 'tr'], ['chạy nhảy', 'chạy', 'ch'], ['chiếc lá', 'chiếc', 'ch'], ['chậm chạp', 'chậm', 'ch']]),
  ...H('l/n', [['lười biếng', 'lười', 'l'], ['lễ phép', 'lễ', 'l'], ['lạnh giá', 'lạnh', 'l'], ['nụ cười', 'nụ', 'n'], ['nước biển', 'nước', 'n'], ['nấu nướng', 'nấu', 'n']]),
  ...H('hỏi/ngã', [['rạng rỡ', 'rỡ', 'ngã'], ['gỗ lim', 'gỗ', 'ngã'], ['dũng sĩ', 'dũng', 'ngã'], ['bãi biển', 'bãi', 'ngã'],
    ['bổ ích', 'bổ', 'hỏi'], ['hiểu biết', 'hiểu', 'hỏi'], ['tưởng tượng', 'tưởng', 'hỏi'], ['thủ đô', 'thủ', 'hỏi']]),
];
const SENTS_25: SpellSent[] = [
  ['Em luôn giữ phòng học sạch sẽ.', 'sạch', 's', 'x'], ['Bạn Hoa rất siêng năng.', 'siêng', 's', 'x'], ['Lá cờ tung bay trên sân trường.', 'trường', 'tr', 'ch'],
  ['Đàn cò trắng bay qua cánh đồng.', 'trắng', 'tr', 'ch'], ['Chú mèo chạy nhảy khắp sân.', 'chạy', 'ch', 'tr'], ['Mùa đông, trời rét buốt.', 'rét', 'r', 'd'],
  ['Mẹ dạy em cách gấp quần áo.', 'dạy', 'd', 'r'], ['Bà kể chuyện bên giếng nước.', 'giếng', 'gi', 'd'], ['Em luôn lễ phép với người lớn.', 'lễ', 'l', 'n'],
  ['Mẹ nấu canh cua thật ngon.', 'nấu', 'n', 'l'], ['Bé đọc nhiều sách bổ ích.', 'bổ', 'hỏi', 'ngã'], ['Bố đóng chiếc bàn bằng gỗ lim.', 'gỗ', 'ngã', 'hỏi'],
];
const CT_O: Record<number, string> = { 2: 'V2.CT.02', 3: 'V3.CT.02', 4: 'V4.CT.01', 5: 'V5.CT.01' };
export const TV25_CHINH_TA: TplPool = spellPool(HEADS_25, SENTS_25, (g) => CT_O[g] ?? 'V3.CT.02');

// =========================================================================================
// 2. TỪ GHÉP – TỪ LÁY (lớp 3–5)
// =========================================================================================
/** từ láy: các tiếng lặp lại âm đầu, vần hoặc cả tiếng */
const LAY = ['long lanh', 'lấp lánh', 'lung linh', 'rì rào', 'xinh xắn', 'nhỏ nhắn', 'mênh mông', 'lom khom', 'róc rách', 'líu lo',
  'ríu rít', 'vui vẻ', 'chăm chỉ', 'ngoan ngoãn', 'nhẹ nhàng', 'mềm mại', 'rực rỡ', 'đo đỏ', 'xanh xanh', 'thì thầm'];
/** từ ghép: các tiếng đều có nghĩa, ghép nghĩa lại với nhau */
const GHEP = ['bàn ghế', 'sách vở', 'quần áo', 'xe đạp', 'hoa hồng', 'nhà cửa', 'ông bà', 'cha mẹ', 'học tập', 'đường phố',
  'bánh mì', 'máy bay', 'sông núi', 'bàn học', 'áo dài', 'mưa phùn', 'ruộng đồng', 'xanh biếc', 'đỏ thắm', 'cây bàng'];
const LAY_WHY = 'Từ láy có các tiếng lặp lại âm đầu, vần hoặc cả tiếng (long lanh, rì rào); từ ghép do các tiếng có nghĩa ghép lại (sách vở, xe đạp).';
/** câu tự soạn có đúng một từ láy: [câu, từ láy, hai từ khác trong câu] */
const LAY_SENTS: [string, string, [string, string]][] = [
  ['Dòng suối chảy róc rách bên chân núi.', 'róc rách', ['dòng suối', 'chân núi']],
  ['Những ngôi sao lấp lánh trên bầu trời.', 'lấp lánh', ['ngôi sao', 'bầu trời']],
  ['Chú chim hót líu lo trên cành cây.', 'líu lo', ['chú chim', 'cành cây']],
  ['Gió thổi rì rào qua rặng tre xanh.', 'rì rào', ['rặng tre', 'gió thổi']],
  ['Bạn Lan chăm chỉ làm bài tập về nhà.', 'chăm chỉ', ['bài tập', 'về nhà']],
  ['Cánh đồng lúa rộng mênh mông.', 'mênh mông', ['cánh đồng', 'lúa']],
];
const LG_O = (g: number) => `V${g}.TU.01`;
const lgMeta = (l: Level, g: number, e: string) => meta(l, LG_O(g), 'TV.TULOAI', e, LAY_WHY, 'tu_lay_ghep');
const oneLay: Tpl = (r, c, l) => {
  const w = r.pick(LAY);
  const opts = r.shuffle([w, ...r.sample(GHEP, 3)]);
  return Q.sc(`Từ nào dưới đây là từ láy: ${opts.join(', ')}?`, opts, w, lgMeta(l, c.grade, `${q(w)} là từ láy; các từ còn lại là từ ghép.`));
};
const oneGhep: Tpl = (r, c, l) => {
  const w = r.pick(GHEP);
  const opts = r.shuffle([w, ...r.sample(LAY, 3)]);
  return Q.sc(`Từ nào dưới đây là từ ghép: ${opts.join(', ')}?`, opts, w, lgMeta(l, c.grade, `${q(w)} là từ ghép; các từ còn lại là từ láy.`));
};
const lgGroup: Tpl = (r, c, l) => {
  const items: [string, string][] = r.shuffle([...r.sample(LAY, 3).map((w): [string, string] => [w, 'Từ láy']), ...r.sample(GHEP, 3).map((w): [string, string] => [w, 'Từ ghép'])]);
  return Q.grp('Xếp mỗi từ vào đúng hộp: Từ ghép hay Từ láy?', ['Từ ghép', 'Từ láy'], items, lgMeta(l, c.grade,
    `Từ láy: ${items.filter(([, b]) => b === 'Từ láy').map(([a]) => a).join(', ')}. Từ ghép: ${items.filter(([, b]) => b === 'Từ ghép').map(([a]) => a).join(', ')}.`));
};
const allLay: Tpl = (r, c, l) => {
  const yes = r.sample(LAY, r.int(2, 3));
  const opts = r.shuffle([...yes, ...r.sample(GHEP, 5 - yes.length)]);
  return Q.mc(`Chọn TẤT CẢ các từ láy: ${opts.join(', ')}`, opts, yes, lgMeta(l, c.grade, `Các từ láy: ${yes.join(', ')}.`));
};
const layInSent: Tpl = (r, c, l) => {
  const [s, w, other] = r.pick(LAY_SENTS);
  const opts = r.shuffle([w, ...other]);
  return Q.sc(`Từ láy trong câu ${q(s)} là từ nào?`, opts, w, lgMeta(l, c.grade, `${q(w)} là từ láy trong câu.`));
};
export const TV25_LAY_GHEP: TplPool = { 1: [oneLay], 2: [oneLay, oneGhep], 3: [oneGhep, lgGroup], 4: [lgGroup, layInSent], 5: [allLay, layInSent] };

// =========================================================================================
// 3. BIỆN PHÁP SO SÁNH – NHÂN HOÁ (lớp 3–5)
// =========================================================================================
/** câu so sánh: [câu, sự vật được so sánh, hình ảnh so sánh] — đều dùng từ "như" */
const SOSANH: [string, string, string][] = [
  ['Mặt trăng tròn như cái đĩa bạc.', 'mặt trăng', 'cái đĩa bạc'], ['Đôi mắt bé sáng như sao.', 'đôi mắt bé', 'sao'],
  ['Lá cờ đỏ thắm như ngọn lửa.', 'lá cờ', 'ngọn lửa'], ['Cánh đồng lúa vàng như tấm thảm khổng lồ.', 'cánh đồng lúa', 'tấm thảm khổng lồ'],
  ['Mái tóc của bà trắng như cước.', 'mái tóc của bà', 'cước'], ['Những chiếc lá bàng to như cái quạt nan.', 'những chiếc lá bàng', 'cái quạt nan'],
  ['Cầu vồng cong cong như chiếc cầu bảy màu.', 'cầu vồng', 'chiếc cầu bảy màu'],
  ['Hạt sương long lanh như hạt ngọc.', 'hạt sương', 'hạt ngọc'], ['Mặt hồ phẳng lặng như tấm gương.', 'mặt hồ', 'tấm gương'],
  ['Đám mây trắng xốp như bông.', 'đám mây', 'bông'], ['Con đường làng quanh co như dải lụa.', 'con đường làng', 'dải lụa'],
  ['Quả bưởi tròn như quả bóng.', 'quả bưởi', 'quả bóng'], ['Hoa giấy đỏ rực như những đốm lửa.', 'hoa giấy', 'những đốm lửa'],
  ['Tiếng suối trong như tiếng hát xa.', 'tiếng suối', 'tiếng hát xa'], ['Những ngôi sao nhỏ lấp lánh như những ngọn đèn.', 'những ngôi sao nhỏ', 'những ngọn đèn'],
];
/** câu nhân hoá: [câu, sự vật được nhân hoá, hai từ khác trong câu] */
const NHANHOA: [string, string, [string, string]][] = [
  ['Ông mặt trời thức dậy, vươn vai chào ngày mới.', 'mặt trời', ['ngày mới', 'vươn vai']],
  ['Chị gió nhẹ nhàng hát ru cánh đồng.', 'gió', ['cánh đồng', 'hát ru']],
  ['Bác chổi tre chăm chỉ quét sạch sân nhà.', 'chổi tre', ['sân nhà', 'quét sạch']],
  ['Những bông hoa cười tươi đón nắng mai.', 'những bông hoa', ['nắng mai', 'cười tươi']],
  ['Cô mây nhởn nhơ dạo chơi trên bầu trời.', 'mây', ['bầu trời', 'dạo chơi']],
  ['Anh đom đóm cầm đèn đi gác suốt đêm.', 'đom đóm', ['cầm đèn', 'suốt đêm']],
  ['Chú mèo mướp ngồi rửa mặt, chải râu rất điệu.', 'mèo mướp', ['rửa mặt', 'chải râu']],
  ['Bác trống trường gọi chúng em vào lớp.', 'trống trường', ['chúng em', 'vào lớp']],
  ['Cây bàng già đứng trầm ngâm giữa sân trường.', 'cây bàng', ['sân trường', 'trầm ngâm']],
  ['Chị trăng tròn nhìn em mỉm cười.', 'trăng', ['em', 'mỉm cười']],
  ['Những giọt mưa nhảy nhót trên mái tôn.', 'những giọt mưa', ['mái tôn', 'nhảy nhót']],
  ['Cậu bút chì chăm chỉ cùng em vẽ tranh.', 'bút chì', ['tranh', 'chăm chỉ']],
];
/** câu kể bình thường (không so sánh, không nhân hoá) */
const THUONG = ['Em đi học lúc sáu giờ sáng.', 'Mẹ mua cho em một chiếc cặp mới.', 'Sân trường có nhiều cây bàng.', 'Bố đọc báo trong phòng khách.',
  'Lớp em có ba mươi bạn.', 'Chiều nay, cả nhà đi thăm ông bà.', 'Hôm nay, lớp em học môn Toán.', 'Ông em trồng một cây bưởi trước sân.',
  'Chủ nhật, em giúp mẹ nhặt rau.', 'Thư viện trường em có rất nhiều sách.', 'Bạn Hà ngồi ở bàn đầu.', 'Buổi tối, cả nhà quây quần ăn cơm.'];
const TT_O: Record<number, string> = { 3: 'V3.TU.06', 4: 'V4.TU.06', 5: 'V5.TU.01' };
const ttMeta = (l: Level, g: number, e: string, s: string) => meta(l, TT_O[g] ?? 'V3.TU.06', 'TV.SOSANH', e, s, 'bien_phap');
const SS_WHY = 'So sánh: đặt hai sự vật cạnh nhau, nối bằng từ so sánh (như, giống như, tựa như…).';
const NH_WHY = 'Nhân hoá: gọi, tả hoặc nói với con vật, đồ vật, cây cối như với người (ông mặt trời, chị gió cười, hát…).';
const findSS: Tpl = (r, c, l) => {
  const [s] = r.pick(SOSANH);
  const opts = r.shuffle([s, ...r.sample(THUONG, 3)]);
  return Q.sc('Câu nào dưới đây có hình ảnh so sánh?', opts, s, ttMeta(l, c.grade, `${q(s)} có hình ảnh so sánh (dùng từ “như”).`, SS_WHY));
};
const findNH: Tpl = (r, c, l) => {
  const [s] = r.pick(NHANHOA);
  const opts = r.shuffle([s, r.pick(SOSANH)[0], ...r.sample(THUONG, 2)]);
  return Q.sc('Câu nào dưới đây có hình ảnh nhân hoá?', opts, s, ttMeta(l, c.grade, `${q(s)} có hình ảnh nhân hoá.`, NH_WHY));
};
const ssWith: Tpl = (r, c, l) => {
  const [[s, a, b], ...rest] = r.sample(SOSANH, 3);
  const opts = r.shuffle([b, ...rest.map((x) => x[2])]);
  return Q.sc(`Trong câu ${q(s)}, ${a} được so sánh với gì?`, opts, b, ttMeta(l, c.grade, `${a[0].toUpperCase() + a.slice(1)} được so sánh với ${b}.`, SS_WHY));
};
const nhWho: Tpl = (r, c, l) => {
  const [s, w, other] = r.pick(NHANHOA);
  const opts = r.shuffle([w, ...other]);
  return Q.sc(`Trong câu ${q(s)}, sự vật nào được nhân hoá?`, opts, w, ttMeta(l, c.grade, `Sự vật được nhân hoá là ${q(w)}.`, NH_WHY));
};
const ttGroup: Tpl = (r, c, l) => {
  const items: [string, string][] = r.shuffle([...r.sample(SOSANH, 2).map((x): [string, string] => [x[0], 'So sánh']), ...r.sample(NHANHOA, 2).map((x): [string, string] => [x[0], 'Nhân hoá'])]);
  return Q.grp('Xếp mỗi câu vào đúng hộp: câu có hình ảnh so sánh hay nhân hoá?', ['So sánh', 'Nhân hoá'], items, ttMeta(l, c.grade,
    items.map(([a, b]) => `${a} → ${b}`).join(' '), `${SS_WHY}\n${NH_WHY}`));
};
const allNH: Tpl = (r, c, l) => {
  const yes = r.sample(NHANHOA, 2).map((x) => x[0]);
  const opts = r.shuffle([...yes, r.pick(SOSANH)[0], ...r.sample(THUONG, 2)]);
  return Q.mc('Chọn TẤT CẢ các câu có hình ảnh nhân hoá.', opts, yes, ttMeta(l, c.grade, `Câu có nhân hoá: ${yes.join(' ')}`, NH_WHY));
};
export const TV25_TU_TU: TplPool = { 1: [findSS], 2: [findSS, findNH], 3: [ssWith, findNH], 4: [nhWho, ttGroup], 5: [allNH, ttGroup, nhWho] };

/** Dùng trong kiểm tra: ngữ liệu tự soạn của các chuyên đề lớp 2–5 */
export const TV25_TEXTS = [...HEADS_25.map((h) => h.p), ...SENTS_25.map((x) => x[0]), ...LAY, ...GHEP, ...LAY_SENTS.map((x) => x[0]),
  ...SOSANH.map((x) => x[0]), ...NHANHOA.map((x) => x[0]), ...THUONG];
