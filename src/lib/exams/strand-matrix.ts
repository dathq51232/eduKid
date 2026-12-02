// Ma trận đề kiểm tra THEO MẠCH KIẾN THỨC, KĨ NĂNG (mẫu nhà trường, Thông tư 27/2020) — dùng chung cho Toán, Tiếng Việt, Tiếng Anh.
// Giáo viên chỉ điền MỘT bảng gốc: bài kiểm tra → mạch → dòng (yêu cầu cần đạt, nội dung) → ô [mức × hình thức] = số câu + số điểm.
// Ma trận nội dung (từng bài), ma trận câu hỏi (câu số), dòng tổng, tỉ lệ… đều TÍNH RA từ bảng gốc nên không thể lệch nhau.
// Mức, hình thức (TN/TL/Nói…), số bài, mạch, dòng: thêm / xoá / đổi tên tuỳ ý. Mẫu dựng sẵn chỉ là điểm xuất phát.

export type SmSubject = 'toan' | 'tieng-viet' | 'tieng-anh';
export const SM_SUBJECT_NAME: Record<SmSubject, string> = { toan: 'Toán', 'tieng-viet': 'Tiếng Việt', 'tieng-anh': 'Tiếng Anh' };
export type SmKind = 'gk1' | 'ck1' | 'gk2' | 'ck2' | 'khac';
export const SM_KIND_NAME: Record<SmKind, string> = { gk1: 'giữa học kì I', ck1: 'cuối học kì I', gk2: 'giữa học kì II', ck2: 'cuối học kì II', khac: '' };

export type SmCol = { id: string; name: string };
/** n: số câu; p: TỔNG điểm của ô (mỗi câu = p / n) */
export type SmCell = { n: number; p: number };
/** group: các câu của dòng là câu con của MỘT câu lớn (3a, 3b, 3c) */
/** codes: mã YCCĐ trong chương trình (src/lib/curriculum) mà dòng kiểm tra */
export type SmRow = { id: string; yccd: string; content: string; group?: boolean; codes?: string[]; cells: Record<string, SmCell> };
/** oral: kiểm tra miệng (đọc thành tiếng, nói) — đánh số riêng, không tính vào tỉ lệ mức của phần làm bài viết */
export type SmStrand = { id: string; name: string; oral?: boolean; rows: SmRow[] };
/** target: tỉ lệ mức mong muốn (%, theo thứ tự levels) — bỏ trống = không soát */
export type SmPaper = { id: string; name: string; score: number; minutes?: number; target?: number[]; strands: SmStrand[] };
export type SmHead = { unit: string; school: string; place: string; date: string; author: string; principal: string };
export type StrandMatrix = {
  v: 1; subject: SmSubject; grade: number; kind: SmKind; year: number;
  levels: SmCol[]; forms: SmCol[]; papers: SmPaper[]; head: SmHead;
  /** phạm vi kiến thức (chủ đề / bài trong sách thuộc kì) — in dưới tên ma trận */
  scope?: string;
};

export const cellKey = (levelId: string, formId: string) => `${levelId}|${formId}`;
let seq = 0;
export const smId = (p = 'x') => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;
const round2 = (x: number) => Math.round(x * 100) / 100;
export const fmtNum = (x: number) => String(round2(x)).replace('.', ',');

/* ---------- tính toán ---------- */
export const cellOf = (r: SmRow, l: string, f: string): SmCell => r.cells[cellKey(l, f)] ?? { n: 0, p: 0 };
export type Tot = { n: number; p: number };
const add = (a: Tot, b: Tot): Tot => ({ n: a.n + b.n, p: round2(a.p + b.p) });
const Z: Tot = { n: 0, p: 0 };

export function rowTotal(m: StrandMatrix, r: SmRow, f?: string): Tot {
  return m.levels.reduce((t, l) => m.forms.reduce((t2, fo) => (f && fo.id !== f ? t2 : add(t2, cellOf(r, l.id, fo.id))), t), Z);
}
export const strandTotal = (m: StrandMatrix, s: SmStrand): Tot => s.rows.reduce((t, r) => add(t, rowTotal(m, r)), Z);
/** tổng của bài theo [mức][hình thức]; onlyWritten: bỏ mạch kiểm tra miệng */
export function paperGrid(m: StrandMatrix, p: SmPaper, onlyWritten = false): Record<string, Tot> {
  const g: Record<string, Tot> = {};
  for (const s of p.strands) if (!(onlyWritten && s.oral)) for (const r of s.rows) for (const l of m.levels) for (const f of m.forms) {
    const k = cellKey(l.id, f.id); g[k] = add(g[k] ?? Z, cellOf(r, l.id, f.id));
  }
  return g;
}
export const paperTotal = (m: StrandMatrix, p: SmPaper, onlyWritten = false): Tot => Object.values(paperGrid(m, p, onlyWritten)).reduce(add, Z);
export function levelTotals(m: StrandMatrix, p: SmPaper, onlyWritten = false): Tot[] {
  const g = paperGrid(m, p, onlyWritten);
  return m.levels.map((l) => m.forms.reduce((t, f) => add(t, g[cellKey(l.id, f.id)] ?? Z), Z));
}
/** tỉ lệ mức (%) — tính trên phần làm bài viết nếu bài có kiểm tra miệng */
export function levelRatio(m: StrandMatrix, p: SmPaper): number[] {
  const hasOral = p.strands.some((s) => s.oral) && p.strands.some((s) => !s.oral);
  const lt = levelTotals(m, p, hasOral), sum = lt.reduce((a, t) => a + t.p, 0);
  return lt.map((t) => (sum ? Math.round((t.p / sum) * 1000) / 10 : 0));
}

/* ---------- câu số ---------- */
/** Đánh số câu trong từng bài: theo mạch → dòng → mức → hình thức. Mạch kiểm tra miệng đánh số riêng.
 *  Dòng "câu con": cả dòng là một câu lớn, các câu nhỏ đánh a, b, c… */
export type Numbered = { strandId: string; rowId: string; level: string; form: string; labels: string[]; each: number };
export function numberPaper(m: StrandMatrix, p: SmPaper): Numbered[] {
  const out: Numbered[] = [];
  const counter = { oral: 0, written: 0 };
  for (const s of p.strands) for (const r of s.rows) {
    const key = s.oral ? 'oral' : 'written';
    const total = rowTotal(m, r).n;
    if (!total) continue;
    const big = r.group && total > 1 ? ++counter[key] : 0;
    let sub = 0;
    for (const l of m.levels) for (const f of m.forms) {
      const c = cellOf(r, l.id, f.id);
      if (!c.n) continue;
      const labels = Array.from({ length: c.n }, () => (big ? `${big}${String.fromCharCode(97 + sub++)}` : String(++counter[key])));
      out.push({ strandId: s.id, rowId: r.id, level: l.id, form: f.id, labels, each: round2(c.p / c.n) });
    }
  }
  return out;
}

/* ---------- soát lỗi ---------- */
export type Issue = { level: 'error' | 'warn'; text: string };
export function checkMatrix(m: StrandMatrix): Issue[] {
  const out: Issue[] = [];
  if (!m.levels.length || !m.forms.length) out.push({ level: 'error', text: 'Cần ít nhất 1 mức và 1 hình thức.' });
  for (const p of m.papers) {
    const pn = `“${p.name}”`;
    const t = paperTotal(m, p);
    if (Math.abs(t.p - p.score) > 0.001) out.push({ level: 'error', text: `${pn}: tổng điểm ${fmtNum(t.p)}, cần đúng ${fmtNum(p.score)} điểm.` });
    if (!p.strands.length) out.push({ level: 'warn', text: `${pn}: chưa có mạch nào.` });
    for (const s of p.strands) {
      if (!s.name.trim()) out.push({ level: 'warn', text: `${pn}: có mạch chưa đặt tên.` });
      for (const r of s.rows) {
        const rn = `${pn} · ${s.name || 'mạch'} · ${r.content || r.yccd || 'dòng'}`.slice(0, 120);
        if (!rowTotal(m, r).n) out.push({ level: 'warn', text: `${rn}: chưa có câu nào.` });
        for (const l of m.levels) for (const f of m.forms) {
          const c = cellOf(r, l.id, f.id);
          const at = `${rn} (${l.name}, ${f.name})`;
          if (c.n > 0 && c.p <= 0) out.push({ level: 'error', text: `${at}: có ${c.n} câu nhưng chưa có điểm.` });
          else if (c.n === 0 && c.p > 0) out.push({ level: 'error', text: `${at}: có điểm nhưng chưa có câu.` });
          else if (c.n > 0 && Math.abs(Math.round((c.p / c.n) * 4) - (c.p / c.n) * 4) > 0.001) out.push({ level: 'warn', text: `${at}: mỗi câu ${fmtNum(c.p / c.n)} điểm — nên là bội của 0,25.` });
        }
      }
    }
    // trắc nghiệm ở mức cao nhất
    const last = m.levels[m.levels.length - 1], tn = m.forms.find((f) => /^tn$|trắc/i.test(f.id) || /trắc|^tn$/i.test(f.name));
    if (last && tn && m.levels.length > 1 && (paperGrid(m, p)[cellKey(last.id, tn.id)]?.n ?? 0) > 0) out.push({ level: 'warn', text: `${pn}: có câu trắc nghiệm ở ${last.name} — thường mức này nên là tự luận.` });
    if (p.target?.length === m.levels.length) {
      const r = levelRatio(m, p);
      const off = m.levels.map((l, i) => ({ l, d: r[i] - (p.target![i] ?? 0) })).filter((x) => Math.abs(x.d) >= 5);
      if (off.length) out.push({ level: 'warn', text: `${pn}: tỉ lệ mức ${r.map((x) => `${fmtNum(x)}%`).join(' / ')} lệch mục tiêu ${p.target.join(' / ')}% (${off.map((x) => x.l.name).join(', ')}).` });
    }
  }
  return out;
}

/* ---------- mẫu dựng sẵn ---------- */
const LEVELS: SmCol[] = [{ id: 'm1', name: 'Mức 1' }, { id: 'm2', name: 'Mức 2' }, { id: 'm3', name: 'Mức 3' }];
const FORMS: SmCol[] = [{ id: 'tn', name: 'TN' }, { id: 'tl', name: 'TL' }];
/** c('m1tn', 2, 1, 'm3tl', 1, 1) → ô: Mức 1 TN 2 câu 1 điểm; Mức 3 TL 1 câu 1 điểm */
function c(...a: (string | number)[]): Record<string, SmCell> {
  const out: Record<string, SmCell> = {};
  for (let i = 0; i < a.length; i += 3) { const k = String(a[i]); out[cellKey(k.slice(0, 2), k.slice(2))] = { n: Number(a[i + 1]), p: Number(a[i + 2]) }; }
  return out;
}
const row = (content: string, yccd: string, cells: Record<string, SmCell>, group = false): SmRow => ({ id: smId('r'), content, yccd, cells, ...(group ? { group } : {}) });
const strand = (name: string, rows: SmRow[], oral = false): SmStrand => ({ id: smId('s'), name, rows, ...(oral ? { oral } : {}) });
const paper = (name: string, minutes: number, strands: SmStrand[], target?: number[]): SmPaper => ({ id: smId('p'), name, score: 10, minutes, strands, ...(target ? { target } : {}) });

function tvPapers(grade: number): SmPaper[] {
  if (grade <= 1) return [
    paper('Đọc', 40, [
      strand('Đọc thành tiếng', [
        row('Đọc âm, vần', 'Đọc đúng âm, vần; tư thế, cách đưa mắt đọc đúng; âm lượng vừa đủ nghe', c('m1tl', 1, 2)),
        row('Đọc tiếng, từ', 'Đọc trơn, đúng tiếng, từ, cụm từ', c('m1tl', 1, 2)),
        row('Đọc câu', 'Đọc trơn, đúng câu; kết hợp kiểm tra nghe – nói', c('m3tl', 1, 2)),
      ], true),
      strand('Đọc hiểu', [
        row('Hiểu nghĩa từ có gợi ý bằng hình ảnh', 'Đọc hiểu thông qua tranh', c('m1tn', 1, 1)),
        row('Hiểu nghĩa câu có gợi ý', 'Đọc hiểu từ, cụm từ', c('m2tl', 1, 1)),
        row('Đọc đoạn văn ngắn (40–60 chữ) và trả lời câu hỏi', 'Đọc hiểu nội dung', c('m1tn', 2, 1, 'm3tl', 1, 1), true),
      ]),
    ], [50, 25, 25]),
    paper('Viết', 40, [
      strand('Kĩ thuật viết – Chính tả', [row('Nhìn – viết', 'Viết đúng âm, vần, từ, câu; chữ rõ ràng, đúng kiểu, cỡ chữ; đúng chính tả; trình bày sạch sẽ', c('m1tl', 3, 6))]),
      strand('Bài tập', [
        row('Bài tập chính tả âm, vần', 'Vần khó; c/k, g/gh, ng/ngh', c('m2tl', 2, 2)),
        row('Bài tập về câu', 'Viết câu đơn giản theo tranh; trả lời câu hỏi về bản thân, gia đình, trường học; sắp xếp từ ngữ thành câu', c('m3tl', 2, 2)),
      ]),
    ], [60, 20, 20]),
  ];
  const big = grade >= 4;
  return [
    paper('Đọc', big ? 35 : 35, [
      strand('Đọc thành tiếng', [
        row('Đọc đoạn văn / bài thơ', 'Đọc đúng, rõ ràng, tốc độ phù hợp; ngắt nghỉ đúng', c('m1tl', 1, big ? 2 : 3)),
        row('Trả lời câu hỏi về đoạn đọc', 'Nghe hiểu câu hỏi, trả lời đúng ý', c('m2tl', 1, 1)),
      ], true),
      strand('Đọc hiểu', [row('Hiểu nội dung bài đọc', 'Nhận biết chi tiết, hiểu ý chính; liên hệ bản thân', c('m1tn', 4, 2, 'm2tl', 1, 1, 'm3tl', 1, 1))]),
      strand('Luyện từ và câu', [row('Từ ngữ, câu, dấu câu', 'Theo yêu cầu cần đạt của khối', big ? c('m1tn', 2, 1, 'm2tl', 1, 1, 'm3tl', 1, 1) : c('m1tn', 2, 1, 'm2tl', 1, 1))]),
    ], big ? [43, 28, 29] : [50, 33, 17]),
    paper('Viết', big ? 40 : 40, big
      ? [strand('Viết bài văn', [row('Viết bài văn theo yêu cầu', 'Đúng thể loại, đủ bố cục, diễn đạt mạch lạc, dùng từ đặt câu đúng', c('m3tl', 1, 10))])]
      : [
        strand('Chính tả', [row('Nghe – viết', 'Viết đúng chính tả, trình bày đúng, chữ rõ ràng', c('m1tl', 1, 3)), row('Bài tập chính tả', 'Phân biệt âm, vần dễ lẫn', c('m2tl', 1, 1))]),
        strand('Viết đoạn văn', [row('Viết đoạn văn ngắn theo chủ đề', 'Viết 4–5 câu (lớp 2), 5–7 câu (lớp 3) đúng chủ đề', c('m3tl', 1, 6))]),
      ]),
  ];
}

function toanPapers(grade: number): SmPaper[] {
  const tk = grade >= 2;
  return [paper('Toán', 40, [
    strand('Số và phép tính', [
      row('Số và cấu tạo số', 'Đọc, viết, so sánh, xếp thứ tự số', tk ? c('m1tn', 1, 0.5, 'm2tl', 1, 1) : c('m1tn', 2, 1, 'm2tl', 1, 1)),
      row('Phép tính', 'Thực hiện phép tính; tính nhẩm; đặt tính rồi tính', c('m1tl', 1, 2, 'm2tn', 1, 0.5, 'm3tl', 1, 1)),
      row('Giải toán có lời văn', 'Giải bài toán thực tế liên quan đến phép tính đã học', c('m3tl', 1, 2)),
    ]),
    strand('Hình học và đo lường', [
      row('Hình học', 'Nhận biết, mô tả hình; đếm hình', c('m1tn', 1, 0.5, 'm2tn', 1, 0.5)),
      row('Đo lường', 'Đo, đọc, đổi đơn vị; xem đồng hồ, lịch, tiền', c('m1tn', 1, 0.5, 'm2tl', 1, 1)),
    ]),
    ...(tk ? [strand('Thống kê và xác suất', [row('Thống kê, xác suất', 'Đọc, mô tả số liệu; khả năng xảy ra của sự kiện', c('m1tn', 1, 0.5))])] : []),
  ], [40, 30, 30])];
}

function taPapers(): SmPaper[] {
  return [paper('Tiếng Anh', 40, [
    strand('Listening', [
      row('Listen and tick / circle', 'Nghe nhận biết từ, câu quen thuộc', c('m1tn', 4, 1)),
      row('Listen and match / complete', 'Nghe hiểu thông tin chi tiết', c('m2tl', 4, 1)),
      row('Listen and answer', 'Nghe hiểu, trả lời câu hỏi ngắn', c('m3tl', 2, 0.5)),
    ]),
    strand('Reading', [
      row('Read and choose', 'Đọc hiểu từ, câu ngắn', c('m1tn', 4, 1)),
      row('Read and tick True / False', 'Đọc hiểu đoạn văn ngắn', c('m2tn', 4, 1)),
      row('Read and answer', 'Đọc hiểu, trả lời câu hỏi', c('m3tl', 2, 0.5)),
    ]),
    strand('Writing', [
      row('Reorder the letters', 'Viết đúng chính tả từ', c('m1tl', 4, 1)),
      row('Reorder the words', 'Sắp xếp từ thành câu đúng', c('m2tl', 4, 1)),
      row('Write about yourself', 'Viết câu đơn giản về bản thân', c('m3tl', 2, 0.5)),
    ]),
    strand('Speaking', [
      row('Getting to know each other', 'Chào hỏi, giới thiệu bản thân', c('m1tl', 1, 1)),
      row('Talking about pictures', 'Hỏi – đáp theo tranh', c('m2tl', 1, 1)),
      row('Talking about a topic', 'Nói 2–3 câu về chủ đề đã học', c('m3tl', 1, 0.5)),
    ], true),
  ], [40, 40, 20])];
}

/** Mẫu dựng sẵn theo môn / khối (Tiếng Việt lớp 1 theo mẫu ma trận của trường) — mọi thứ sửa được */
export function presetMatrix(subject: SmSubject, grade: number, kind: SmKind, year: number, head?: Partial<SmHead>): StrandMatrix {
  const papers = subject === 'tieng-viet' ? tvPapers(grade) : subject === 'toan' ? toanPapers(grade) : taPapers();
  return {
    v: 1, subject, grade, kind, year, levels: LEVELS.map((x) => ({ ...x })), forms: FORMS.map((x) => ({ ...x })), papers,
    head: { unit: '', school: '', place: '', date: '', author: '', principal: '', ...head },
  };
}

/** Tên ma trận: "Ma trận KTĐK cuối học kì I – Tiếng Việt lớp 1 – 2026-2027" */
export const matrixTitle = (m: StrandMatrix) => `Ma trận KTĐK ${SM_KIND_NAME[m.kind]} – ${SM_SUBJECT_NAME[m.subject]} lớp ${m.grade} – ${m.year}-${m.year + 1}`.replace(/\s+/g, ' ');

/** Ma trận theo mạch lưu chung bảng exam_papers (cột data = { sm }) — nhận ra bằng tiền tố tên, để danh sách đề ngân hàng không lẫn */
export const SM_TITLE_PREFIX = '[Ma trận] ';
export const isSmTitle = (t: string) => t.startsWith(SM_TITLE_PREFIX);
