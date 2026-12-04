// Bộ phiếu studio → HTML kiểu Word (xếp theo thứ tự trên trang: trên → dưới, trái → phải) để tải .docx.
// Word không đặt được phần tử tự do như trang A4 trong studio, nên đây là bản "chữ + bảng + hình"; bản in đúng y hệt dùng In / PDF.
import { MASCOT_EMOJI, type WsDeck, type WsEl } from './types';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>');
const pic = (v: string | undefined, size: number) => (!v ? '' : v.startsWith('/') ? `<img data-img="${v}" width="${size}" height="${size}" alt="" />` : esc(v));
const grid = (cells: string[], cols: number, border = false) => {
  const rows: string[] = [];
  for (let k = 0; k < cells.length; k += cols) {
    const r = cells.slice(k, k + cols);
    while (r.length < cols) r.push('');
    rows.push(`<tr>${r.map((c) => `<td width="${Math.round(100 / cols)}%" style="padding:3pt 6pt;text-align:center${border ? ';border:1px solid #94a3b8' : ''}">${c}</td>`).join('')}</tr>`);
  }
  return `<table width="100%" cellspacing="0" cellpadding="4" style="width:100%;border-collapse:collapse">${rows.join('')}</table>`;
};

function elHtml(el: WsEl): string {
  switch (el.kind) {
    case 'header':
      return `<p style="text-align:center;font-size:15pt;margin:2pt 0"><b>${esc(el.title)}</b></p>${el.sub ? `<p style="text-align:center;margin:0 0 4pt">${esc(el.sub)}</p>` : ''}`
        + (el.showStudentInfo ? `<p>${esc(el.nameLabel)} ………………………………………………… ${esc(el.classLabel)} ……………</p>` : '');
    case 'ribbon':
      return `<p style="text-align:center;font-size:15pt;margin:6pt 0"><b>${esc(el.text)}</b></p>`;
    case 'prompt':
      return `<p style="margin:8pt 0 3pt"><b>${MASCOT_EMOJI[el.mascot]} Bài ${esc(el.num)}.</b> <b>${esc(el.text)}</b></p>`;
    case 'mcq':
      return el.items.map((it) => `${it.q ? `<p>${esc(it.q)}</p>` : ''}${grid(it.opts.map(esc), el.cols)}`).join('');
    case 'match':
      if (el.layout === 'rows') return grid(el.leftItems.map((l) => pic(l.icon, 48) || esc(l.label)), el.leftItems.length, true) + '<p></p>' + grid(el.rightItems.map((r) => esc(r.label)), el.rightItems.length, true);
      return `<table width="100%" cellspacing="0" cellpadding="4" style="width:100%">${el.leftItems.map((l, i) => `<tr><td width="42%" style="border:1px solid #94a3b8;padding:3pt 6pt">${pic(l.icon, 28)} ${esc(l.label)}</td><td width="16%" style="text-align:center">•&nbsp;&nbsp;&nbsp;•</td><td width="42%" style="border:1px solid #94a3b8;padding:3pt 6pt">${esc(el.rightItems[i]?.label ?? '')}</td></tr>`).join('')}</table>`;
    case 'fill_cards':
      return grid(el.items.map((it) => `<p style="text-align:center;margin:0">${pic(it.icon, 56)}</p><p style="text-align:center;margin:2pt 0 0">${esc(it.caption)}</p>`), Math.min(5, Math.max(2, el.items.length)), true);
    case 'tf_table':
      return `<table width="100%" border="1" cellspacing="0" cellpadding="4" style="width:100%;border-collapse:collapse">${el.rows.map((r) => `<tr><td>${esc(r)}</td><td width="40">&nbsp;</td></tr>`).join('')}</table>`;
    case 'train':
      return `${el.bubbleText ? `<p><i>${esc(el.bubbleText)}</i></p>` : ''}${grid(['🚂', ...el.cars.map((c) => esc(c) || '&nbsp;')], el.cars.length + 1, true)}`;
    case 'calc_card':
      return el.lines.map((l) => `<p style="margin:2pt 0 2pt 18pt">${esc(l)}</p>`).join('');
    case 'pills':
      return grid(el.items.map(esc), el.cols, true) + (el.showWriteLine ? '<p>…………………………………………………………………………………</p>' : '');
    case 'write_circles':
      return el.groups.map((g) => `<p>${esc(g.badgeIcon)} <b>${esc(g.badgeText)}</b>: ${Array.from({ length: g.circles }, () => '…………………').join('   ')}</p>`).join('');
    case 'odd_one':
      return `<p><b>${esc(el.badgeText)}</b>: ${el.words.map(esc).join(' &nbsp;&nbsp; ')}</p>`;
    case 'img':
      return el.src ? `<p style="text-align:center">${pic(el.src, Math.min(180, Math.round(el.w * 0.6)))}</p>` : '';
    case 'lines':
      return Array.from({ length: el.rows }, () => '<p>……………………………………………………………………………………………</p>').join('');
    case 'table':
      return `<table width="100%" border="1" cellspacing="0" cellpadding="4" style="width:100%;border-collapse:collapse">${el.cells.map((r, ri) => `<tr>${r.map((c) => (ri === 0 && el.header ? `<th style="background:${el.color}">${esc(c)}</th>` : `<td style="text-align:center">${esc(c) || '&nbsp;'}</td>`)).join('')}</tr>`).join('')}</table>`;
    case 'text':
    default:
      return `<p style="font-size:${Math.round(el.size * 0.8)}pt;${el.bold ? 'font-weight:bold;' : ''}${el.italic ? 'font-style:italic;' : ''}text-align:${el.align}">${esc(el.text)}</p>`;
  }
}

export function deckToHtml(deck: WsDeck): string {
  const body = deck.pages.map((p, i) => {
    const els = [...p.elements].sort((a, b) => (Math.abs(a.y - b.y) < 12 ? a.x - b.x : a.y - b.y));
    return `<div${i ? ' style="page-break-before: always"' : ''}>${els.map(elHtml).join('\n')}</div>`;
  }).join('');
  return `<html><head><meta charset="utf-8"><title>${esc(deck.title)}</title><style>body{font-family:'Times New Roman';font-size:13pt} p{margin:3pt 0}</style></head><body>${body}</body></html>`;
}
