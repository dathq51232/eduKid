// Xuất đề kiểm tra ra file Word (.doc dạng HTML — Word mở trực tiếp, "Lưu thành" .docx nếu cần).
// Không dùng thư viện ngoài; tạo ngay trên trình duyệt, không gửi dữ liệu đi đâu.

import { EMOJI_RE, emojiHtml } from '../emoji-img';
import { PAGE_MARGIN, WORD_BASE_STYLE, nd30HeaderHtml } from '../doc-style';
import { MUCS, MUC_DESC, MUC_NAME, partOf, totals, type ExamQuestion, type Matrix, type MatrixRow, type Muc, type Paper } from './matrix';

export type ExamMeta = {
  school: string; title: string; subjectName: string; grade: number; className: string;
  yearLabel: string; minutes: number;
  /** Phiếu bài tập: không ghi điểm từng câu, không thời gian, không ô điểm; đáp án không có cột điểm */
  worksheet?: boolean;
  /** Phiếu bài tập: nội dung (các bài) in dưới tiêu đề */
  topic?: string;
  /** mã yêu cầu cần đạt → nội dung (in ở bản đặc tả) */
  outcomes?: Record<string, string>;
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const br = (s: string) => esc(s).replace(/\n/g, '<br/>');
const LETTERS = 'ABCDEFGH';
const lower = 'abcdefgh';
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100).replace('.', ','));
const BLANK = '……………';

/** câu hỏi trên phiếu / đề: emoji in thành hình 3D (giống thật, in màu đẹp), mọi hình cùng một cỡ */
function questionHtml(q: ExamQuestion, no: number, pts: number | null): string {
  return emojiHtml(questionHtmlRaw(q, no, pts), 30);
}

/** dòng chỉ gồm emoji (hình để đếm / so sánh) */
const isPicLine = (l: string) => /\S/.test(l) && l.replace(EMOJI_RE, '').trim() === '';

/**
 * Đề bài sau "Câu n. (… điểm)": dòng chữ đầu đi cùng dòng tiêu đề câu; mỗi dòng hình đứng riêng một đoạn thụt lề
 * (hình cách đều, không dính vào tiêu đề câu); các dòng chữ sau hình là đoạn thụt lề. Trả về HTML đã đóng thẻ </p>.
 * conv: cách đổi một dòng chữ ra HTML (mặc định: thoát ký tự).
 */
function promptBlocks(prompt: string, conv: (s: string) => string = esc): string {
  const lines = prompt.split('\n');
  if (!lines.some(isPicLine)) return `${lines.map(conv).join('<br/>')}</p>`;
  let out = '';
  let i = 0;
  // dòng chữ trước hàng hình đầu tiên: giữ trên dòng tiêu đề câu
  while (i < lines.length && !isPicLine(lines[i])) { out += (i ? '<br/>' : '') + conv(lines[i]); i++; }
  out += '</p>';
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (!l.trim()) continue;
    out += isPicLine(l)
      ? `<p class="pic">${l.trim().split(/\s+/).map((g) => [...g.matchAll(EMOJI_RE)].map((m) => m[0]).join(' ')).join('&nbsp;&nbsp;&nbsp;&nbsp;')}</p>`
      : `<p class="indent">${conv(l)}</p>`;
  }
  return out;
}

function questionHtmlRaw(q: ExamQuestion, no: number, pts: number | null): string {
  const head = `<p class="q"><b>Câu ${no}.</b> ${pts == null ? '' : `<i>(${fmt(pts)} điểm)</i> `}`;
  const pr = (conv?: (s: string) => string) => `${head}${promptBlocks(q.prompt, conv)}`;
  switch (q.type) {
    case 'single_choice':
      return `${pr()}<p class="hint">Khoanh vào chữ đặt trước câu trả lời đúng:</p>`
        + `<table class="opts"><tr>${q.options.map((o, i) => `<td>${LETTERS[i]}. ${esc(o)}</td>`).join('')}</tr></table>`;
    case 'multiple_choice':
      return `${pr()}<p class="hint">Khoanh vào chữ đặt trước các câu trả lời đúng (có thể nhiều hơn một):</p>`
        + `<table class="opts"><tr>${q.options.map((o, i) => `<td>${LETTERS[i]}. ${esc(o)}</td>`).join('')}</tr></table>`;
    case 'true_false':
      return `${head}Đúng ghi Đ, sai ghi S vào ô trống:</p><p class="indent">${br(q.prompt)} &nbsp; <span class="box">&nbsp;&nbsp;&nbsp;&nbsp;</span></p>`;
    case 'true_false_table':
      return `${pr()}${/ghi Đ/.test(q.prompt) ? '' : '<p class="hint">Đúng ghi Đ, sai ghi S:</p>'}<table class="grid" border="1" cellspacing="0" cellpadding="4">`
        + (q.statements ?? []).map((st) => `<tr><td>${esc(st)}</td><td class="tf">&nbsp;</td></tr>`).join('') + '</table>';
    case 'fill_blanks':
      return `${pr()}` + (q.blanks ?? []).map((l) => `<p class="indent">${esc(l).replace(/\{\}/g, BLANK)}</p>`).join('');
    case 'grouping':
      return `${pr()}<p class="hint">Viết số thứ tự của mỗi thẻ vào đúng nhóm:</p>`
        + `<p class="indent">${(q.left ?? []).map((t, i) => `${i + 1}. ${esc(t)}`).join(' &nbsp;&nbsp; ')}</p>`
        + `<table class="grid" border="1" cellspacing="0" cellpadding="4"><tr>${q.options.map((b) => `<th>${esc(b)}</th>`).join('')}</tr>`
        + `<tr>${q.options.map(() => '<td class="gap">&nbsp;<br>&nbsp;</td>').join('')}</tr></table>`;
    case 'pair_grid':
    case 'matching':
      return `${pr()}<p class="hint">Nối mỗi ý ở cột trái với ý phù hợp ở cột phải:</p><table class="grid" border="1" cellspacing="0" cellpadding="4">`
        + Array.from({ length: Math.max(q.left?.length ?? 0, q.options.length) }, (_, i) =>
          `<tr><td>${q.left?.[i] != null ? `${i + 1}. ${esc(q.left[i])}` : ''}</td><td class="gap">&nbsp;</td><td>${q.options[i] != null ? `${lower[i]}. ${esc(q.options[i])}` : ''}</td></tr>`).join('')
        + '</table>';
    case 'ordering':
      return `${pr()}<p class="hint">Sắp xếp theo thứ tự đúng (ghi số thứ tự vào ô):</p>`
        + `<p class="indent">${q.options.map((o) => `<span class="box">&nbsp;&nbsp;&nbsp;</span> ${esc(o)}`).join(' &nbsp;&nbsp; ')}</p>`;
    case 'fill_blank':
    default: {
      const conv = (l: string) => esc(l).replace(/_{3,}/g, BLANK);
      return `${pr(conv)}<p class="indent">Trả lời: ${BLANK}${BLANK}${BLANK}</p>`;
    }
  }
}

export function answerText(q: ExamQuestion): string {
  const k = q.answer as Record<string, unknown>;
  if (q.type === 'single_choice' && typeof k.correct === 'string') {
    const i = q.options.indexOf(k.correct as string);
    return i >= 0 ? `${LETTERS[i]}. ${k.correct}` : String(k.correct);
  }
  if (q.type === 'multiple_choice' && Array.isArray(k.correct)) {
    return (k.correct as string[]).map((c) => ({ c, i: q.options.indexOf(c) })).sort((a, b) => a.i - b.i)
      .map(({ c, i }) => (i >= 0 ? `${LETTERS[i]}. ${c}` : c)).join('; ');
  }
  if (q.type === 'true_false' && typeof k.correct === 'string') return k.correct === 'Đúng' ? 'Đ' : 'S';
  if (Array.isArray(k.accepted)) return (k.accepted as string[]).slice(0, 3).join(' hoặc ');
  if (Array.isArray(k.order)) return (k.order as string[]).join(' → ');
  if (q.type === 'grouping' && k.pairs && typeof k.pairs === 'object') {
    const pairs = k.pairs as Record<string, string>;
    const left = q.left ?? Object.keys(pairs);
    return q.options.map((b) => `${b}: ${left.map((t, i) => (pairs[t] === b ? i + 1 : null)).filter((x) => x !== null).join(', ')}`).join('; ');
  }
  if (k.pairs && typeof k.pairs === 'object') {
    const pairs = k.pairs as Record<string, string>;
    return (q.left ?? Object.keys(pairs)).map((l, i) => { const j = q.options.indexOf(pairs[l]); return `${i + 1}–${j >= 0 ? lower[j] : '?'}`; }).join(', ');
  }
  if (Array.isArray(k.answers)) return ((k.answers as string[][])[0] ?? []).join('; ');
  if (Array.isArray(k.truth)) return (k.truth as string[]).map((t, i) => `${i + 1}: ${t === 'Đúng' ? 'Đ' : 'S'}`).join(', ');
  return '';
}

// Thể thức theo NĐ30: Times New Roman, A4, lề trên/dưới 20 mm, trái 30 mm, phải 15 mm (src/lib/doc-style.ts)
const STYLE = `<style>
@page { size: 21cm 29.7cm; margin: ${PAGE_MARGIN}; }
${WORD_BASE_STYLE}
body { font-size: 13pt; line-height: 1.3; }
h1 { font-size: 14pt; text-align: center; margin: 4pt 0; } h2 { font-size: 13pt; margin: 10pt 0 4pt; }
table { border-collapse: collapse; } .head td { vertical-align: top; padding: 2pt 6pt; }
.grid td, .grid th, .mx td, .mx th { border: 1px solid #000; padding: 3pt 6pt; } .mx th { background: #eee; }
.mx td.n { text-align: center; } .opts td { padding: 2pt 18pt 2pt 0; } .gap { width: 60pt; border: 0 !important; }
.q { margin: 8pt 0 2pt; } .hint { margin: 0 0 2pt 18pt; font-style: italic; } .indent { margin: 2pt 0 2pt 18pt; }
.box { border: 1px solid #000; } .tf { width: 40pt; } .score td { border: 1px solid #000; height: 48pt; padding: 4pt; vertical-align: top; }
.pb { page-break-before: always; } .muted { color: #555; font-size: 11pt; }
</style>`;

function doc(title: string, body: string) {
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(title)}</title>${STYLE}</head><body>${body}</body></html>`;
}

function matrixHtml(m: Matrix): string {
  const t = totals(m);
  const rows = m.rows.filter((r) => MUCS.some((k) => r.counts[k] > 0));
  const cell = (n: number, k: Muc) => (n ? `${n} câu<br/>${fmt(n * m.points[k])} đ` : '');
  // có số tiết của mọi chủ đề: thêm cột Số tiết và tỉ lệ thời lượng (chủ đề dạy nhiều tiết → nhiều điểm)
  const tiet = rows.length > 0 && rows.every((r) => (m.periods?.[r.unitCode] ?? 0) > 0);
  const sumT = tiet ? rows.reduce((a, r) => a + (m.periods?.[r.unitCode] ?? 0), 0) : 0;
  const tCol = (r: MatrixRow) => (tiet ? `<td class="n">${m.periods?.[r.unitCode]}<br/><span class="muted">${Math.round(((m.periods?.[r.unitCode] ?? 0) * 100) / sumT)}%</span></td>` : '');
  return `<table class="mx" border="1" cellspacing="0" cellpadding="4" width="100%"><tr><th rowspan="2">TT</th><th rowspan="2">Chủ đề / mạch kiến thức</th>${tiet ? '<th rowspan="2">Số tiết<br/>(tỉ lệ)</th>' : ''}${MUCS.map((k) => `<th>${MUC_NAME[k]}</th>`).join('')}<th rowspan="2">Tổng</th></tr>`
    + `<tr>${MUCS.map((k) => `<th class="muted">${fmt(m.points[k])} đ/câu</th>`).join('')}</tr>`
    + rows.map((r, i) => {
      const n = MUCS.reduce((a, k) => a + r.counts[k], 0);
      const sc = MUCS.reduce((a, k) => a + r.counts[k] * m.points[k], 0);
      return `<tr><td class="n">${i + 1}</td><td>${esc(r.unitTitle)}</td>${tCol(r)}${MUCS.map((k) => `<td class="n">${cell(r.counts[k], k)}</td>`).join('')}<td class="n">${n} câu<br/>${fmt(sc)} đ</td></tr>`;
    }).join('')
    + `<tr><th colspan="2">Tổng</th>${tiet ? `<th>${sumT}</th>` : ''}${MUCS.map((k) => `<th>${t.byMuc[k]} câu<br/>${fmt(t.byMuc[k] * m.points[k])} đ</th>`).join('')}<th>${t.questions} câu<br/>${fmt(t.score)} đ</th></tr>`
    + `<tr><th colspan="2">Tỉ lệ</th>${tiet ? '<th>100%</th>' : ''}${MUCS.map((k) => `<th>${t.score ? Math.round((t.byMuc[k] * m.points[k] * 100) / t.score) : 0}%</th>`).join('')}<th>100%</th></tr></table>`
    + `<p class="muted">${MUCS.map((k) => `<b>${MUC_NAME[k]}:</b> ${esc(MUC_DESC[k])}`).join('<br/>')}<br/><i>Theo quy định đánh giá học sinh tiểu học (Thông tư 27/2020/TT-BGDĐT).</i></p>`;
}

function specHtml(m: Matrix, paper: Paper, lessonTitles: Map<string, string>, outcomes: Record<string, string> = {}): string {
  // Bản đặc tả: chủ đề -> bài đã học -> câu số mấy ở mức nào
  const numbers = new Map<string, number[]>();
  paper.slots.forEach((s, i) => { const k = `${s.row}:${s.muc}`; numbers.set(k, [...(numbers.get(k) ?? []), i + 1]); });
  const yc = (ri: number) => [...new Set(paper.slots.filter((s) => s.row === ri && s.q.outcome).map((s) => s.q.outcome as string))].map((c) => outcomes[c]).filter(Boolean);
  return `<table class="mx" border="1" cellspacing="0" cellpadding="4" width="100%"><tr><th>Chủ đề</th><th>Nội dung (bài đã học)</th><th>Yêu cầu cần đạt</th>${MUCS.map((k) => `<th>${MUC_NAME[k]}<br/><span class="muted">câu số</span></th>`).join('')}</tr>`
    + m.rows.map((r, ri) => MUCS.some((k) => r.counts[k] > 0)
      ? `<tr><td>${esc(r.unitTitle)}</td><td>${r.lessonIds.map((id) => esc(lessonTitles.get(id) ?? id)).join('; ')}</td><td>${yc(ri).map((x) => `- ${esc(x)}`).join('<br/>')}</td>${MUCS.map((k) => `<td class="n">${(numbers.get(`${ri}:${k}`) ?? []).join(', ')}</td>`).join('')}</tr>`
      : '').join('') + '</table>';
}

function paperHtml(meta: ExamMeta, m: Matrix, paper: Paper): string {
  if (meta.worksheet) return worksheetHtml(meta, paper);
  const head = `<table class="head" width="100%"><tr><td width="45%"><b>${esc(meta.school || 'TRƯỜNG TIỂU HỌC ……………')}</b><br/>Lớp: ${esc(meta.className)}</td>`
    + `<td align="center"><b>${esc(meta.title.toUpperCase())}</b><br/>NĂM HỌC ${esc(meta.yearLabel)}<br/>Môn: ${esc(meta.subjectName)} – Lớp ${meta.grade}<br/><i>Thời gian: ${meta.minutes} phút</i>${paper.code ? `<br/><b>ĐỀ ${esc(paper.code)}</b>` : ''}</td></tr></table>`
    + `<p>Họ và tên: ………………………………………………… Lớp: ……………</p>`
    + `<table class="score" width="100%"><tr><td width="22%"><b>Điểm</b></td><td><b>Nhận xét của giáo viên</b></td></tr></table>`;
  const p1 = paper.slots.map((s, i) => ({ s, i })).filter(({ s }) => partOf(s.q.type) === 1);
  const p2 = paper.slots.map((s, i) => ({ s, i })).filter(({ s }) => partOf(s.q.type) === 2);
  const part = (title: string, list: typeof p1) => (list.length ? `<h2>${title}</h2>` + list.map(({ s, i }) => questionHtml(s.q, i + 1, m.points[s.muc])).join('') : '');
  return head + part(`PHẦN I. TRẮC NGHIỆM`, p1) + part(`PHẦN ${p1.length ? 'II' : 'I'}. TỰ LUẬN`, p2);
}

function worksheetHtml(meta: ExamMeta, paper: Paper): string {
  const head = `<table class="head" width="100%"><tr><td width="40%"><b>${esc(meta.school || 'TRƯỜNG TIỂU HỌC ……………')}</b><br/>Lớp: ${esc(meta.className)}</td>`
    + `<td align="center"><b>${esc(meta.title.toUpperCase())}</b><br/>Môn: ${esc(meta.subjectName)} – Lớp ${meta.grade}${paper.code ? ` · <b>PHIẾU ${esc(paper.code)}</b>` : ''}`
    + `${meta.topic ? `<br/><i>${esc(meta.topic)}</i>` : ''}</td></tr></table>`
    + `<p>Họ và tên: ………………………………………………… Ngày: ……/……/………</p>`;
  return head + paper.slots.map((s, i) => questionHtml(s.q, i + 1, null)).join('')
    + `<p class="muted">Em làm đúng: ……… / ${paper.slots.length} câu.</p>`;
}

function keyHtml(meta: ExamMeta, m: Matrix, paper: Paper): string {
  if (meta.worksheet) {
    return `<h1>ĐÁP ÁN – ${esc(meta.title.toUpperCase())}${paper.code ? ` – PHIẾU ${esc(paper.code)}` : ''}</h1><p align="center">Môn ${esc(meta.subjectName)} lớp ${meta.grade}${meta.topic ? ` · ${esc(meta.topic)}` : ''}</p>`
      + `<table class="grid" border="1" cellspacing="0" cellpadding="4" width="100%"><tr><th>Câu</th><th>Mức</th><th>Đáp án</th></tr>`
      + paper.slots.map((s, i) => `<tr><td align="center">${i + 1}</td><td align="center">M${s.muc}</td><td>${esc(answerText(s.q))}${s.q.explanation ? `<br/><span class="muted">${esc(s.q.explanation)}</span>` : ''}</td></tr>`).join('')
      + '</table>';
  }
  return `<h1>ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM${paper.code ? ` – ĐỀ ${esc(paper.code)}` : ''}</h1><p align="center">${esc(meta.title)} – Môn ${esc(meta.subjectName)} lớp ${meta.grade}</p>`
    + `<table class="grid" border="1" cellspacing="0" cellpadding="4" width="100%"><tr><th>Câu</th><th>Mức</th><th>Đáp án</th><th>Điểm</th></tr>`
    + paper.slots.map((s, i) => `<tr><td align="center">${i + 1}</td><td align="center">M${s.muc}</td><td>${esc(answerText(s.q))}${s.q.explanation ? `<br/><span class="muted">${esc(s.q.explanation)}</span>` : ''}</td><td align="center">${fmt(m.points[s.muc])}</td></tr>`).join('')
    + `<tr><th colspan="3" align="right">Tổng</th><th>${fmt(totals(m).score)}</th></tr></table>`
    + `<p class="muted">Câu có nhiều ý: chấm theo từng ý đúng, chia đều số điểm của câu. Điểm toàn bài theo thang 10; làm tròn thành số nguyên theo quy định đánh giá học sinh tiểu học hiện hành và hướng dẫn của nhà trường.</p>`;
}

/** Tạo nội dung file Word: ma trận + đặc tả + đề (A, B…) + đáp án */
export function examDocument(meta: ExamMeta, m: Matrix, papers: Paper[], lessonTitles: Map<string, string>, parts: { matrix: boolean; papers: boolean; keys: boolean }): string {
  const blocks: string[] = [];
  if (parts.matrix) {
    blocks.push(`${nd30HeaderHtml({ school: meta.school, showDate: false })}<h1>MA TRẬN ${esc(meta.title.toUpperCase())}</h1><p align="center">Môn ${esc(meta.subjectName)} – Lớp ${meta.grade} – Năm học ${esc(meta.yearLabel)}</p>` + matrixHtml(m));
    if (papers[0]) blocks.push(`<h2>BẢN ĐẶC TẢ${papers[0].code ? ` (ĐỀ ${esc(papers[0].code)})` : ''}</h2>` + specHtml(m, papers[0], lessonTitles, meta.outcomes));
  }
  if (parts.papers) for (const p of papers) blocks.push(paperHtml(meta, m, p));
  if (parts.keys) for (const p of papers) blocks.push(keyHtml(meta, m, p));
  return doc(meta.title, blocks.map((b, i) => (i ? `<div class="pb">${b}</div>` : `<div>${b}</div>`)).join(''));
}

export { downloadDoc } from '../doc-download';

/** In / lưu PDF: mở bản in của tài liệu (cùng nội dung file Word) trong khung ẩn rồi gọi lệnh In của trình duyệt.
 *  Trong hộp thoại In chọn "Lưu dưới dạng PDF". Không dùng thư viện ngoài. */
export function printDoc(html: string) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(frame);
  const w = frame.contentWindow;
  const d = frame.contentDocument;
  if (!w || !d) { frame.remove(); return; }
  d.open();
  d.write(html);
  d.close();
  const go = () => {
    try { w.focus(); w.print(); } finally { setTimeout(() => frame.remove(), 60_000); }
  };
  if (d.readyState === 'complete') setTimeout(go, 150); else frame.onload = () => setTimeout(go, 150);
}
