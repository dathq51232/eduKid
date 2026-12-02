// Xuất ma trận theo mạch (strand-matrix.ts) ra Word (.docx) và Excel (.xlsx) đúng mẫu nhà trường:
// mỗi bài kiểm tra một bảng "Ma trận nội dung", thêm một bảng "Ma trận câu hỏi"; đầu trang quốc hiệu, cuối trang Duyệt của BGH / Người lập.
// Cả hai định dạng dựng từ CÙNG một lưới ô (Grid) nên Word và Excel luôn giống nhau.
import { XS, range, sheetName, type XCell, type XSheet } from '../xlsx';
import {
  SM_KIND_NAME, SM_SUBJECT_NAME, cellOf, fmtNum, levelRatio, numberPaper, paperGrid, rowTotal, strandTotal, cellKey,
  type SmPaper, type StrandMatrix,
} from './strand-matrix';

type G = { t: string | number; cs?: number; rs?: number; b?: boolean; left?: boolean };
type Grid = G[][];
const n0 = (x: number) => (x ? fmtNum(x) : '');

/** Bảng ma trận nội dung của một bài */
export function contentGrid(m: StrandMatrix, p: SmPaper): Grid {
  const L = m.levels, F = m.forms, nf = F.length;
  const g: Grid = [
    [{ t: 'Mạch kiến thức, kĩ năng', rs: 2, b: true }, { t: 'Yêu cầu cần đạt', rs: 2, b: true }, { t: 'Nội dung', rs: 2, b: true }, { t: 'Số câu / Số điểm', rs: 2, b: true },
      ...L.map((l) => ({ t: l.name, cs: nf, b: true })), { t: 'Tổng', cs: nf, b: true }],
    [...L.flatMap(() => F.map((f) => ({ t: f.name, b: true }))), ...F.map((f) => ({ t: f.name, b: true }))],
  ];
  for (const s of p.strands) {
    const st = strandTotal(m, s);
    s.rows.forEach((r, i) => {
      const head: G[] = i === 0 ? [{ t: `${s.name}${s.oral ? ' (kiểm tra miệng)' : ''}\n(${fmtNum(st.p)} điểm)`, rs: s.rows.length * 2, b: true, left: true }] : [];
      const cells = (k: 'n' | 'p') => [...L.flatMap((l) => F.map((f) => ({ t: n0(cellOf(r, l.id, f.id)[k]) }))), ...F.map((f) => ({ t: n0(rowTotal(m, r, f.id)[k]) }))];
      g.push([...head, { t: r.yccd, rs: 2, left: true }, { t: r.content + (r.group ? '\n(câu có ý a, b, c…)' : ''), rs: 2, left: true }, { t: 'Số câu' }, ...cells('n')]);
      g.push([{ t: 'Số điểm' }, ...cells('p')]);
    });
  }
  const grid = paperGrid(m, p);
  const sumF = (f: string, k: 'n' | 'p') => L.reduce((a, l) => a + (grid[cellKey(l.id, f)]?.[k] ?? 0), 0);
  const line = (k: 'n' | 'p') => [...L.flatMap((l) => F.map((f) => ({ t: n0(grid[cellKey(l.id, f.id)]?.[k] ?? 0), b: true }))), ...F.map((f) => ({ t: n0(sumF(f.id, k)), b: true }))];
  g.push([{ t: 'Tổng', rs: 3, cs: 3, b: true }, { t: 'Số câu', b: true }, ...line('n')]);
  g.push([{ t: 'Số điểm', b: true }, ...line('p')]);
  const ratio = levelRatio(m, p);
  const mixed = p.strands.some((s) => s.oral) && p.strands.some((s) => !s.oral);
  g.push([{ t: mixed ? 'Tỉ lệ (không tính phần miệng)' : 'Tỉ lệ', b: true }, ...ratio.map((x) => ({ t: `${fmtNum(x)}%`, cs: nf, b: true })), { t: `100%`, cs: nf, b: true }]);
  return g;
}

/** Bảng ma trận câu hỏi (mọi bài): mỗi mạch 3 dòng Số câu / Câu số / Số điểm theo mức */
export function questionGrid(m: StrandMatrix): Grid {
  const L = m.levels;
  const g: Grid = [[{ t: 'Mạch kiến thức, kĩ năng', b: true }, { t: 'Số câu / Số điểm', b: true }, ...L.map((l) => ({ t: l.name, b: true })), { t: 'Tổng', b: true }]];
  for (const p of m.papers) {
    const nums = numberPaper(m, p);
    for (const s of p.strands) {
      const at = (lv?: string) => nums.filter((x) => x.strandId === s.id && (!lv || x.level === lv));
      const cnt = (lv?: string) => at(lv).reduce((a, x) => a + x.labels.length, 0);
      const pts = (lv?: string) => at(lv).reduce((a, x) => a + x.each * x.labels.length, 0);
      const lab = (lv?: string) => at(lv).flatMap((x) => x.labels).join(', ');
      const name = `${m.papers.length > 1 ? `${p.name}: ` : ''}${s.name}${s.oral ? ' (miệng)' : ''}`;
      g.push([{ t: name, rs: 3, b: true, left: true }, { t: 'Số câu' }, ...L.map((l) => ({ t: n0(cnt(l.id)) })), { t: n0(cnt()), b: true }]);
      g.push([{ t: 'Câu số' }, ...L.map((l) => ({ t: lab(l.id) })), { t: lab(), b: true }]);
      g.push([{ t: 'Số điểm' }, ...L.map((l) => ({ t: n0(pts(l.id)) })), { t: n0(pts()), b: true }]);
    }
  }
  return g;
}

const gridCols = (g: Grid) => g[0].reduce((a, c) => a + (c.cs ?? 1), 0);
const titleOf = (m: StrandMatrix, kindLabel: string, p?: SmPaper) =>
  [`${kindLabel} KTĐK ${SM_KIND_NAME[m.kind].toLocaleUpperCase('vi')}`.replace(/\s+/g, ' '), `MÔN ${SM_SUBJECT_NAME[m.subject].toLocaleUpperCase('vi')} LỚP ${m.grade}${p && m.papers.length > 1 ? ` – ${p.name.toLocaleUpperCase('vi')}` : ''}`, `Năm học ${m.year}-${m.year + 1}`];
const dateLine = (m: StrandMatrix) => `${m.head.place || '…………'}, ${m.head.date || 'ngày …… tháng …… năm ……'}`;

/* ---------- Word ---------- */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>');
function gridHtml(g: Grid, firstW: number[]): string {
  const tr = g.map((r, ri) => `<tr>${r.map((c, ci) => {
    const w = ri === 0 && firstW[ci] ? ` width="${firstW[ci]}%"` : '';
    const st = `text-align:${c.left ? 'left' : 'center'};vertical-align:middle;font-size:11pt`;
    return `<td${c.cs ? ` colspan="${c.cs}"` : ''}${c.rs ? ` rowspan="${c.rs}"` : ''}${w} style="${st}">${c.b ? `<b>${esc(String(c.t))}</b>` : esc(String(c.t))}</td>`;
  }).join('')}</tr>`).join('');
  return `<table border="1" style="border-collapse:collapse;width:100%">${tr}</table>`;
}
function headHtml(m: StrandMatrix): string {
  const h = m.head;
  return `<table style="width:100%"><tr><td width="42%" style="text-align:center">${esc((h.unit || '').toLocaleUpperCase('vi'))}<br/><b>${esc((h.school || '').toLocaleUpperCase('vi'))}</b></td>`
    + `<td width="58%" style="text-align:center"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br/><b>Độc lập - Tự do - Hạnh phúc</b></td></tr></table>`;
}
function signHtml(m: StrandMatrix): string {
  const h = m.head;
  return `<p></p><table style="width:100%"><tr><td width="50%" style="text-align:center"><b>Duyệt của BGH</b><br/><br/><br/><br/><b>${esc(h.principal)}</b></td>`
    + `<td width="50%" style="text-align:center"><i>${esc(dateLine(m))}</i><br/><b>Người lập</b><br/><br/><br/><b>${esc(h.author)}</b></td></tr></table>`;
}
const titleHtml = (lines: string[]) => `<p style="text-align:center"><b>${lines.map(esc).join('<br/>')}</b></p>`;
/** dòng phạm vi kiến thức (chủ đề / bài trong sách thuộc kì) */
const scopeLine = (m: StrandMatrix) => (m.scope?.trim() ? `Phạm vi kiến thức: ${m.scope.trim()}` : '');
const scopeHtml = (m: StrandMatrix) => (scopeLine(m) ? `<p style="text-align:center"><i>${esc(scopeLine(m))}</i></p>` : '');

export function matrixWordHtml(m: StrandMatrix): string {
  const parts = m.papers.map((p) => {
    const g = contentGrid(m, p), nc = gridCols(g), rest = Math.max(1, nc - 4);
    const w = [14, 22, 18, 8, ...Array(rest).fill(38 / rest)];
    return `<div class="Land">${headHtml(m)}${titleHtml(titleOf(m, 'MA TRẬN NỘI DUNG', p))}${scopeHtml(m)}${gridHtml(g, w)}${signHtml(m)}</div>`;
  });
  const q = questionGrid(m), qc = gridCols(q), qr = Math.max(1, qc - 2);
  parts.push(`<div class="Land">${headHtml(m)}${titleHtml(titleOf(m, 'MA TRẬN CÂU HỎI'))}${scopeHtml(m)}${gridHtml(q, [26, 12, ...Array(qr).fill(62 / qr)])}${signHtml(m)}</div>`);
  return `<html><head><meta charset="utf-8"/></head><body>${parts.join('')}</body></html>`;
}

/* ---------- Excel ---------- */
function gridSheet(name: string, m: StrandMatrix, title: string[], g: Grid, cols: number[]): XSheet {
  const nc = gridCols(g);
  const rows: XCell[][] = [];
  const merges: string[] = [];
  const half = Math.max(1, Math.floor(nc * 0.4));
  // đầu trang
  rows.push([{ v: m.head.unit.toLocaleUpperCase('vi'), s: XS.bold }, ...Array(half - 1).fill(null), { v: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', s: XS.bold }]);
  rows.push([{ v: m.head.school.toLocaleUpperCase('vi'), s: XS.bold }, ...Array(half - 1).fill(null), { v: 'Độc lập - Tự do - Hạnh phúc', s: XS.bold }]);
  merges.push(range(0, 0, 0, half - 1), range(1, 0, 1, half - 1), range(0, half, 0, nc - 1), range(1, half, 1, nc - 1));
  rows.push([]);
  const t0 = rows.length;
  rows.push([{ v: title.join('\n'), s: XS.title }]); merges.push(range(t0, 0, t0, nc - 1));
  if (scopeLine(m)) { rows.push([{ v: scopeLine(m), s: XS.italic }]); merges.push(range(t0 + 1, 0, t0 + 1, nc - 1)); }
  // lưới
  const top = rows.length;
  const used: boolean[][] = [];
  g.forEach((r, ri) => {
    const out: XCell[] = Array(nc).fill(null).map(() => ({ v: null, s: XS.center }));
    used[ri] ??= [];
    let c = 0;
    for (const cell of r) {
      while (used[ri][c]) c++;
      const cs = cell.cs ?? 1, rs = cell.rs ?? 1;
      out[c] = { v: typeof cell.t === 'number' ? cell.t : cell.t, s: cell.b ? (cell.left ? XS.boldText : XS.header) : cell.left ? XS.text : XS.center };
      for (let a = 0; a < rs; a++) { used[ri + a] ??= []; for (let b = 0; b < cs; b++) used[ri + a][c + b] = true; }
      if (cs > 1 || rs > 1) merges.push(range(top + ri, c, top + ri + rs - 1, c + cs - 1));
      c += cs;
    }
    rows.push(out);
  });
  rows.push([]);
  const sr = rows.length;
  rows.push([{ v: 'Duyệt của BGH', s: XS.bold }, ...Array(half - 1).fill(null), { v: dateLine(m), s: XS.italic }]);
  rows.push([null, ...Array(half - 1).fill(null), { v: 'Người lập', s: XS.bold }]);
  rows.push([], [], []);
  rows.push([{ v: m.head.principal, s: XS.bold }, ...Array(half - 1).fill(null), { v: m.head.author, s: XS.bold }]);
  for (const r of [sr, sr + 1, sr + 5]) merges.push(range(r, 0, r, half - 1), range(r, half, r, nc - 1));
  return { name, rows, merges, cols, heights: { [t0]: 54, ...(scopeLine(m) ? { [t0 + 1]: 32 } : {}) }, landscape: true, onePage: true, center: true };
}

export function matrixSheets(m: StrandMatrix): XSheet[] {
  const used = new Set<string>();
  const sheets = m.papers.map((p) => {
    const g = contentGrid(m, p);
    const rest = gridCols(g) - 4;
    return gridSheet(sheetName(`MT ${p.name}`, used), m, titleOf(m, 'MA TRẬN NỘI DUNG', p), g, [18, 30, 24, 10, ...Array(rest).fill(7)]);
  });
  const q = questionGrid(m);
  sheets.push(gridSheet(sheetName('MT câu hỏi', used), m, titleOf(m, 'MA TRẬN CÂU HỎI'), q, [30, 12, ...Array(gridCols(q) - 2).fill(14)]));
  return sheets;
}

/** tên file gọn: "ma-tran-tieng-viet-lop1-ck1-2026" */
export const matrixFile = (m: StrandMatrix) => `ma-tran-${m.subject}-lop${m.grade}-${m.kind}-${m.year}`;
