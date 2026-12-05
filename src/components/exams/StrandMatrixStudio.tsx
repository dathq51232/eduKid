'use client';

// Trình soạn "Ma trận theo mạch" (mẫu nhà trường): giáo viên sửa MỘT bảng gốc — bài kiểm tra, mạch, dòng, ô [mức × hình thức];
// ma trận câu hỏi, dòng tổng, tỉ lệ, soát lỗi tự tính. Tải Word / Excel đủ 3 bảng; lưu vào đề của lớp (exam_papers).
import { Fragment, useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, BookOpenCheck, CheckCircle2, FileDown, FileSpreadsheet, FolderOpen, Link2, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { schoolYearOf } from '@/lib/classroom/comments';
import { downloadHtmlAsDocx } from '@/lib/doc-download';
import { downloadXlsx } from '@/lib/xlsx';
import {
  SM_KIND_NAME, SM_SUBJECT_NAME, SM_TITLE_PREFIX, cellKey, cellOf, checkMatrix, fmtNum, isSmTitle, levelRatio, matrixTitle, paperGrid, paperTotal,
  presetMatrix, rowTotal, smId, strandTotal, type SmHead, type SmKind, type SmSubject, type StrandMatrix,
} from '@/lib/exams/strand-matrix';
import { curriculumTopics, linkCurriculum, scopeText, unlinkedRows, yccdText } from '@/lib/exams/strand-curriculum';
import type { SubjectCode } from '@/lib/types';
import { matrixFile, matrixSheets, matrixWordHtml, questionGrid } from '@/lib/exams/strand-export';
import '@/styles/mx.css';
import '@/styles/btn.css';
import '@/styles/dash.css';

const HEAD_KEY = 'mx-head';
const SUBJECTS: SmSubject[] = ['toan', 'tieng-viet', 'tieng-anh'];
const KINDS: SmKind[] = ['gk1', 'ck1', 'gk2', 'ck2', 'khac'];
type Saved = { id: string; title: string; subject: SmSubject; exam_code: string; updated_at: string };
type Msg = { kind: 'ok' | 'error' | 'info'; text: string } | null;

/** ô số: rỗng = 0; điểm cho phép số lẻ (dấu phẩy hoặc chấm) */
function Num({ v, step, onChange, label }: { v: number; step: number; onChange: (x: number) => void; label: string }) {
  return <input className="mx-num" type="number" min={0} step={step} inputMode="decimal" aria-label={label} value={v ? v : ''}
    onChange={(e) => { const x = Number(e.target.value.replace(',', '.')); onChange(Number.isFinite(x) && x > 0 ? x : 0); }} />;
}

export default function StrandMatrixStudio({ classId, grade, openSavedId }: { classId: string; grade: number; openSavedId?: string | null }) {
  const year = useMemo(() => schoolYearOf(), []);
  const [m, setM] = useState<StrandMatrix>(() => linkCurriculum(presetMatrix('tieng-viet', grade, 'ck1', year)));
  const [pick, setPick] = useState<string | null>(null); // dòng đang mở bảng chọn YCCĐ
  const [id, setId] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  /** sửa nháp: chép sâu rồi đổi (ma trận nhỏ, không đáng ngại hiệu năng) */
  const edit = useCallback((f: (d: StrandMatrix) => void) => setM((old) => { const d = structuredClone(old); f(d); return d; }), []);

  // đầu trang (UBND, trường, người lập…) nhớ cho lần sau
  useEffect(() => {
    try { const h = JSON.parse(localStorage.getItem(HEAD_KEY) ?? 'null') as Partial<SmHead> | null; if (h) setM((x) => ({ ...x, head: { ...x.head, ...h } })); } catch { /* bỏ qua */ }
  }, []);
  useEffect(() => { try { localStorage.setItem(HEAD_KEY, JSON.stringify(m.head)); } catch { /* bỏ qua */ } }, [m.head]);

  // bài trong sách (phạm vi kiến thức) nằm trong kho bài soạn sẵn — nạp sau, rồi điền phạm vi nếu còn trống
  const [booksReady, setBooksReady] = useState(false);
  useEffect(() => {
    let live = true;
    void import('@/lib/content').then(() => { if (live) { setBooksReady(true); setM((x) => (x.scope ? x : { ...x, scope: scopeText(x.subject as SubjectCode, x.grade, x.kind) })); } });
    return () => { live = false; };
  }, []);
  const topics = useMemo(() => curriculumTopics(m.subject as SubjectCode, m.grade, m.kind), [m.subject, m.grade, m.kind]);

  const loadList = useCallback(async () => {
    const { data, error } = await createClient().rpc('teacher_list_exams', { p_class: classId });
    if (!error) setSaved(((data ?? []) as Saved[]).filter((s) => isSmTitle(s.title)));
  }, [classId]);
  useEffect(() => { void loadList(); }, [loadList]);

  const issues = useMemo(() => [
    ...checkMatrix(m),
    ...unlinkedRows(m).map((n) => ({ level: 'warn' as const, text: `“${n}”: ${SM_KIND_NAME[m.kind] || 'kì này'} chương trình lớp ${m.grade} không có yêu cầu cần đạt của dòng này — chọn lại YCCĐ hoặc xoá dòng.` })),
  ], [m]);
  const qGrid = useMemo(() => questionGrid(m), [m]);
  const errors = issues.filter((i) => i.level === 'error').length;

  const applyPreset = (subject = m.subject, kind = m.kind) => {
    if (!window.confirm(`Dùng mẫu ${SM_SUBJECT_NAME[subject]} lớp ${grade}? Bảng hiện tại sẽ được thay.`)) return;
    setM(linkCurriculum(presetMatrix(subject, grade, kind, year, m.head))); setId(null);
  };

  /** đổi kì → YCCĐ, phạm vi theo chương trình của kì mới */
  const changeKind = (kind: SmKind) => setM((x) => linkCurriculum({ ...x, kind }));
  const relink = () => {
    if (window.confirm(`Điền lại yêu cầu cần đạt và phạm vi kiến thức theo chương trình lớp ${m.grade} (${SM_KIND_NAME[m.kind] || 'cả năm'})? Chữ đã sửa ở các dòng khớp chương trình sẽ được thay.`)) setM((x) => linkCurriculum(x));
  };

  const save = async () => {
    setBusy(true);
    const { data, error } = await createClient().rpc('teacher_save_exam', {
      p_class: classId, p_exam: id, p_title: `${SM_TITLE_PREFIX}${matrixTitle(m)}`.slice(0, 200), p_subject: m.subject, p_exam_code: `${m.kind}-${m.year}`, p_data: { sm: m },
    });
    setBusy(false);
    if (error) return setMsg({ kind: 'error', text: 'Chưa lưu được. Thử lại sau.' });
    setId(data as string); setMsg({ kind: 'ok', text: 'Đã lưu ma trận vào lớp.' }); void loadList();
  };
  const open = async (sid: string) => {
    setBusy(true);
    const { data, error } = await createClient().rpc('teacher_get_exam', { p_exam: sid });
    setBusy(false);
    const row = ((data ?? []) as { id: string; data: { sm?: StrandMatrix } }[])[0];
    if (error || !row?.data?.sm) return setMsg({ kind: 'error', text: 'Không mở được ma trận.' });
    setM(row.data.sm); setId(row.id); setMsg({ kind: 'info', text: 'Đã mở ma trận.' });
  };
  useEffect(() => { if (openSavedId) void open(openSavedId); }, [openSavedId]);

  const remove = async (s: Saved) => {
    if (!window.confirm(`Xoá "${s.title.replace(SM_TITLE_PREFIX, '')}"?`)) return;
    const { error } = await createClient().rpc('teacher_delete_exam', { p_exam: s.id });
    if (error) return setMsg({ kind: 'error', text: 'Chưa xoá được.' });
    if (id === s.id) setId(null);
    void loadList();
  };

  const word = () => void downloadHtmlAsDocx(matrixFile(m), matrixWordHtml(m), matrixTitle(m));
  const excel = () => downloadXlsx(`${matrixFile(m)}.xlsx`, matrixSheets(m));

  const L = m.levels, F = m.forms;
  const move = <T,>(a: T[], i: number, d: number) => { const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; };

  return (
    <div className="mx">
      <section className="dash-section mx-bar">
        <label>Môn <select value={m.subject} onChange={(e) => applyPreset(e.target.value as SmSubject)}>{SUBJECTS.map((s) => <option key={s} value={s}>{SM_SUBJECT_NAME[s]}</option>)}</select></label>
        <label>Kì <select value={m.kind} onChange={(e) => changeKind(e.target.value as SmKind)}>{KINDS.map((k) => <option key={k} value={k}>{SM_KIND_NAME[k] || 'Khác'}</option>)}</select></label>
        <label>Năm học <input className="mx-year" type="number" value={m.year} onChange={(e) => edit((d) => { d.year = Number(e.target.value) || year; })} />–{m.year + 1}</label>
        <span className="mx-grow" />
        <button type="button" className="btn btn-outline btn-sm" onClick={() => applyPreset()}><RotateCcw aria-hidden="true" /> Dùng mẫu</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={word}><FileDown aria-hidden="true" /> Tải Word</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={excel}><FileSpreadsheet aria-hidden="true" /> Tải Excel</button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => void save()} disabled={busy}><Save aria-hidden="true" /> {id ? 'Lưu thay đổi' : 'Lưu'}</button>
      </section>
      {msg && <p className={`mx-msg is-${msg.kind}`} role="status">{msg.text}</p>}

      <section className="dash-section mx-scope">
        <label><b><BookOpenCheck aria-hidden="true" /> Phạm vi kiến thức · chương trình lớp {m.grade}</b>
          <textarea rows={2} value={m.scope ?? ''} placeholder={booksReady ? 'Chủ đề / bài trong sách thuộc kì kiểm tra' : 'Đang nạp bài trong sách…'} onChange={(e) => edit((d) => { d.scope = e.target.value; })} />
        </label>
        <button type="button" className="btn btn-outline btn-sm" onClick={relink}><Link2 aria-hidden="true" /> Nối lại theo chương trình</button>
      </section>

      {saved.length > 0 && (
        <section className="dash-section">
          <h2><FolderOpen aria-hidden="true" /> Ma trận đã lưu</h2>
          <ul className="mx-saved">{saved.map((s) => (
            <li key={s.id} className={s.id === id ? 'is-on' : ''}>
              <button type="button" onClick={() => void open(s.id)} disabled={busy}>{s.title.replace(SM_TITLE_PREFIX, '')}</button>
              <button type="button" className="mx-icon" aria-label="Xoá" onClick={() => void remove(s)}><Trash2 aria-hidden="true" /></button>
            </li>))}</ul>
        </section>
      )}

      <details className="dash-section mx-cfg">
        <summary>Đầu trang, mức, hình thức</summary>
        <div className="mx-head">
          {([['unit', 'Cơ quan (UBND / Phòng GD)'], ['school', 'Trường'], ['place', 'Nơi ký (Cầu Kiệu…)'], ['date', 'Ngày ký (để trống = …)'], ['author', 'Người lập'], ['principal', 'BGH duyệt']] as [keyof SmHead, string][]).map(([k, lb]) => (
            <label key={k}>{lb}<input value={m.head[k]} onChange={(e) => edit((d) => { d.head[k] = e.target.value; })} /></label>
          ))}
        </div>
        {([['levels', 'Mức', 'Mức'], ['forms', 'Hình thức', 'TL']] as const).map(([key, lb, def]) => (
          <div key={key} className="mx-cols"><b>{lb}</b>
            {m[key].map((c, i) => (
              <span key={c.id} className="mx-chip">
                <input value={c.name} aria-label={`Tên ${lb.toLowerCase()} ${i + 1}`} onChange={(e) => edit((d) => { d[key][i].name = e.target.value; })} />
                {m[key].length > 1 && <button type="button" className="mx-icon" aria-label="Bỏ" onClick={() => edit((d) => { d[key].splice(i, 1); for (const p of d.papers) if (key === 'levels' && p.target) p.target.splice(i, 1); })}><X aria-hidden="true" /></button>}
              </span>
            ))}
            {m[key].length < 6 && <button type="button" className="btn btn-outline btn-sm" onClick={() => edit((d) => { d[key].push({ id: smId(key === 'levels' ? 'l' : 'f'), name: key === 'levels' ? `${def} ${d.levels.length + 1}` : def }); for (const p of d.papers) if (key === 'levels' && p.target) p.target.push(0); })}><Plus aria-hidden="true" /> Thêm</button>}
          </div>
        ))}
      </details>

      {m.papers.map((p, pi) => {
        const grid = paperGrid(m, p), tot = paperTotal(m, p), ratio = levelRatio(m, p);
        return (
          <section key={p.id} className="dash-section mx-paper">
            <div className="mx-phead">
              <input className="mx-pname" value={p.name} aria-label="Tên bài kiểm tra" onChange={(e) => edit((d) => { d.papers[pi].name = e.target.value; })} />
              <label>Thang điểm <input className="mx-year" type="number" min={1} value={p.score} onChange={(e) => edit((d) => { d.papers[pi].score = Number(e.target.value) || 10; })} /></label>
              <span className={`mx-total ${Math.abs(tot.p - p.score) < 0.001 ? 'is-ok' : 'is-bad'}`}>{tot.n} câu · {fmtNum(tot.p)}/{fmtNum(p.score)} điểm</span>
              <span className="mx-grow" />
              {m.papers.length > 1 && <button type="button" className="mx-icon" aria-label="Xoá bài" onClick={() => window.confirm(`Xoá bài “${p.name}”?`) && edit((d) => { d.papers.splice(pi, 1); })}><Trash2 aria-hidden="true" /></button>}
            </div>
            {/* Bảng co theo khung (không thanh cuộn ngang): cột ô chia đều phần còn lại; máy hẹp → mỗi dòng thành thẻ, ô xếp lưới */}
            <div className="mx-fit">
              <table className="mx-table">
                <colgroup><col className="mx-c-wide" />{L.flatMap((l) => F.map((f) => <col key={l.id + f.id} />))}<col className="mx-c-sum" /></colgroup>
                <thead>
                  <tr><th rowSpan={2} className="mx-wide">Mạch · Nội dung · Yêu cầu cần đạt</th>{L.map((l) => <th key={l.id} colSpan={F.length}>{l.name}</th>)}<th rowSpan={2}>Tổng</th></tr>
                  <tr>{L.flatMap((l) => F.map((f) => <th key={l.id + f.id} className="mx-form">{f.name}</th>))}</tr>
                </thead>
                {p.strands.map((s, si) => {
                  const st = strandTotal(m, s);
                  return (
                    <tbody key={s.id}>
                      <tr className="mx-strand">
                        <td colSpan={L.length * F.length + 2}>
                          <div className="mx-line">
                            <input value={s.name} placeholder="Tên mạch kiến thức, kĩ năng" aria-label="Tên mạch" onChange={(e) => edit((d) => { d.papers[pi].strands[si].name = e.target.value; })} />
                            <label className="mx-chk"><input type="checkbox" checked={!!s.oral} onChange={(e) => edit((d) => { d.papers[pi].strands[si].oral = e.target.checked || undefined; })} /> Kiểm tra miệng</label>
                            <span className="mx-muted">{st.n} câu · {fmtNum(st.p)} điểm</span>
                            <span className="mx-grow" />
                            <button type="button" className="mx-icon" aria-label="Chuyển mạch lên" onClick={() => edit((d) => move(d.papers[pi].strands, si, -1))}><ArrowUp aria-hidden="true" /></button>
                            <button type="button" className="mx-icon" aria-label="Chuyển mạch xuống" onClick={() => edit((d) => move(d.papers[pi].strands, si, 1))}><ArrowDown aria-hidden="true" /></button>
                            <button type="button" className="mx-icon" aria-label="Xoá mạch" onClick={() => window.confirm(`Xoá mạch “${s.name}”?`) && edit((d) => { d.papers[pi].strands.splice(si, 1); })}><Trash2 aria-hidden="true" /></button>
                          </div>
                        </td>
                      </tr>
                      {s.rows.map((r, ri) => {
                        const rt = rowTotal(m, r);
                        const at = (d: StrandMatrix) => d.papers[pi].strands[si].rows[ri];
                        return (
                          <Fragment key={r.id}>
                          <tr className="mx-row">
                            <td className="mx-wide">
                              <div className="mx-line is-tight">
                                <input value={r.content} placeholder="Nội dung" aria-label="Nội dung" onChange={(e) => edit((d) => { at(d).content = e.target.value; })} />
                                <button type="button" className="mx-icon" aria-label="Chuyển dòng lên" onClick={() => edit((d) => move(d.papers[pi].strands[si].rows, ri, -1))}><ArrowUp aria-hidden="true" /></button>
                                <button type="button" className="mx-icon" aria-label="Chuyển dòng xuống" onClick={() => edit((d) => move(d.papers[pi].strands[si].rows, ri, 1))}><ArrowDown aria-hidden="true" /></button>
                                <button type="button" className="mx-icon" aria-label="Xoá dòng" onClick={() => edit((d) => { d.papers[pi].strands[si].rows.splice(ri, 1); })}><Trash2 aria-hidden="true" /></button>
                              </div>
                              <textarea value={r.yccd} rows={2} placeholder="Yêu cầu cần đạt" aria-label="Yêu cầu cần đạt" onChange={(e) => edit((d) => { at(d).yccd = e.target.value; })} />
                              <div className="mx-line">
                                {topics.length > 0 && (
                                  <button type="button" className={`mx-link${r.codes?.length ? ' is-on' : ''}`} aria-expanded={pick === r.id} onClick={() => setPick(pick === r.id ? null : r.id)}>
                                    <BookOpenCheck aria-hidden="true" /> {r.codes?.length ? `${r.codes.length} YCCĐ chương trình` : 'Chọn YCCĐ chương trình'}
                                  </button>
                                )}
                                <label className="mx-chk"><input type="checkbox" checked={!!r.group} onChange={(e) => edit((d) => { at(d).group = e.target.checked || undefined; })} /> Một câu có ý a, b, c</label>
                              </div>
                            </td>
                            {L.flatMap((l) => F.map((f) => {
                              const c = cellOf(r, l.id, f.id), k = cellKey(l.id, f.id);
                              const set = (field: 'n' | 'p', v: number) => edit((d) => { const row = at(d); row.cells[k] = { ...cellOf(row, l.id, f.id), [field]: field === 'n' ? Math.round(v) : v }; });
                              return (
                                <td key={k} className={`mx-cell${c.n || c.p ? ' is-on' : ''}`} data-h={`${l.name} · ${f.name}`}>
                                  <span className="mx-in"><Num v={c.n} step={1} label={`${l.name} ${f.name} số câu`} onChange={(v) => set('n', v)} /><small>câu</small></span>
                                  <span className="mx-in"><Num v={c.p} step={0.25} label={`${l.name} ${f.name} số điểm`} onChange={(v) => set('p', v)} /><small>đ</small></span>
                                </td>
                              );
                            }))}
                            <td className="mx-sum" data-h="Tổng">{rt.n}<small> câu</small><br />{fmtNum(rt.p)}<small> đ</small></td>
                          </tr>
                          {pick === r.id && (
                            <tr className="mx-pickrow"><td colSpan={L.length * F.length + 2}><div className="mx-pick">
                                  {topics.map((t) => (
                                    <fieldset key={t.code}><legend>{t.title}</legend>
                                      {t.outcomes.map((o) => (
                                        <label key={o.code}><input type="checkbox" checked={!!r.codes?.includes(o.code)} onChange={(e) => edit((d) => {
                                          const row = at(d), set = new Set(row.codes ?? []);
                                          if (e.target.checked) set.add(o.code); else set.delete(o.code);
                                          const os = topics.flatMap((x) => x.outcomes).filter((x) => set.has(x.code));
                                          row.codes = os.length ? os.map((x) => x.code) : undefined;
                                          row.yccd = yccdText(os);
                                        })} /> {o.text}</label>
                                      ))}
                                    </fieldset>
                                  ))}
                                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setPick(null)}>Xong</button>
                            </div></td></tr>
                          )}
                          </Fragment>
                        );
                      })}
                      <tr className="mx-addrow"><td colSpan={L.length * F.length + 2}>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => edit((d) => { d.papers[pi].strands[si].rows.push({ id: smId('r'), content: '', yccd: '', cells: {} }); })}><Plus aria-hidden="true" /> Thêm dòng</button>
                      </td></tr>
                    </tbody>
                  );
                })}
                <tfoot>
                  <tr className="mx-row"><th className="mx-wide">Tổng số câu · số điểm</th>{L.flatMap((l) => F.map((f) => { const g = grid[cellKey(l.id, f.id)]; return <td key={l.id + f.id} className="mx-sum" data-h={`${l.name} · ${f.name}`}>{g?.n || ''}{g?.n ? <><br />{fmtNum(g.p)}</> : ''}</td>; }))}<td className="mx-sum" data-h="Tổng">{tot.n}<br />{fmtNum(tot.p)}</td></tr>
                  <tr className="mx-row">
                    <th className="mx-wide">
                      Tỉ lệ{p.strands.some((s) => s.oral) && p.strands.some((s) => !s.oral) ? ' (không tính phần miệng)' : ''}
                      <label className="mx-chk"><input type="checkbox" checked={!!p.target} onChange={(e) => edit((d) => { d.papers[pi].target = e.target.checked ? d.levels.map((_, i) => ratio[i] ?? 0) : undefined; })} /> Soát tỉ lệ</label>
                    </th>
                    {L.map((l, li) => (
                      <td key={l.id} colSpan={F.length} className="mx-sum mx-ratio" data-h={l.name} style={{ '--mx-span': F.length } as CSSProperties}>
                        {fmtNum(ratio[li])}%
                        {p.target && <span className="mx-target">mục tiêu <Num v={p.target[li] ?? 0} step={5} label={`Mục tiêu ${l.name}`} onChange={(v) => edit((d) => { d.papers[pi].target![li] = v; })} />%</span>}
                      </td>
                    ))}
                    <td className="mx-sum mx-hide-sm" />
                  </tr>
                </tfoot>
              </table>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => edit((d) => { d.papers[pi].strands.push({ id: smId('s'), name: '', rows: [{ id: smId('r'), content: '', yccd: '', cells: {} }] }); })}><Plus aria-hidden="true" /> Thêm mạch</button>
          </section>
        );
      })}
      <button type="button" className="btn btn-outline btn-sm" onClick={() => edit((d) => { d.papers.push({ id: smId('p'), name: `Bài ${d.papers.length + 1}`, score: 10, strands: [] }); })}><Plus aria-hidden="true" /> Thêm bài kiểm tra</button>

      <section className="dash-section">
        <h2>{errors ? <AlertTriangle aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />} Soát ma trận</h2>
        {issues.length ? <ul className="mx-issues">{issues.map((i, k) => <li key={k} className={`is-${i.level}`}>{i.text}</li>)}</ul> : <p className="mx-muted">Không có lỗi: tổng điểm, số câu, điểm mỗi câu, tỉ lệ đều khớp.</p>}
      </section>

      <section className="dash-section">
        <h2>Ma trận câu hỏi (tự đánh số)</h2>
        <div className="table-scroll">
          <table className="mx-table mx-q">
            <tbody>{qGrid.map((r, ri) => <tr key={ri}>{r.map((c, ci) => { const T = ri === 0 || c.b ? 'th' : 'td'; return <T key={ci} rowSpan={c.rs} colSpan={c.cs} className={c.left ? 'mx-left' : ''}>{c.t}</T>; })}</tr>)}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
