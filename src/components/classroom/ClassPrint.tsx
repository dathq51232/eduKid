'use client';

// "In theo lớp" trong Văn bản & in ấn: dùng danh sách học sinh có sẵn để in nhanh — danh sách lớp, nhãn vở, thẻ tên để bàn,
// trộn thư (một mẫu → mỗi em một phiếu), thư khen (trình Thư khen đầy đủ, tải khi mở) — kèm lối tắt tới các mục in khác của lớp. Mọi xử lý trên máy, không gửi đi đâu.
import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowRight, Award, FileSpreadsheet, FileText, IdCard, ListChecks, Mails, PenLine, Printer, Tags, Users } from 'lucide-react';
import { RbBtn, RbGroup } from '@/components/classroom/PageEditor';
import { useFitZoom } from '@/components/classroom/useFitZoom';
import { TOOLS, toolHref, type ToolKey } from '@/lib/classroom/teacher-nav';
import {
  LABEL_STYLES, LABEL_THEMES, LABEL_THEME_GROUPS, MERGE_FIELDS, MERGE_PRESETS, ROSTER_FIELDS, ROSTER_KINDS, labelsHtml, mergeHtml, rosterHtml, schoolYear, splitCols, tentHtml,
  type Ctx, type LabelStyle, type LabelThemeId, type Printable, type Pupil, type RosterKind,
} from '@/lib/vanban/class-print';
import { LABEL_IMAGE_GROUPS, labelImageName } from '@/lib/vanban/label-images';
import { shrinkImage } from '@/lib/praise/design';
import { rosterXlsx } from '@/lib/vanban/class-xlsx';
import { downloadXlsx } from '@/lib/xlsx';
import { asciiFilename } from '@/lib/filename';
import { createClient } from '@/lib/supabase/client';
import { PRINT_FONTS, fontByKey, fontFaceCss, fontStack, isFontKey, type FontKey } from '@/lib/praise/fonts';
import TemplateManager from '@/components/classroom/TemplateManager';
import { clampScale, cleanPos, isMyId, newMyId, readLibrary, writeLibrary, type TemplateLibrary } from '@/lib/print/my-templates';
import '@/styles/cpr.css';

const ALL_FONT_CSS = fontFaceCss(PRINT_FONTS.map((f) => f.key));

// Thư khen nặng (canvas, phông, mẫu) — chỉ tải khi thầy cô bấm mục "Thư khen"
const PraiseLetters = dynamic(() => import('@/components/classroom/PraiseLetters'), { ssr: false, loading: () => <p className="dash-muted">Đang mở Thư khen…</p> });
type AwardRow = { student_id: string; title: string; awarded_on: string };

/** Mẫu tem riêng của thầy cô: mẫu tem gốc + hình, phông, logo đang dùng */
type MyLabel = { theme: LabelThemeId; image: string; name: FontKey; text: FontKey; showBrand: boolean; brandPos: { x: number; y: number } | null; brandK: number };
const LABEL_LIB = 'edukid:nhan-vo-mau';
function cleanMyLabel(v: unknown): MyLabel | null {
  const o = v as Partial<MyLabel> | null;
  const theme = LABEL_THEMES.find((t) => t.id === o?.theme)?.id;
  if (!o || !theme) return null;
  return {
    theme, image: typeof o.image === 'string' ? o.image : '', name: isFontKey(o.name) ? o.name : 'baloo', text: isFontKey(o.text) ? o.text : 'baloo',
    showBrand: o.showBrand !== false, brandPos: cleanPos(o.brandPos), brandK: clampScale(o.brandK),
  };
}

type Mode = 'ds' | 'nhan' | 'khen' | 'the' | 'tron';
const MODES: { id: Mode; label: string; hint: string; Icon: typeof ListChecks }[] = [
  { id: 'ds', label: 'Danh sách lớp', hint: 'Điểm danh, ký nhận, nộp tiền', Icon: ListChecks },
  { id: 'tron', label: 'Trộn thư', hint: 'Mỗi em một giấy mời / phiếu', Icon: Mails },
  { id: 'nhan', label: 'Nhãn vở', hint: 'In giấy decal A4, 10 nhãn/tờ', Icon: Tags },
  { id: 'khen', label: 'Thư khen', hint: 'Khung viền, con dấu · PDF, PNG, in', Icon: Award },
  { id: 'the', label: 'Thẻ tên để bàn', hint: 'Gấp đôi, dựng trên bàn', Icon: IdCard },
];
/** Các mục khác trong lớp có nút in — lối tắt để thầy cô khỏi phải nhớ nằm ở đâu */
/** "Toán, Tiếng Việt" → ['Toán', 'Tiếng Việt'] (tối đa 12) */
const list = (s: string) => s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 12);
const ELSEWHERE: ToolKey[] = ['phieu-bai-tap', 'phieu-chinh-ta', 'de-kiem-tra', 'ke-hoach', 'luyen-chu', 'nhan-xet', 'phieu-tien-bo', 'hop-ph'];

export default function ClassPrint({ classId, grade, schoolHint = '', students, ctx, onPrint, onWord, onEdit }: {
  classId: string;
  /** tên trường trong hồ sơ giáo viên — tự điền ô Trường của nhãn vở khi chưa đặt Tên đơn vị */
  schoolHint?: string;
  /** khối lớp (gợi ý mẫu thư khen hợp khối) */
  grade?: number;
  students: Pupil[];
  ctx: Ctx;
  onPrint: (p: Printable) => void;
  /** Xuất Word (chỉ danh sách lớp và trộn thư — nhãn, thẻ cần bố cục chính xác nên chỉ In / PDF) */
  onWord: (p: Printable, file: string, title: string) => void;
  /** Mở bản in trong trình soạn (thẻ Mở file & in) để sửa trực tiếp như Word */
  onEdit: (p: Printable, file: string, title: string) => void;
}) {
  const [mode, setMode] = useState<Mode>('ds');
  // khen thưởng đã nhập — chỉ để gợi ý lý do trong thư khen; lỗi / chưa có migration thì bỏ qua
  const [awards, setAwards] = useState<AwardRow[] | null>(null);
  useEffect(() => {
    if (mode !== 'khen' || awards) return;
    let live = true;
    void createClient().rpc('teacher_list_awards', { p_class: classId }).then(({ data, error }) => {
      if (!live) return;
      setAwards(error ? [] : ((data ?? []) as AwardRow[]).map((a) => ({ student_id: a.student_id, title: a.title, awarded_on: a.awarded_on ?? '' })));
    });
    return () => { live = false; };
  }, [mode, awards, classId]);
  const fitRef = useFitZoom<HTMLElement>();
  const [skip, setSkip] = useState<Set<string>>(new Set());
  const chosen = useMemo(() => students.filter((s) => !skip.has(s.id)), [students, skip]);
  const now = new Date(ctx.date || Date.now());

  // danh sách lớp
  const [rKind, setRKind] = useState<RosterKind>('diem-danh');
  const [rTitle, setRTitle] = useState(ROSTER_KINDS[0].title);
  const [rCols, setRCols] = useState(ROSTER_KINDS[0].cols);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [weekends, setWeekends] = useState(false);
  // nhãn vở / thẻ tên
  const [subjects, setSubjects] = useState('Toán, Tiếng Việt, Tiếng Anh');
  const [copies, setCopies] = useState(4);
  const [labelTheme, setLabelTheme] = useState<LabelThemeId>('milo-mon');
  const [yearText, setYearText] = useState(() => schoolYear(ctx.date || new Date().toISOString().slice(0, 10)));
  const [showBrand, setShowBrand] = useState(true);
  // logo trên tem: vị trí riêng (mm từ góc tem, null = góc phải dòng tên vở) và cỡ
  const [brandPos, setBrandPos] = useState<{ x: number; y: number } | null>(null);
  const [brandK, setBrandK] = useState(1);
  // Mẫu của tôi + mẫu tem có sẵn đã ẩn (lưu trên máy giáo viên)
  const [lib, setLib] = useState<TemplateLibrary<MyLabel>>({ mine: [], hidden: [] });
  useEffect(() => { setLib(readLibrary(LABEL_LIB, cleanMyLabel)); }, []);
  const [myLabelId, setMyLabelId] = useState<string | null>(null);
  const [libMsg, setLibMsg] = useState('');
  // phông chữ trên tem: tên học sinh / chữ còn lại
  const [lfName, setLfName] = useState<FontKey>('baloo');
  const [lfText, setLfText] = useState<FontKey>('baloo');
  // hình góc tem: '' = theo mẫu tem
  const [labelImg, setLabelImg] = useState('');
  const [imgOpen, setImgOpen] = useState(false);
  const [imgGroup, setImgGroup] = useState(LABEL_IMAGE_GROUPS[0].id);
  const [imgNote, setImgNote] = useState('');
  // Trường trên tem: tự điền (Tên đơn vị → trường trong hồ sơ) cho tới khi thầy cô gõ tên khác
  const [schoolEdit, setSchoolEdit] = useState<string | null>(null);
  const autoSchool = ctx.unit.trim() || schoolHint.trim();
  const labelSchool = schoolEdit ?? autoSchool;
  const [style, setStyle] = useState<LabelStyle>('xanh');
  // trộn thư
  const [preset, setPreset] = useState(MERGE_PRESETS[0].id);
  const [mTitle, setMTitle] = useState(MERGE_PRESETS[0].title);
  const [mBody, setMBody] = useState(MERGE_PRESETS[0].body);
  const [perPage, setPerPage] = useState<1 | 2>(2);

  const pickRoster = (k: RosterKind) => {
    const r = ROSTER_KINDS.find((x) => x.id === k) ?? ROSTER_KINDS[0];
    setRKind(k); setRTitle(r.title); setRCols(r.cols);
  };
  const pickPreset = (id: string) => {
    const p = MERGE_PRESETS.find((x) => x.id === id) ?? MERGE_PRESETS[0];
    if (mBody.trim() && mBody !== MERGE_PRESETS.find((x) => x.id === preset)?.body && !window.confirm('Thay nội dung đang soạn bằng mẫu mới?')) return;
    setPreset(id); setMTitle(p.title); setMBody(p.body);
  };

  const out: Printable = useMemo(() => {
    if (mode === 'ds') return rosterHtml({ kind: rKind, title: rTitle, cols: splitCols(rCols), month, year, weekends, students: chosen, ctx });
    if (mode === 'nhan') return labelsHtml({ students: chosen, subjects: list(subjects), copies, theme: labelTheme, schoolYearText: yearText, showBrand, imageSrc: labelImg || null, school: labelSchool, fonts: { name: lfName, text: lfText }, brandPos, brandK, ctx });
    if (mode === 'the') return tentHtml({ students: chosen, ctx, style });
    return mergeHtml({ title: mTitle, body: mBody, students: chosen, ctx, perPage });
  }, [mode, rKind, rTitle, rCols, month, year, weekends, chosen, ctx, subjects, copies, labelTheme, yearText, showBrand, labelImg, labelSchool, lfName, lfText, brandPos, brandK, style, mTitle, mBody, perPage]);
  // preview chỉ vẽ vài em đầu cho nhẹ (danh sách lớp thì vẽ đủ)
  const preview = useMemo(() => {
    if (mode === 'ds') return out;
    const few = chosen.slice(0, mode === 'nhan' ? 3 : 2);
    if (mode === 'nhan') return labelsHtml({ students: few, subjects: list(subjects), copies, theme: labelTheme, schoolYearText: yearText, showBrand, imageSrc: labelImg || null, school: labelSchool, fonts: { name: lfName, text: lfText }, brandPos, brandK, ctx });
    if (mode === 'the') return tentHtml({ students: few.slice(0, 1), ctx, style });
    return mergeHtml({ title: mTitle, body: mBody, students: few, ctx, perPage });
  }, [mode, out, chosen, subjects, copies, labelTheme, yearText, showBrand, labelImg, labelSchool, lfName, lfText, brandPos, brandK, style, ctx, mTitle, mBody, perPage]);

  // ------------------------------------------------ mẫu tem: chọn / lưu / đổi tên / xoá / ẩn
  const myLabel = lib.mine.find((m) => m.id === myLabelId) ?? null;
  const visibleThemes = LABEL_THEMES.filter((t) => !lib.hidden.includes(t.id));
  const labelOrder = [...lib.mine.map((m) => m.id), ...visibleThemes.map((t) => t.id as string)];
  const labelSel = myLabel ? myLabel.id : labelTheme;
  // mẫu đang dùng bị ẩn → sang mẫu đầu danh sách
  useEffect(() => {
    if (!myLabelId && lib.hidden.includes(labelTheme)) { const t = LABEL_THEMES.find((x) => !lib.hidden.includes(x.id)); if (t) setLabelTheme(t.id); }
  }, [lib.hidden, labelTheme, myLabelId]);
  const pickLabel = (id: string) => {
    const m = lib.mine.find((x) => x.id === id);
    if (!m) { setMyLabelId(null); setLabelTheme(id as LabelThemeId); return; }
    setMyLabelId(m.id); setLabelTheme(m.data.theme); setLabelImg(m.data.image); setLfName(m.data.name); setLfText(m.data.text);
    setShowBrand(m.data.showBrand); setBrandPos(m.data.brandPos); setBrandK(m.data.brandK);
  };
  const saveLabelLib = (next: TemplateLibrary<MyLabel>, ok: string) => {
    const err = writeLibrary(LABEL_LIB, next);
    setLibMsg(err ?? ok);
    if (!err) setLib(next);
    return !err;
  };
  const labelSnap = (): MyLabel => ({ theme: labelTheme, image: labelImg, name: lfName, text: lfText, showBrand, brandPos, brandK });
  const curThemeLabel = (LABEL_THEMES.find((t) => t.id === labelTheme) ?? LABEL_THEMES[0]).label;
  const labelName = myLabel ? myLabel.name : curThemeLabel;
  const removeLabelTpl = () => {
    const rest = labelOrder.filter((id) => id !== labelSel);
    if (!rest.length) return;
    if (myLabel) {
      if (saveLabelLib({ ...lib, mine: lib.mine.filter((m) => m.id !== myLabel.id) }, `Đã xoá “${myLabel.name}”.`)) setMyLabelId(null);
    } else if (saveLabelLib({ ...lib, hidden: [...lib.hidden, labelTheme] }, `Đã ẩn mẫu “${curThemeLabel}”.`)) {
      pickLabel(rest.find((id) => !isMyId(id)) ?? rest[0]);
    }
  };
  // ------------------------------------------------ kéo logo trên bản xem trước (dời khung trên màn hình, thả tay mới vẽ lại)
  const logoDrag = useRef<{ el: HTMLElement; cx: number; cy: number; per: number; x0: number; y0: number; x: number; y: number; mx: number; my: number } | null>(null);
  const onPrevDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'nhan') return;
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-brand]');
    const label = el?.closest<HTMLElement>('[data-label]');
    if (!el || !label) return;
    const lr = label.getBoundingClientRect(), br = el.getBoundingClientRect();
    if (!lr.width) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const per = 90 / lr.width; // mm trên mỗi px màn hình (tem rộng 90 mm, đã tính thu phóng)
    const x0 = (br.left - lr.left) * per, y0 = (br.top - lr.top) * per;
    // giữ trọn logo trong tem 90 × 52 mm
    logoDrag.current = { el, cx: e.clientX, cy: e.clientY, per, x0, y0, x: x0, y: y0, mx: 90 - br.width * per, my: 52 - br.height * per };
  };
  const onPrevMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = logoDrag.current;
    if (!d) return;
    const dx = (e.clientX - d.cx) * d.per, dy = (e.clientY - d.cy) * d.per;
    d.x = Math.min(d.mx, Math.max(0, d.x0 + dx)); d.y = Math.min(d.my, Math.max(0, d.y0 + dy));
    d.el.style.transform = `translate(${d.x - d.x0}mm, ${d.y - d.y0}mm)`;
  };
  const onPrevUp = () => {
    const d = logoDrag.current;
    logoDrag.current = null;
    if (!d || (d.x === d.x0 && d.y === d.y0)) return;
    setBrandPos({ x: Math.round(d.x * 10) / 10, y: Math.round(d.y * 10) / 10 });
  };

  /** Danh sách lớp → Excel có sẵn công thức (đếm vắng P/K, tổng tiền) để thầy cô điền và tính ngay */
  const excel = () => downloadXlsx(asciiFilename(`danh-sach-${rKind}-lop-${ctx.className}.xlsx`),
    [rosterXlsx({ kind: rKind, title: rTitle, cols: splitCols(rCols), month, year, weekends, students: chosen, ctx })]);
  /** Bản dạng Word (danh sách, trộn thư) — dùng cho Tải Word và Sửa trên trang */
  const wordOut = (): [Printable, string, string] | null => {
    if (mode === 'ds') return [out, `danh-sach-${rKind}-lop-${ctx.className}`, rTitle];
    if (mode === 'tron') return [mergeHtml({ title: mTitle, body: mBody, students: chosen, ctx, perPage: 1, forWord: true }), `${preset}-lop-${ctx.className}`, mTitle];
    return null;
  };
  const word = () => { const w = wordOut(); if (w) onWord(...w); };
  const edit = () => { const w = wordOut(); if (w) onEdit(...w); };
  const count = mode === 'nhan' ? chosen.length * (list(subjects).length || Math.max(1, copies)) : chosen.length;
  const sheets = mode === 'nhan' ? Math.ceil(count / 10) : mode === 'tron' ? Math.ceil(count / perPage) : mode === 'the' ? count : 0;
  const others = TOOLS.filter((t) => ELSEWHERE.includes(t.key));

  if (!students.length) {
    return (
      <div className="dash-card cpr-empty">
        <Users aria-hidden="true" />
        <p>Lớp chưa có học sinh. Thêm học sinh ở <Link href={`/giao-vien/lop/${classId}`}>Học sinh & mã lớp</Link> rồi quay lại để in danh sách, nhãn vở, giấy mời.</p>
      </div>
    );
  }

  return (
    <div className="cpr">
      <div className="cpr-modes" role="radiogroup" aria-label="Chọn loại cần in">
        {MODES.map(({ id, label, hint, Icon }) => (
          <button key={id} type="button" role="radio" aria-checked={mode === id} className={`cpr-mode${mode === id ? ' is-on' : ''}`} onClick={() => setMode(id)}>
            <Icon aria-hidden="true" /><b>{label}</b><small>{hint}</small>
          </button>
        ))}
      </div>

      {mode === 'khen' ? (
        <PraiseLetters classId={classId} className={ctx.className} grade={grade ?? 3} students={students} awards={awards ?? []}
          teacherName={ctx.teacher} schoolName={ctx.unit} />
      ) : (<>
      <div className="vbe-ribbon vbe-ribbon-lite">
        <div className="vbe-rbody">
          <RbGroup label="Tệp">
            <RbBtn primary icon={<Printer aria-hidden="true" />} label="In / PDF" onClick={() => onPrint(out)} disabled={!chosen.length} />
            {(mode === 'ds' || mode === 'tron') && <RbBtn icon={<FileText aria-hidden="true" />} label="Tải Word" onClick={word} disabled={!chosen.length} />}
            {mode === 'ds' && <RbBtn icon={<FileSpreadsheet aria-hidden="true" />} label="Tải Excel" onClick={excel} disabled={!chosen.length} />}
          </RbGroup>
          {(mode === 'ds' || mode === 'tron') && (
            <RbGroup label="Soạn tiếp">
              <RbBtn icon={<PenLine aria-hidden="true" />} label="Sửa trên trang & cấu hình in" onClick={edit} disabled={!chosen.length} />
            </RbGroup>
          )}
        </div>
        <p className="cpr-count">{chosen.length}/{students.length} em{sheets ? ` · khoảng ${sheets} tờ A4` : ''}</p>
      </div>

      <div className="vb-grid">
        <section className="dash-card cpr-form">
          {mode === 'ds' && (
            <>
              <div className="vb-kinds" role="radiogroup" aria-label="Mẫu danh sách">
                {ROSTER_KINDS.map((k) => <button key={k.id} type="button" role="radio" aria-checked={rKind === k.id} className={rKind === k.id ? 'is-on' : ''} title={k.hint} onClick={() => pickRoster(k.id)}>{k.label}</button>)}
              </div>
              <div className="vb-fields">
                <label className="vb-wide">Tiêu đề<input value={rTitle} maxLength={120} onChange={(e) => setRTitle(e.target.value)} /></label>
                {rKind === 'diem-danh' ? (
                  <>
                    <label>Tháng<select value={month} onChange={(e) => setMonth(Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>Tháng {i + 1}</option>)}</select></label>
                    <label>Năm<input type="number" value={year} min={2020} max={2100} onChange={(e) => setYear(Number(e.target.value) || year)} /></label>
                    <label className="cpr-check vb-wide"><input type="checkbox" checked={weekends} onChange={(e) => setWeekends(e.target.checked)} /> Có cả thứ Bảy, Chủ nhật</label>
                  </>
                ) : (
                  <>
                    <label className="vb-wide">Các cột sau “Họ và tên” <small>(cách nhau dấu phẩy, tối đa 12)</small><input value={rCols} maxLength={300} onChange={(e) => setRCols(e.target.value)} /></label>
                    <p className="dash-muted vb-wide">Điền sẵn cho cả lớp: viết giá trị trong <b>{'{ }'}</b> ngay sau tên cột, vd <i>Nội dung nhận {'{Sách Toán 3}'}</i>, <i>Ngày nhận {'{ngay}'}</i>, <i>Số tiền {'{150000}'}</i></p>
                    <p className="cpr-fields vb-wide">Ô tự điền: {ROSTER_FIELDS.map((f) => (
                      <button key={f.key} type="button" title={f.label} onClick={() => setRCols((c) => `${c.trimEnd()} {${f.key}}`)}>{`{${f.key}}`}</button>
                    ))}</p>
                  </>
                )}
              </div>
            </>
          )}

          {mode === 'nhan' && (
            <div className="vb-fields">
              {(() => {
                const cur = LABEL_THEMES.find((t) => t.id === labelTheme) ?? LABEL_THEMES[0];
                return (
                  <div className="vb-wide">
                    <label>Mẫu tem
                      <span className="cpr-pick">
                        <i style={{ background: cur.color }} aria-hidden="true" />
                        <select value={labelSel} onChange={(e) => { setLibMsg(''); pickLabel(e.target.value); }}>
                          {lib.mine.length > 0 && (
                            <optgroup label="Mẫu của tôi">
                              {lib.mine.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                            </optgroup>
                          )}
                          {LABEL_THEME_GROUPS.map((g) => {
                            const items = visibleThemes.filter((t) => t.group === g);
                            return items.length ? (
                              <optgroup key={g} label={g}>
                                {items.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                              </optgroup>
                            ) : null;
                          })}
                        </select>
                      </span>
                      <small>{myLabel ? <>Mẫu của tôi · dựa trên “{cur.label}”</> : cur.hint}</small>
                    </label>
                    <TemplateManager noun="mẫu tem" mine={!!myLabel} name={labelName} hiddenCount={lib.hidden.length} canHide={labelOrder.length > 1}
                      onSaveNew={(name) => { const id = newMyId(); if (saveLabelLib({ ...lib, mine: [{ id, name, data: labelSnap() }, ...lib.mine] }, `Đã lưu “${name}” vào Mẫu của tôi (gồm hình, phông, vị trí và cỡ logo).`)) setMyLabelId(id); }}
                      onUpdate={() => { if (myLabel) saveLabelLib({ ...lib, mine: lib.mine.map((m) => (m.id === myLabel.id ? { ...m, data: labelSnap() } : m)) }, `Đã cập nhật “${myLabel.name}”.`); }}
                      onRename={(name) => { if (myLabel) saveLabelLib({ ...lib, mine: lib.mine.map((m) => (m.id === myLabel.id ? { ...m, name } : m)) }, `Đã đổi tên thành “${name}”.`); }}
                      onRemove={removeLabelTpl}
                      onRestore={() => saveLabelLib({ ...lib, hidden: [] }, 'Đã hiện lại các mẫu tem có sẵn.')} />
                    {libMsg && <p className="dash-muted cpr-libmsg" role="status">{libMsg}</p>}
                  </div>
                );
              })()}
              <label className="vb-wide">Môn (mỗi môn một nhãn cho mỗi em) <small>(để trống = nhãn chung có dòng “Vở: …”)</small><input value={subjects} maxLength={200} onChange={(e) => setSubjects(e.target.value)} /></label>
              <p className="cpr-fields vb-wide">
                Gợi ý nhanh:
                <button type="button" onClick={() => setSubjects('Toán, Tiếng Việt, Tiếng Anh')}>3 môn chính</button>
                <button type="button" onClick={() => setSubjects('Toán, Tiếng Việt, Tiếng Anh, Tự nhiên & Xã hội, Đạo đức')}>5 môn tiểu học</button>
                <button type="button" onClick={() => setSubjects('')}>Nhãn chung</button>
              </p>
              {!list(subjects).length && <label>Số nhãn mỗi em<input type="number" min={1} max={20} value={copies} onChange={(e) => setCopies(Math.min(20, Math.max(1, Number(e.target.value) || 1)))} /></label>}
              <div className="vb-wide cpr-img">
                <span className="cpr-img-label">Hình trên tem</span>
                <div className="cpr-img-cur">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {labelImg ? <img src={labelImg} alt="" /> : <span className="cpr-img-auto" aria-hidden="true">Tự động</span>}
                  <b>{labelImageName(labelImg)}</b>
                  <button type="button" className="cpr-auto" aria-expanded={imgOpen} onClick={() => setImgOpen((v) => !v)}>{imgOpen ? 'Đóng' : 'Đổi hình'}</button>
                  {labelImg && <button type="button" className="cpr-auto" onClick={() => setLabelImg('')}>Theo mẫu tem</button>}
                </div>
                {imgOpen && (
                  <div className="cpr-img-panel">
                    <div className="cpr-seg" role="tablist" aria-label="Nhóm hình">
                      {LABEL_IMAGE_GROUPS.map((g) => (
                        <button key={g.id} type="button" role="tab" aria-selected={imgGroup === g.id} className={imgGroup === g.id ? 'is-on' : ''} onClick={() => setImgGroup(g.id)}>{g.label}</button>
                      ))}
                      <label className="cpr-auto cpr-img-up">Tải ảnh riêng
                        <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => {
                          const f = e.target.files?.[0]; e.target.value = '';
                          if (!f) return;
                          if (!f.type.startsWith('image/') || f.size > 8_000_000) { setImgNote('Chọn ảnh PNG/JPG/WebP dưới 8 MB (nên nền trong suốt).'); return; }
                          // tem nhỏ (≈ 17 mm) và lặp lại trên mọi tem: 260px là đủ nét, giữ bản in nhẹ
                          void shrinkImage(f, 260).then((src) => { setLabelImg(src); setImgNote(''); }).catch(() => setImgNote('Không đọc được ảnh.'));
                        }} />
                      </label>
                    </div>
                    <div className="cpr-img-grid">
                      {(LABEL_IMAGE_GROUPS.find((g) => g.id === imgGroup) ?? LABEL_IMAGE_GROUPS[0]).items.map((it) => (
                        <button key={it.src} type="button" title={it.name} aria-pressed={labelImg === it.src} className={labelImg === it.src ? 'is-on' : ''} onClick={() => setLabelImg(it.src)}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={it.src} alt={it.name} loading="lazy" />
                        </button>
                      ))}
                    </div>
                    {imgNote && <p className="adm-alert is-error">{imgNote}</p>}
                    <small className="dash-muted">Ảnh tải lên chỉ dùng trên máy này, tự thu nhỏ cho nhẹ; nên dùng ảnh nền trong suốt.</small>
                  </div>
                )}
              </div>
              <label className="vb-wide">Trường <small>{schoolEdit === null ? (ctx.unit.trim() ? '(tự điền theo Tên đơn vị)' : schoolHint.trim() ? '(tự điền theo trường trong hồ sơ của thầy cô)' : '(chưa có — gõ tên trường)') : '(đã sửa tay)'}</small>
                <span className="cpr-pick">
                  <input value={labelSchool} maxLength={120} placeholder="Tiểu học …" onChange={(e) => setSchoolEdit(e.target.value)} />
                  {schoolEdit !== null && autoSchool && <button type="button" className="cpr-auto" onClick={() => setSchoolEdit(null)}>Tự điền lại</button>}
                </span>
              </label>
              <label>Năm học <small>(bỏ trống nếu không in)</small><input value={yearText} maxLength={20} placeholder="2026 – 2027" onChange={(e) => setYearText(e.target.value)} /></label>
              {/* khai báo phông để ô chọn hiện đúng mặt chữ (trình duyệt chỉ tải file khi chữ được dùng) */}
              <style>{ALL_FONT_CSS}</style>
              <label>Phông tên học sinh
                <select value={lfName} style={{ fontFamily: fontStack(fontByKey(lfName)!) }} onChange={(e) => isFontKey(e.target.value) && setLfName(e.target.value)}>
                  {PRINT_FONTS.map((f) => <option key={f.key} value={f.key} style={{ fontFamily: fontStack(f) }}>{f.label}</option>)}
                </select>
              </label>
              <label>Phông chữ còn lại <small>(tên vở, lớp, trường)</small>
                <select value={lfText} style={{ fontFamily: fontStack(fontByKey(lfText)!) }} onChange={(e) => isFontKey(e.target.value) && setLfText(e.target.value)}>
                  {PRINT_FONTS.map((f) => <option key={f.key} value={f.key} style={{ fontFamily: fontStack(f) }}>{f.label}</option>)}
                </select>
              </label>
              <label className="cpr-check vb-wide"><input type="checkbox" checked={showBrand} onChange={(e) => setShowBrand(e.target.checked)} /> Logo EduChain Kids {brandPos ? '(vị trí tuỳ chọn)' : 'ở góc phải tên vở'}</label>
              {showBrand && (
                <div className="vb-wide cpr-logo">
                  <label className="cpr-logo-size">Cỡ logo
                    <input type="range" min={0.5} max={3} step={0.05} value={brandK} onChange={(e) => setBrandK(clampScale(Number(e.target.value)))} />
                    <b>{Math.round(brandK * 100)}%</b>
                  </label>
                  <small className="dash-muted">
                    Kéo logo trên bản xem trước để đặt ở chỗ tuỳ ý (mọi tem cùng chỗ).
                    {(brandPos || brandK !== 1) && <> <button type="button" className="cpr-auto" onClick={() => { setBrandPos(null); setBrandK(1); }}>Về chỗ cũ</button></>}
                  </small>
                </div>
              )}
            </div>
          )}

          {mode === 'the' && (
            <div className="vb-fields">
              <p className="dash-muted vb-wide">Mỗi em một tờ A4 ngang. Gấp đôi theo đường nét đứt ở giữa để dựng trên bàn; tên hiện ở cả hai mặt.</p>
              <StylePick value={style} onChange={setStyle} />
            </div>
          )}

          {mode === 'tron' && (
            <>
              <div className="vb-kinds" role="radiogroup" aria-label="Mẫu có sẵn">
                {MERGE_PRESETS.map((p) => <button key={p.id} type="button" role="radio" aria-checked={preset === p.id} className={preset === p.id ? 'is-on' : ''} onClick={() => pickPreset(p.id)}>{p.label}</button>)}
              </div>
              <div className="vb-fields">
                <label className="vb-wide">Tiêu đề<input value={mTitle} maxLength={80} onChange={(e) => setMTitle(e.target.value)} /></label>
                <label className="vb-wide">Nội dung <small>(mỗi dòng một đoạn; sửa các chỗ [ … ])</small><textarea rows={9} value={mBody} maxLength={4000} onChange={(e) => setMBody(e.target.value)} /></label>
              </div>
              <p className="cpr-fields">Ô tự điền: {MERGE_FIELDS.map((f) => (
                <button key={f.key} type="button" title={f.label} onClick={() => setMBody((b) => `${b}{${f.key}}`)}>{`{${f.key}}`}</button>
              ))}</p>
              <div className="cpr-seg" role="radiogroup" aria-label="Số phiếu mỗi tờ">
                <button type="button" role="radio" aria-checked={perPage === 2} className={perPage === 2 ? 'is-on' : ''} onClick={() => setPerPage(2)}>2 phiếu / tờ A4 (tiết kiệm)</button>
                <button type="button" role="radio" aria-checked={perPage === 1} className={perPage === 1 ? 'is-on' : ''} onClick={() => setPerPage(1)}>1 phiếu / tờ</button>
              </div>
              {/\[[^\]]*\]/.test(mBody) && <p className="adm-alert">Còn chỗ <b>[ … ]</b> chưa điền trong nội dung.</p>}
            </>
          )}

          <details className="vb-org cpr-pick">
            <summary>Học sinh được in: <b>{chosen.length === students.length ? `cả lớp (${students.length} em)` : `${chosen.length}/${students.length} em`}</b> <small className="vb-edit-link">Chọn</small></summary>
            <div className="cpr-pick-bar">
              <button type="button" className="btn btn-sm" onClick={() => setSkip(new Set())}>Chọn tất cả</button>
              <button type="button" className="btn btn-sm" onClick={() => setSkip(new Set(students.map((s) => s.id)))}>Bỏ chọn tất cả</button>
            </div>
            <div className="cpr-pick-list">
              {students.map((s, i) => (
                <label key={s.id}><input type="checkbox" checked={!skip.has(s.id)} onChange={(e) => setSkip((x) => { const n = new Set(x); if (e.target.checked) n.delete(s.id); else n.add(s.id); return n; })} /> {i + 1}. {s.name}</label>
              ))}
            </div>
          </details>
          {!ctx.unit && <p className="dash-muted">Mẹo: điền <b>Tên đơn vị</b> ở thẻ “Soạn văn bản” (một lần) để tên trường hiện trên giấy in.</p>}
        </section>

        <section ref={fitRef} className="vb-paper-wrap" aria-label="Xem trước bản in">
          <div className={`cpr-prev${preview.landscape ? ' is-land' : ''}`} dangerouslySetInnerHTML={{ __html: preview.html }}
            onPointerDown={onPrevDown} onPointerMove={onPrevMove} onPointerUp={onPrevUp} onPointerCancel={onPrevUp} />
          {mode !== 'ds' && chosen.length > (mode === 'nhan' ? 3 : 2) && <p className="dash-muted cpr-more">Xem trước vài em đầu — bấm In / PDF để in đủ {chosen.length} em.</p>}
        </section>
      </div>

      </>)}

      <section className="dash-card cpr-else">
        <h2>In ở mục khác của lớp</h2>
        <div className="cpr-else-grid">
          {others.map((t) => (
            <Link key={t.key} href={toolHref(t, classId)} className="cpr-else-item"><b>{t.label}</b><small>{t.desc}</small><ArrowRight aria-hidden="true" /></Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function StylePick({ value, onChange }: { value: LabelStyle; onChange: (s: LabelStyle) => void }) {
  return (
    <div className="cpr-colors vb-wide" role="radiogroup" aria-label="Màu">
      {LABEL_STYLES.map((s) => (
        <button key={s.id} type="button" role="radio" aria-checked={value === s.id} className={value === s.id ? 'is-on' : ''} onClick={() => onChange(s.id)}>
          <i style={{ background: s.color }} aria-hidden="true" /> {s.label}
        </button>
      ))}
    </div>
  );
}
