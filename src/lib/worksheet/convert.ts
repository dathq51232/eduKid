// Chuyển phiếu / đề đã sinh (Phiếu bài tập, Đề kiểm tra, Phiếu chính tả) thành các phần tử sửa được trong Studio phiếu.
// Xếp từ trên xuống, hết trang A4 thì sang trang mới. Chỉ chạy ở trình duyệt khi thầy cô bấm "Thiết kế trong Studio" (nạp động).
import type { Matrix, Paper } from '@/lib/exams/matrix';
import type { ExamMeta } from '@/lib/exams/word';
import { answerText } from '@/lib/exams/word';
import type { Sheet } from '@/lib/spelling/worksheet';
import { illustrationIconSrc } from '@/lib/illustration-icons';
import { wsUid, type MascotBadge, type WsDeck, type WsEl, type WsFrameTheme, type WsPage, type WsPromptEl } from './types';

const X = 40;
const W = 714;
const TOP = 30;
const BOTTOM = 1070;
const MASCOTS: MascotBadge[] = ['owl', 'turtle', 'crab', 'octopus', 'bee', 'star'];
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const lower = 'abcdefghij';

/** số dòng ước lượng của một đoạn chữ ở bề rộng w (px) với cỡ chữ ~14px */
const lineCount = (text: string, w = W) => text.split('\n').reduce((a, l) => a + Math.max(1, Math.ceil((l.length * 7.4) / w)), 0);
const fmt = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

/** Trình xếp: nhận phần tử (y tương đối 0), tự sang trang khi tràn */
class Flow {
  pages: WsPage[] = [];
  y = TOP;
  constructor(private theme: WsFrameTheme) { this.newPage(); }
  newPage() {
    this.pages.push({ id: wsUid(), theme: this.theme, showStudentBar: false, elements: [] });
    this.y = TOP;
  }
  /** đặt một cụm phần tử đi liền nhau (không tách trang giữa cụm) */
  group(els: WsEl[], gap = 10) {
    if (!els.length) return;
    const h = Math.max(...els.map((e) => e.y + e.h));
    if (this.y + h > BOTTOM && this.y > TOP) this.newPage();
    const page = this.pages[this.pages.length - 1];
    for (const e of els) page.elements.push({ ...e, y: e.y + this.y } as WsEl);
    this.y += h + gap;
  }
}

const prompt = (num: string, text: string, mascot: MascotBadge, y = 0): WsPromptEl => ({
  id: wsUid(), kind: 'prompt', x: X, y, w: W, h: Math.max(34, 18 * lineCount(text, W - 50) + 14), num, mascot, text,
});
const text = (t: string, y: number, h?: number, extra: Partial<Extract<WsEl, { kind: 'text' }>> = {}): WsEl => ({
  id: wsUid(), kind: 'text', x: X + 22, y, w: W - 22, h: h ?? 22 * lineCount(t, W - 30) + 10, text: t, size: 15, color: '#1e293b', bold: false, align: 'left', ...extra,
});
const head = (title: string, sub: string, withInfo: boolean): WsEl => ({
  id: wsUid(), kind: 'header', x: X, y: 0, w: W, h: withInfo ? 96 : 62, title, sub, showStudentInfo: withInfo, nameLabel: 'Họ và tên:', classLabel: 'Lớp:',
});

/** Phần thân của một câu hỏi (dưới dòng đề bài) */
function questionBody(q: Paper['slots'][number]['q'], y: number): WsEl[] {
  const opts = q.options;
  switch (q.type) {
    case 'single_choice':
    case 'multiple_choice': {
      const short = opts.every((o) => o.length <= 16);
      const cols = short && opts.length <= 4 ? 4 : 2;
      return [{
        id: wsUid(), kind: 'mcq', x: X + 22, y, w: W - 22, h: Math.ceil(opts.length / cols) * 30 + 10, cols, bullet: 'dot',
        items: [{ q: '', opts: opts.map((o, i) => `${LETTERS[i]}. ${o}`) }],
      }];
    }
    case 'true_false':
      return [{ id: wsUid(), kind: 'tf_table', x: X + 22, y, w: W - 22, h: 40, scene: 'none', rows: ['Đúng ghi Đ, sai ghi S vào ô trống'] }];
    case 'true_false_table': {
      const rows = q.statements ?? [];
      return [{ id: wsUid(), kind: 'tf_table', x: X + 22, y, w: W - 22, h: rows.length * 36 + 8, scene: 'none', rows }];
    }
    case 'fill_blanks': {
      const t = (q.blanks ?? []).map((l) => l.replace(/\{\}/g, '…………')).join('\n');
      return t ? [text(t, y)] : [];
    }
    case 'grouping': {
      const cards = (q.left ?? []).map((t, i) => `${i + 1}. ${t}`);
      return [
        { id: wsUid(), kind: 'pills', x: X + 22, y, w: W - 22, h: Math.ceil(cards.length / 3) * 44, cols: 3, items: cards },
        { id: wsUid(), kind: 'table', x: X + 22, y: y + Math.ceil(cards.length / 3) * 44 + 8, w: W - 22, h: 84, header: true, color: '#dbeafe', cells: [opts, opts.map(() => '')] },
      ];
    }
    case 'pair_grid':
    case 'matching': {
      const n = Math.max(q.left?.length ?? 0, opts.length);
      return [{
        id: wsUid(), kind: 'match', x: X + 22, y, w: W - 22, h: n * 42 + 4, layout: 'cols',
        leftItems: Array.from({ length: n }, (_, i) => ({ label: q.left?.[i] != null ? `${i + 1}. ${q.left[i]}` : '' })),
        rightItems: Array.from({ length: n }, (_, i) => ({ label: opts[i] != null ? `${lower[i]}. ${opts[i]}` : '' })),
      }];
    }
    case 'ordering':
      return [{ id: wsUid(), kind: 'pills', x: X + 22, y, w: W - 22, h: Math.ceil(opts.length / 3) * 44, cols: 3, items: opts.map((o) => `☐ ${o}`) }];
    default:
      return [{ id: wsUid(), kind: 'lines', x: X + 22, y, w: W - 22, h: 56, style: 'cham', rows: 2, color: '#64748b' }];
  }
}

/** Phiếu bài tập / đề kiểm tra (đề A, B… mỗi đề sang trang mới), kèm trang đáp án nếu muốn */
export function papersToDeck(meta: ExamMeta, papers: Paper[], opt: { points?: Matrix['points']; withKeys?: boolean } = {}): WsDeck {
  const theme: WsFrameTheme = meta.subjectName === 'Toán' ? 'green' : meta.subjectName === 'Tiếng Anh' ? 'purple' : 'blue';
  const f = new Flow(theme);
  papers.forEach((paper, pi) => {
    if (pi > 0) f.newPage();
    const kind = meta.worksheet ? 'PHIẾU' : 'ĐỀ';
    const sub = [meta.school, `Môn ${meta.subjectName} – Lớp ${meta.grade}`, paper.code ? `${kind} ${paper.code}` : '', !meta.worksheet && meta.minutes ? `Thời gian: ${meta.minutes} phút` : '', meta.topic ?? '']
      .filter(Boolean).join(' · ');
    f.group([head((meta.title || 'Phiếu bài tập').toUpperCase(), sub, true)], 14);
    paper.slots.forEach((s, i) => {
      const pts = !meta.worksheet && opt.points ? ` (${fmt(opt.points[s.muc] ?? 0)} điểm)` : '';
      const p = prompt(String(i + 1), `${s.q.prompt}${pts}`, MASCOTS[i % MASCOTS.length]);
      if (s.q.source) {
        p.questionSource = s.q.source;
        p.questionSnapshot = {
          type: s.q.type, prompt: s.q.prompt, options: [...(s.q.options ?? [])],
          ...(s.q.left ? { left: [...s.q.left] } : {}),
          ...(s.q.blanks ? { blanks: [...s.q.blanks] } : {}),
          ...(s.q.statements ? { statements: [...s.q.statements] } : {}),
          answer: s.q.answer as unknown as Record<string, unknown>,
          ...(s.q.explanation ? { explanation: s.q.explanation } : {}),
          lessonTitle: s.q.lessonTitle, ...(s.q.outcome ? { outcome: s.q.outcome } : {}), muc: s.q.muc,
        };
      }
      const body = questionBody(s.q, p.h + 4);
      p.questionGroupId = p.id;
      for (const element of body) element.questionGroupId = p.id;
      f.group([p, ...body], 12);
    });
    if (meta.worksheet) f.group([text(`Em làm đúng: ……… / ${paper.slots.length} câu.`, 0, 30, { italic: true, color: '#475569' })]);
  });
  if (opt.withKeys) {
    papers.forEach((paper) => {
      f.newPage();
      f.group([head(`ĐÁP ÁN${paper.code ? ` – ${meta.worksheet ? 'PHIẾU' : 'ĐỀ'} ${paper.code}` : ''}`, `${meta.title} · Môn ${meta.subjectName} lớp ${meta.grade}`, false)], 14);
      // bảng đáp án chia khúc 18 dòng để không tràn trang
      for (let k = 0; k < paper.slots.length; k += 18) {
        const part = paper.slots.slice(k, k + 18);
        const cells = [['Câu', 'Mức', 'Đáp án'], ...part.map((s, j) => [String(k + j + 1), `M${s.muc}`, answerText(s.q)])];
        f.group([{ id: wsUid(), kind: 'table', x: X, y: 0, w: W, h: cells.length * 34, header: true, color: '#dcfce7', cells }]);
      }
    });
  }
  return { id: wsUid(), title: meta.title || 'Phiếu bài tập', pages: f.pages, updatedAt: new Date().toISOString() };
}

const picSrc = (name: string) => (name.startsWith('/') ? name : illustrationIconSrc(name) ?? `/emoji/${name}.png`);
const gapWord = (it: Sheet['sections'][number]['items'][number]) => it.parts.map((p) => (p.ans ? '….' : p.text)).join('');

/** Phiếu chính tả → studio */
export function spellingToDeck(sheet: Sheet, info: { school?: string; className?: string; teacher?: string; withKey?: boolean } = {}, source?: { html: string; screenCss?: string; filename?: string }): WsDeck {
  const f = new Flow('coral');
  const sub = [info.school, info.className ? `Lớp ${info.className}` : '', info.teacher ? `GV: ${info.teacher}` : '', sheet.subtitle, sheet.scope ? `Ôn: ${sheet.scope}` : ''].filter(Boolean).join(' · ');
  f.group([head(sheet.title.toUpperCase(), sub, true)], 12);
  if (sheet.rules.length) {
    const t = `💡 Ghi nhớ: ${sheet.rules.join(' ')}`;
    f.group([{ id: wsUid(), kind: 'text', x: X, y: 0, w: W, h: 22 * lineCount(t, W - 30) + 18, text: t, size: 14, color: '#7c2d12', bold: false, align: 'left', bg: '#fff8e1', border: '#ffb300' }], 12);
  }
  sheet.sections.forEach((s, i) => {
    const p = prompt(String(i + 1), s.heading, MASCOTS[(i + 2) % MASCOTS.length]);
    const y = p.h + 6;
    if (s.kind === 'pics') {
      const rows: Sheet['sections'][number]['items'][] = [];
      for (let k = 0; k < s.items.length; k += 5) rows.push(s.items.slice(k, k + 5));
      rows.forEach((r, ri) => f.group([
        ...(ri === 0 ? [p] : []),
        { id: wsUid(), kind: 'fill_cards', x: X + 10, y: ri === 0 ? y : 0, w: W - 10, h: 122, shape: 'rect', items: r.map((it) => ({ icon: it.pic ? picSrc(it.pic) : '🖼️', caption: gapWord(it) })) },
      ], ri === rows.length - 1 ? 12 : 6));
      return;
    }
    if (s.kind === 'words' || s.kind === 'choose') {
      const items = s.kind === 'words' ? s.items.map(gapWord) : s.items.map((it) => (it.alt ? (it.altFirst ? `${it.alt}  /  ${it.w}` : `${it.w}  /  ${it.alt}`) : it.w));
      const cols = s.kind === 'words' ? 4 : 3;
      f.group([p, { id: wsUid(), kind: 'pills', x: X + 10, y, w: W - 10, h: Math.ceil(items.length / cols) * 46, cols, items }], 12);
      return;
    }
    const sents = s.sentences ?? s.items.map((it) => it.full);
    const t = sents.join(' ');
    const rows = Math.min(8, Math.max(2, Math.ceil(lineCount(t, W) * 1.5)));
    f.group([p, text(t, y, undefined, { size: 16, italic: true }), { id: wsUid(), kind: 'lines', x: X + 10, y: y + 22 * lineCount(t, W - 30) + 16, w: W - 10, h: rows * 44, style: 'oli', rows, color: '#93c5fd' }], 12);
  });
  // Trang đáp án bám đúng logic sheetHtml: chỉ hiện đáp án cho bài có câu hỏi,
  // không đưa phần tập chép tự do vào bảng đáp án.
  if (info.withKey) {
    const answerSections = sheet.sections.filter((section) => section.kind !== 'copy');
    if (answerSections.length) {
      f.newPage();
      f.group([head('ĐÁP ÁN PHIẾU CHÍNH TẢ', [sheet.subtitle, sheet.scope ? `Ôn: ${sheet.scope}` : ''].filter(Boolean).join(' · '), false)], 12);
      for (const section of answerSections) {
        const kind = section.kind === 'pics' ? 'Tranh' : section.kind === 'words' ? 'Điền chữ' : 'Chọn đúng';
        const cells = [
          ['Bài / Nội dung', 'Câu', 'Đáp án'],
          ...section.items.map((item, index) => [
            section.heading,
            String(index + 1),
            section.kind === 'choose' ? item.full : item.ans.join(' / '),
          ]),
        ];
        // Tách từng nhóm theo tối đa 15 câu để không xé bảng ở cuối trang.
        for (let k = 1; k < cells.length; k += 15) {
          const part = [cells[0], ...cells.slice(k, k + 15)];
          const tableH = part.length * 34;
          if (f.y + tableH > BOTTOM && f.y > TOP + 70) f.newPage();
          f.group([{
            id: wsUid(), kind: 'text', x: X, y: 0, w: W, h: 24,
            text: `Bài: ${section.heading} · ${kind}`, size: 14, color: '#9a3412', bold: true, align: 'left',
          }], 4);
          f.group([{
            id: wsUid(), kind: 'table', x: X, y: 0, w: W, h: tableH,
            header: true, color: '#ffedd5', cells: part,
          }], 10);
        }
      }
    }
  }
  return { id: wsUid(), title: `${sheet.title} · ${sheet.subtitle}`, pages: f.pages, ...(source ? { document: source } : {}), updatedAt: new Date().toISOString() };
}
