'use client';

import { useEffect, useMemo, useState } from 'react';
import { Lock, Palette, RefreshCw } from 'lucide-react';
import { useOpenInStudio } from '@/lib/worksheet/handoff';
import DocPreview from '@/components/classroom/DocPreview';
import { ALL_PAIRS, BODY_FONTS, COPY_PAPERS, DEFAULT_LOOK, HAND_FONTS, SHEET_ICONS, makeSheet, picsAvailable, sheetHtml, type BodyFont, type CopyPaper, type HandFont, type Sheet, type SheetLook } from '@/lib/spelling/worksheet';
import type { PairId } from '@/lib/spelling/bank';
import { HK2_WEEK, lessonForWeek, WEEKS } from '@/lib/spelling/curriculum';
import { family, familiesFor, makeUpperSheet, passageOf, type UpperLesson } from '@/lib/spelling/upper';
import { CONTENT_LIVE } from '@/lib/content/store';
import '@/styles/adm.css';
import '@/styles/planner.css';
import '@/styles/btn.css';
import '@/styles/dash.css';
import '@/styles/ws.css';

const KEY = 'edukid:phieu-chinh-ta';
type Saved = { teacher: string; pairs: PairId[]; picCount: number; wordCount: number; chooseCount: number; copy: boolean; withKey: boolean; look?: Partial<SheetLook>; fit?: boolean };
// vùng in của trang A4 (lề 12 mm trên dưới, 12 + 14 mm hai bên), tính ra px CSS (96 px / inch)
const MM = 96 / 25.4, AVAIL_H = 297 * MM - 6, MAX_FIT = 1.2, MIN_FIT = 0.55;
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
/** Đo chiều cao trang đề (trước ngắt trang đáp án) khi dàn trên khổ A4 */
async function measurePage1(html: string): Promise<number> {
  const f = document.createElement('iframe');
  f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
  f.style.cssText = `position:fixed;left:-10000px;top:0;width:${210 * MM}px;height:600px;border:0;visibility:hidden`;
  document.body.appendChild(f);
  try {
    const d = f.contentDocument!;
    d.open(); d.write(html.replace(/<img data-img="/g, `<img src="${BLANK}" data-img="`)); d.close();
    void d.body.offsetHeight;
    await d.fonts?.ready; await new Promise((r) => setTimeout(r, 30));
    const pg = d.querySelector('.ws-page') as HTMLElement | null; // trang đề (đã gồm lề)
    return pg ? pg.offsetHeight : d.body.scrollHeight;
  } finally { f.remove(); }
}
const newSeed = () => Math.floor(Math.random() * 1_000_000_000) + 1;

/** Màn hình xem trước phiếu: khổ A4, lề như khi in */
const SCREEN = `@media screen {
  html { background: #e6eaf0; }
  body { background: #fff; max-width: 21cm; margin: 16px auto 40px !important; padding: 0; box-sizing: border-box; box-shadow: 0 2px 14px rgba(15,23,42,.18); }
  p[style*="page-break-before"] { border-top: 2px dashed #9aa7b8; margin: 0 !important; height: 0; overflow: hidden; }
}
img { max-width: 100%; height: auto; }`;

/** tuần Tiếng Việt 1 ứng với bài cuối đã chọn: "tv1-kntt-t07" → 7; các chủ đề tập hai → học kì 2 */
const weekOfG1 = (id: string | undefined) => { const m = id?.match(/^tv1-kntt-t(\d+)/); return m ? Number(m[1]) : HK2_WEEK; };

/**
 * Mục "Phiếu chính tả" trong Phiếu bài tập (môn Tiếng Việt): bám các tuần đã chọn ở ô Từ bài – Đến bài, đúng khối của lớp.
 * Lớp 1: cặp âm / vần đã học (có tranh); lớp 2–3: cặp "phân biệt …" của tuần; lớp 4–5: lỗi hay gặp + từ trong bài đọc.
 * Có tập chép trích bài đọc, trang đáp án, xem trước A4, in / PDF / Word.
 */
export default function SpellingPart({ grade, lessonIds, className: defaultClass, school, defaultTeacher }: {
  grade: number; lessonIds: string[]; className: string; school: string; defaultTeacher: string;
}) {
  const [className, setClassName] = useState(defaultClass);
  const [teacher, setTeacher] = useState(defaultTeacher);
  const [pairs, setPairs] = useState<PairId[]>(['c-k']);
  const [fams, setFams] = useState<string[]>([]);
  const [picCount, setPicCount] = useState(grade === 1 ? 12 : 0);
  const [wordCount, setWordCount] = useState(grade === 1 ? 12 : 6);
  const [chooseCount, setChooseCount] = useState(2);
  const [copy, setCopy] = useState(true);
  const [withKey, setWithKey] = useState(true);
  const [seed, setSeed] = useState(0);
  const [look, setLook] = useState<SheetLook>(DEFAULT_LOOK);
  const [fit, setFit] = useState(true);
  const [fitScale, setFitScale] = useState(1);
  const [tooMuch, setTooMuch] = useState(false);
  const setL = (p: Partial<SheetLook>) => setLook((l) => ({ ...l, ...p }));

  // nhớ lựa chọn trên máy này
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Saved> | null;
      if (v) {
        if (v.teacher) setTeacher(v.teacher);
        if (Array.isArray(v.pairs) && v.pairs.length) setPairs(v.pairs.filter((p) => ALL_PAIRS.some((a) => a.id === p)));
        if (grade === 1 && typeof v.picCount === 'number') setPicCount(v.picCount);
        if (typeof v.wordCount === 'number') setWordCount(v.wordCount);
        if (typeof v.chooseCount === 'number') setChooseCount(v.chooseCount);
        if (typeof v.copy === 'boolean') setCopy(v.copy);
        if (typeof v.withKey === 'boolean') setWithKey(v.withKey);
        if (v.look) setLook({ ...DEFAULT_LOOK, ...v.look });
        if (typeof v.fit === 'boolean') setFit(v.fit);
      }
    } catch { /* trình duyệt chặn lưu trữ: dùng mặc định */ }
    setSeed(newSeed());
  }, [grade]);
  useEffect(() => {
    if (!seed) return;
    try {
      // số câu có tranh chỉ có ở lớp 1: lớp khác giữ nguyên giá trị đã lưu
      const pc = grade === 1 ? picCount : (JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Saved> | null)?.picCount ?? 12;
      localStorage.setItem(KEY, JSON.stringify({ teacher, pairs, picCount: pc, wordCount, chooseCount, copy, withKey, look, fit } satisfies Saved));
    } catch { /* bỏ qua */ }
  }, [grade, teacher, pairs, picCount, wordCount, chooseCount, copy, withKey, seed, look, fit]);

  // các bài Tiếng Việt của đúng khối lớp (đã nạp ở GradeReady), theo thứ tự sách
  const all = useMemo(() => CONTENT_LIVE.filter((l) => l.subject === 'tieng-viet' && l.grade === grade && l.kind !== 'review'), [grade]);
  const idKey = lessonIds.join('|');
  const { chosen, learned } = useMemo(() => {
    const toU = (l: (typeof all)[number]): UpperLesson => { const p = passageOf(l.questions.map((q) => q.prompt)); return { title: l.title, ref: l.ref, description: l.description, passageTitle: p?.title, passage: p?.text }; };
    const ids = new Set(lessonIds);
    const last = all.reduce((m, l, i) => (ids.has(l.id) ? i : m), -1);
    return { chosen: all.filter((l) => ids.has(l.id)).map(toU), learned: all.slice(0, last + 1).map(toU) };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, idKey]);

  // ---------- lớp 1: tuần → bài cuối đã học → cặp âm, vần dùng được
  const week = grade === 1 ? weekOfG1(lessonIds[lessonIds.length - 1]) : 0;
  const lesson = lessonForWeek(week);
  const learnedPair = (id: PairId) => ALL_PAIRS.find((a) => a.id === id)!.lesson <= lesson;
  useEffect(() => {
    if (grade !== 1) return;
    setPairs((cur) => {
      const ok = cur.filter(learnedPair);
      if (ok.length) return ok.length === cur.length ? cur : ok;
      const newest = ALL_PAIRS.filter((a) => a.lesson <= lesson).sort((a, b) => b.lesson - a.lesson)[0];
      return newest ? [newest.id] : cur;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade, lesson]);
  const togglePair = (id: PairId) => { if (!learnedPair(id)) return; setPairs((p) => (p.includes(id) ? (p.length > 1 ? p.filter((x) => x !== id) : p) : [...p, id])); };
  const usable = grade === 1 ? pairs.filter(learnedPair) : [];

  // ---------- lớp 2–5: cặp chính tả của các tuần đã chọn
  const famInfo = useMemo(() => (grade === 1 ? { all: [], picked: [] } : familiesFor(grade, chosen, learned)), [grade, chosen, learned]);
  useEffect(() => { setFams(famInfo.picked); }, [famInfo]);
  const toggleFam = (id: string) => setFams((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));

  const g1Scope = week >= 18 ? 'Học kì 2' : `Tuần ${week} (Bài ${WEEKS[week - 1]?.from}–${WEEKS[week - 1]?.to})`;
  const sheet: Sheet | null = useMemo(() => {
    if (!seed) return null;
    if (grade === 1) return usable.length ? makeSheet({ pairs: usable, picCount, wordCount, copy, seed, lesson, scope: g1Scope }) : null;
    if (!chosen.length || (!fams.length && !copy)) return null;
    return makeUpperSheet({ grade, lessons: chosen, families: fams, wordCount, chooseCount, copy, seed });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade, usable.join(), fams.join(), chosen, picCount, wordCount, chooseCount, copy, seed, lesson, g1Scope]);

  const baseLook = useMemo(() => ({ ...look, scale: 1 }), [look]);
  // co giãn trang đề vừa đúng 1 trang A4: đo thử rồi nhân cỡ chữ / hình theo tỉ lệ (vài vòng cho khớp)
  useEffect(() => {
    if (!sheet || !fit) return;
    let live = true;
    const t = setTimeout(async () => {
      const opts = { withKey, school, className, teacher };
      let k = 1, over = false;
      for (let i = 0; i < 6 && live; i++) {
        const h = await measurePage1(sheetHtml(sheet, { ...opts, look: { ...baseLook, scale: k } }));
        if (!h) break;
        if (h <= AVAIL_H && (h >= AVAIL_H * 0.965 || k >= MAX_FIT)) break;
        k = Math.min(MAX_FIT, Math.max(MIN_FIT, k * (AVAIL_H / h) * (h > AVAIL_H ? 0.995 : 0.99)));
        if (k === MIN_FIT && h > AVAIL_H && i > 0) { over = true; break; }
      }
      if (live) { setFitScale(Math.round(k * 1000) / 1000); setTooMuch(over); }
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [sheet, fit, withKey, school, className, teacher, baseLook]);
  const scale = fit ? fitScale : look.scale;
  const openStudio = useOpenInStudio();
  const html = useMemo(() => (sheet ? sheetHtml(sheet, { withKey, school, className, teacher, look: { ...look, scale } }) : ''), [sheet, withKey, school, className, teacher, look, scale]);
  const avail = useMemo(() => (grade === 1 ? picsAvailable(usable, lesson) : {}), [grade, usable.join(), lesson]); // eslint-disable-line react-hooks/exhaustive-deps
  const availMin = usable.length ? Math.min(...usable.map((id) => avail[id] ?? 0)) : 0;
  const many = grade === 1 ? pairs.length > 1 : fams.length > 1;
  const name = `phieu-chinh-ta-lop${grade}-so-${seed % 10000}`;

  return (
    <div className="planner">
      <section className="dash-section planner-card" aria-labelledby="ct-info">
        <h2 id="ct-info">Phiếu chính tả · Tiếng Việt {grade} (Kết nối tri thức)</h2>
        <p className="dash-muted">
          {grade === 1 ? `Bám tuần đã chọn ở ô “Đến bài”: phiếu chỉ dùng âm, vần, dấu thanh lớp đã học đến hết ${week >= 18 ? 'học kì 1' : `tuần ${week}`}. Cặp chưa học bị khóa.`
            : grade <= 3 ? 'Bám các tuần đã chọn: cặp cần phân biệt lấy từ nội dung luyện tập của tuần; từ ngữ lấy trong bài đọc của tuần và kho từ tự soạn; đoạn tập chép trích bài đọc.'
              : `Sách Tiếng Việt ${grade} không có tiết chính tả riêng: phiếu luyện các lỗi hay gặp trên từ ngữ của bài đọc các tuần đã chọn, kèm đoạn nghe – viết trích bài đọc.`}
        </p>
        <div className="planner-grid">
          <label className="adm-field"><span>Lớp (in trên phiếu)</span><input value={className} maxLength={20} placeholder="vd: 4A2" onChange={(e) => setClassName(e.target.value)} /></label>
          <label className="adm-field"><span>Giáo viên</span><input value={teacher} maxLength={80} placeholder="Họ và tên giáo viên" onChange={(e) => setTeacher(e.target.value)} /></label>
        </div>

        <h2>Nội dung phiếu</h2>
        {grade === 1 ? (
          <div className="ws-pairs" role="group" aria-label="Cặp âm, vần">
            {ALL_PAIRS.map((p) => {
              const ok = p.lesson <= lesson;
              const fresh = ok && week < 18 && p.week === week;
              return (
                <label key={p.id} className={`ws-pair${pairs.includes(p.id) && ok ? ' is-on' : ''}${ok ? '' : ' is-locked'}`} title={ok ? p.title : `Học xong ở tuần ${p.week}`}>
                  <input type="checkbox" checked={pairs.includes(p.id) && ok} disabled={!ok} onChange={() => togglePair(p.id)} />
                  {!ok && <Lock aria-hidden="true" />}
                  <b>{p.kind === 'van' ? 'vần ' : ''}{p.options.join(' / ')}</b>
                  {!ok && <small>tuần {p.week}</small>}
                  {fresh && <small className="ws-new">mới học</small>}
                </label>
              );
            })}
          </div>
        ) : famInfo.all.length ? (
          <div className="ws-pairs" role="group" aria-label="Cặp chính tả cần phân biệt">
            {famInfo.all.map((id) => (
              <label key={id} className={`ws-pair${fams.includes(id) ? ' is-on' : ''}`}>
                <input type="checkbox" checked={fams.includes(id)} onChange={() => toggleFam(id)} />
                <b>{family(id).label}</b>
                {famInfo.picked.includes(id) && grade <= 3 && <small className="ws-new">tuần đã chọn</small>}
              </label>
            ))}
          </div>
        ) : <p className="dash-muted">Các tuần đã chọn chưa có bài phân biệt chính tả (sách bắt đầu từ tuần 5). Phiếu sẽ có bài tập chép trích bài đọc; chọn “Đến bài” xa hơn để có thêm bài điền chữ.</p>}
        <div className="planner-grid">
          {grade === 1 && (
            <label className="adm-field"><span>Câu có tranh{many ? ' (mỗi cặp)' : ''} — có sẵn {availMin} tranh</span>
              <span className="ws-count">
                <input type="range" min={0} max={Math.max(4, Math.min(24, availMin))} value={Math.min(picCount, Math.max(4, Math.min(24, availMin)))} onChange={(e) => setPicCount(Number(e.target.value))} aria-label="Số câu có tranh" />
                <input type="number" min={0} max={24} value={picCount} onChange={(e) => setPicCount(Math.max(0, Math.min(24, Number(e.target.value) || 0)))} aria-label="Số câu có tranh (nhập số)" />
              </span>
            </label>
          )}
          <label className="adm-field"><span>Từ điền chữ{many ? ' (mỗi cặp)' : ''}</span><input type="number" min={0} max={20} value={wordCount} onChange={(e) => setWordCount(Math.max(0, Math.min(20, Number(e.target.value) || 0)))} /></label>
          {grade > 1 && <label className="adm-field"><span>Từ khoanh đúng – sai{many ? ' (mỗi cặp)' : ''}</span><input type="number" min={0} max={12} value={chooseCount} onChange={(e) => setChooseCount(Math.max(0, Math.min(12, Number(e.target.value) || 0)))} /></label>}
          <label className="adm-field ws-check"><input type="checkbox" checked={copy} onChange={(e) => setCopy(e.target.checked)} /> <span>{grade >= 4 ? 'Có bài nghe – viết' : 'Có bài tập chép'}</span></label>
          {copy && <>
            <label className="adm-field"><span>Giấy tập chép</span>
              <select value={look.paper} onChange={(e) => setL({ paper: e.target.value as CopyPaper })}>{(Object.keys(COPY_PAPERS) as CopyPaper[]).map((k) => <option key={k} value={k}>{COPY_PAPERS[k]}</option>)}</select>
            </label>
            <label className="adm-field"><span>Số dòng để em viết</span><input type="number" min={0} max={10} value={look.copyRows} onChange={(e) => setL({ copyRows: Math.max(0, Math.min(10, Number(e.target.value) || 0)) })} /></label>
          </>}
          <label className="adm-field ws-check"><input type="checkbox" checked={withKey} onChange={(e) => setWithKey(e.target.checked)} /> <span>Kèm trang đáp án</span></label>
        </div>
        {grade === 1 && many && (picCount > 6 || wordCount > 8) && <p className="dash-muted">Gợi ý: chọn nhiều cặp âm thì để 4 câu có tranh và 8 từ mỗi cặp để phiếu vừa một trang.</p>}
      </section>

      <section className="dash-section planner-card" aria-labelledby="ct-look">
        <h2 id="ct-look">Trình bày phiếu chính tả</h2>
        <div className="planner-grid">
          <label className="adm-field"><span>Biểu tượng góc trái</span>
            <select value={look.iconL} onChange={(e) => setL({ iconL: e.target.value })}>{SHEET_ICONS.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}</select>
          </label>
          <label className="adm-field"><span>Biểu tượng góc phải</span>
            <select value={look.iconR} onChange={(e) => setL({ iconR: e.target.value })}>{SHEET_ICONS.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}</select>
          </label>
          <label className="adm-field"><span>Cỡ biểu tượng: {look.iconSize} px</span>
            <input type="range" min={32} max={100} step={2} value={look.iconSize} onChange={(e) => setL({ iconSize: Number(e.target.value) })} />
          </label>
          <label className="adm-field ws-check"><input type="checkbox" checked={look.brand} onChange={(e) => setL({ brand: e.target.checked })} /> <span>Logo EduChainKids ở chân phiếu</span></label>
          <label className="adm-field"><span>Phông chữ của phiếu</span>
            <select value={look.font} onChange={(e) => setL({ font: e.target.value as BodyFont })}>{(Object.keys(BODY_FONTS) as BodyFont[]).map((k) => <option key={k} value={k}>{BODY_FONTS[k].label}</option>)}</select>
          </label>
          <label className="adm-field"><span>Phông chữ bài tập chép</span>
            <select value={look.hand} onChange={(e) => setL({ hand: e.target.value as HandFont })}>{(Object.keys(HAND_FONTS) as HandFont[]).map((k) => <option key={k} value={k}>{HAND_FONTS[k].label}</option>)}</select>
          </label>
          <label className="adm-field ws-check"><input type="checkbox" checked={fit} onChange={(e) => setFit(e.target.checked)} /> <span>Tự co giãn vừa đúng 1 trang A4{fit && sheet ? ` (đang ${Math.round(fitScale * 100)}%)` : ''}</span></label>
          {!fit && (
            <label className="adm-field"><span>Cỡ chữ và hình: {Math.round(look.scale * 100)}%</span>
              <input type="range" min={0.6} max={1.3} step={0.02} value={look.scale} onChange={(e) => setL({ scale: Number(e.target.value) })} />
            </label>
          )}
        </div>
        {fit && tooMuch && <p className="ws-warn" role="status">Phiếu nhiều nội dung quá, thu nhỏ hết mức vẫn chưa vừa 1 trang. Thầy cô bớt số từ hoặc bớt cặp chính tả nhé.</p>}
        <p className="dash-muted">Phông tập viết HP001 hiện đúng khi xem, in và lưu PDF; file Word cần máy có cài phông đó.</p>
      </section>

      {grade === 1 && !usable.length && <p className="dash-muted">Tuần đã chọn lớp chưa học cặp âm nào cần phân biệt (sớm nhất là c / k ở tuần 3). Chọn “Đến bài” từ tuần 3 trở đi.</p>}
      {sheet && sheet.notes.length > 0 && (
        <ul className="ws-notes" aria-label="Lưu ý về phiếu">{sheet.notes.map((t) => <li key={t}>{t}</li>)}</ul>
      )}
      {sheet && (
        <DocPreview inline title={`${sheet.title} · ${sheet.subtitle} · phiếu số ${seed % 10000}`} filename={name} html={html} screenCss={SCREEN} fontSize={13}
          extra={<>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setSeed(newSeed())}><RefreshCw aria-hidden="true" /> Phiếu khác</button>
            {openStudio && <button type="button" className="btn btn-outline btn-sm" title="Mở phiếu thành trang A4 có khung màu — kéo thả, sửa chữ, thêm tranh, In / PDF"
              onClick={() => openStudio(async () => (await import('@/lib/worksheet/convert')).spellingToDeck(sheet, { school, className, teacher, withKey }, { html, screenCss: SCREEN, filename: name }))}><Palette aria-hidden="true" /> Thiết kế trong Studio</button>}
          </>} />
      )}
    </div>
  );
}
