'use client';

// Studio phiếu & đề A4 — "Canva thu nhỏ" để thiết kế lại phiếu bài tập, đề kiểm tra, phiếu chính tả đã sinh:
// trang A4 có khung màu, kéo / đổi cỡ / xoá phần tử, sửa chữ trực tiếp (bấm đúp), chọn mẫu, thêm hình 3D, ô điền, bảng,
// dòng kẻ ô li, hoàn tác, In / PDF và tải Word. Bộ phiếu tự lưu trong trình duyệt theo lớp.
// Hiệu năng: khi kéo chỉ đổi style của phần tử trên DOM, thả chuột mới ghi vào state (một lần).
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import WorksheetDocumentStudio from './WorksheetDocumentStudio';
import {
  ArrowDown, ArrowLeft, ArrowUp, BringToFront, Copy, FileDown, Grid3x3, Image as ImageIcon, LayoutTemplate, Lock, Minus,
  Plus, Printer, Redo2, SendToBack, Shapes, Trash2, Type, Undo2, Unlock, Files,
} from 'lucide-react';
import WorksheetElView from './WorksheetElView';
import { MASCOT_EMOJI, PH, PW, WS_THEMES, wsUid, type WsDeck, type WsEl, type WsFrameTheme, type WsPage } from '@/lib/worksheet/types';
import { WS_TEMPLATES, defaultWsDeck, makeBlock } from '@/lib/worksheet/templates';
import { takeForStudio } from '@/lib/worksheet/handoff';
import { F3D_CATS, F3D_VI, f3dSrc } from '@/lib/deck/f3d-catalog';
import '@/styles/pst.css';

type Panel = 'mau' | 'khoi' | 'hinh' | 'trang';
type Drag = { id: string; mode: 'move' | 'se' | 'e' | 's'; sx: number; sy: number; el: WsEl; node: HTMLElement; moved: boolean };

const BLOCKS: { kind: WsEl['kind']; label: string; icon: string }[] = [
  { kind: 'header', label: 'Đầu phiếu', icon: '📋' },
  { kind: 'prompt', label: 'Yêu cầu bài', icon: '🔢' },
  { kind: 'text', label: 'Chữ', icon: '🔤' },
  { kind: 'ribbon', label: 'Nhãn chủ điểm', icon: '🎀' },
  { kind: 'mcq', label: 'Trắc nghiệm', icon: '🅰️' },
  { kind: 'match', label: 'Nối', icon: '🔗' },
  { kind: 'fill_cards', label: 'Tranh + điền', icon: '🖼️' },
  { kind: 'tf_table', label: 'Đúng / Sai', icon: '✅' },
  { kind: 'pills', label: 'Thẻ ô điền', icon: '💊' },
  { kind: 'table', label: 'Bảng', icon: '▦' },
  { kind: 'lines', label: 'Dòng kẻ ô li', icon: '📝' },
  { kind: 'write_circles', label: 'Vòng viết tiếng', icon: '⭕' },
  { kind: 'train', label: 'Đoàn tàu số', icon: '🚂' },
  { kind: 'calc_card', label: 'Bảng tính con vật', icon: '🐻' },
  { kind: 'odd_one', label: 'Gạch từ khác loại', icon: '🦞' },
  { kind: 'img', label: 'Hình học', icon: '🔺' },
];

const LABELS: Record<string, string> = {
  title: 'Tiêu đề', sub: 'Dòng phụ', showStudentInfo: 'Hiện Họ tên – Lớp', nameLabel: 'Chữ ô họ tên', classLabel: 'Chữ ô lớp',
  text: 'Nội dung', bg: 'Màu nền', tapeColor: 'Màu băng dính', textColor: 'Màu chữ', num: 'Số thứ tự', mascot: 'Linh vật',
  highlight: 'Chữ tô đỏ', items: 'Các mục (mỗi dòng một mục, ngăn bằng | )', cols: 'Số cột', bullet: 'Dấu đầu dòng', sideImg: 'Hình bên cạnh',
  layout: 'Kiểu nối', leftItems: 'Cột trái (hình | chữ)', rightItems: 'Cột phải', shape: 'Khung tranh', scene: 'Tranh', rows: 'Dòng',
  carShape: 'Toa', bubbleText: 'Lời nhắn', cars: 'Các toa (mỗi dòng một toa)', colorTheme: 'Màu toa', animal: 'Con vật', borderColor: 'Màu viền',
  lines: 'Các dòng', showWriteLine: 'Thêm dòng viết', groups: 'Nhóm (hình | vần | số vòng)', badgeText: 'Nhãn', words: 'Các tiếng',
  size: 'Cỡ chữ', color: 'Màu', bold: 'Chữ đậm', italic: 'Chữ nghiêng', align: 'Căn lề', border: 'Màu viền khung', src: 'Đường dẫn hình',
  svgKind: 'Hình vẽ sẵn', style: 'Kiểu dòng kẻ', cells: 'Ô bảng (mỗi dòng một hàng, ngăn ô bằng | )', header: 'Tô màu hàng đầu',
};
const ENUMS: Record<string, (string | number)[]> = {
  mascot: Object.keys(MASCOT_EMOJI), bullet: ['dot', ...Object.keys(MASCOT_EMOJI)], layout: ['rows', 'cols'], shape: ['rect', 'octagon'],
  scene: ['none', 'house', 'desk'], carShape: ['square', 'circle'], colorTheme: ['pastel', 'bright'], animal: ['bear', 'monkey', 'rabbit', 'owl'],
  sideImg: ['none', 'cubes', 'triangle', 'clock'], svgKind: ['cubes', 'triangle', 'desk', 'house'], style: ['oli', 'ke', 'cham'], align: ['left', 'center', 'right'],
};
const ENUM_VI: Record<string, string> = {
  dot: '● chấm', crab: '🦀 cua', turtle: '🐢 rùa', octopus: '🐙 bạch tuộc', lobster: '🦞 tôm hùm', cactus: '🌵 xương rồng', bee: '🐝 ong', star: '⭐ sao', owl: '🦉 cú',
  rows: 'Hàng tranh ↔ hàng chữ', cols: 'Hai cột', rect: 'Chữ nhật', octagon: 'Bát giác', none: 'Không', house: 'Ngôi nhà', desk: 'Bàn học',
  square: 'Vuông', circle: 'Tròn', pastel: 'Dịu', bright: 'Tươi', bear: 'Gấu', monkey: 'Khỉ', rabbit: 'Thỏ', cubes: 'Khối lập phương', triangle: 'Tam giác',
  clock: 'Đồng hồ', oli: 'Ô li', ke: 'Kẻ ngang', cham: 'Dòng chấm', left: 'Trái', center: 'Giữa', right: 'Phải',
};
/** trường có thể chưa có trong phần tử nhưng vẫn cho sửa */
const OPTIONAL: Partial<Record<WsEl['kind'], Record<string, unknown>>> = {
  text: { italic: false, bg: '', border: '' }, header: { sub: '' }, prompt: { highlight: '' }, mcq: { sideImg: 'none' },
};
const MAIN_TEXT: Partial<Record<WsEl['kind'], string>> = { text: 'text', prompt: 'text', ribbon: 'text', header: 'title' };
const SKIP = new Set(['id', 'kind', 'x', 'y', 'w', 'h', 'lock']);

const objLine = (o: Record<string, unknown>) => Object.values(o).flatMap((v) => (Array.isArray(v) ? v : [v])).map(String).join(' | ');
function lineObj(line: string, sample: Record<string, unknown>) {
  const parts = line.split('|').map((s) => s.trim());
  const out: Record<string, unknown> = {};
  let k = 0;
  for (const [key, v] of Object.entries(sample)) {
    if (Array.isArray(v)) { out[key] = parts.slice(k); k = parts.length; continue; }
    const p = parts[k++] ?? '';
    out[key] = typeof v === 'number' ? Math.max(0, Math.min(12, Number(p) || 0)) : p;
  }
  return out;
}
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const storeKey = (classId: string) => `studio-phieu:${classId}`;

/** Một trang A4 (794×1123) — khung màu, nền trắng bo góc, dải Họ tên – Lớp dưới chân, các phần tử */
function PageView({ page, renderEl, children }: { page: WsPage; renderEl?: (el: WsEl, i: number) => ReactNode; children?: ReactNode }) {
  const th = WS_THEMES[page.theme] ?? WS_THEMES.blue;
  return (
    <div className="pst-page" style={{ background: th.frame }}>
      <div className="pst-page-card" />
      {page.showStudentBar && (
        <div className="pst-page-bar"><span className="is-name">Họ và tên: <i /></span><span className="is-class">Lớp: <i /></span></div>
      )}
      {page.elements.map((el, i) => (renderEl ? renderEl(el, i) : (
        <div key={el.id} className="pst-el" style={{ left: el.x, top: el.y, width: el.w, height: el.h, zIndex: i + 1 }}>
          <div className="pst-el-in"><WorksheetElView el={el} /></div>
        </div>
      )))}
      {children}
    </div>
  );
}

function Thumb({ page }: { page: WsPage }) {
  const ref = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0.15);
  useEffect(() => { const w = ref.current?.clientWidth; if (w) setK(w / PW); }, []);
  return <div ref={ref} className="pst-thumb"><div style={{ transform: `scale(${k})` }}><PageView page={page} /></div></div>;
}

export default function WorksheetStudio({ classId, className }: { classId: string; className: string }) {
  const router = useRouter();
  const [deck, setDeck] = useState<WsDeck>(() => defaultWsDeck());
  const [past, setPast] = useState<WsDeck[]>([]);
  const [future, setFuture] = useState<WsDeck[]>([]);
  const [pi, setPi] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel | null>('khoi');
  const [zoom, setZoom] = useState<number | 'fit'>('fit');
  const [fit, setFit] = useState(0.8);
  const [printing, setPrinting] = useState(false);
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(0);
  const [ready, setReady] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const deckRef = useRef(deck);
  useEffect(() => { deckRef.current = deck; }, [deck]);

  const page = deck.pages[Math.min(pi, deck.pages.length - 1)];
  const selEl = page?.elements.find((e) => e.id === sel) ?? null;
  const scale = zoom === 'fit' ? fit : zoom;

  const flash = (t: string) => { setMsg(t); window.setTimeout(() => setMsg(''), 2600); };

  // mở: phiếu vừa gửi sang (Thiết kế trong Studio) → bản đã lưu của lớp → bộ minh hoạ
  useEffect(() => {
    const sent = takeForStudio();
    if (sent?.pages?.length) { setDeck(sent); flash(`Đã mở “${sent.title}” — ${sent.pages.length} trang. Bấm đúp vào chữ để sửa.`); }
    else {
      try { const v = localStorage.getItem(storeKey(classId)); if (v) { const d = JSON.parse(v) as WsDeck; if (d?.pages?.length) setDeck(d); } } catch { /* bỏ qua */ }
    }
    setReady(true);
  }, [classId]);

  // tự lưu (gom lại 600 ms)
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => { try { localStorage.setItem(storeKey(classId), JSON.stringify(deck)); } catch { /* đầy bộ nhớ */ } }, 600);
    return () => window.clearTimeout(t);
  }, [deck, ready, classId]);

  // vừa khung: tính lại khi đổi cỡ cửa sổ / mở-đóng ngăn
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setFit(Math.max(0.3, Math.min(1.2, (el.clientWidth - 56) / PW))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const commit = useCallback((next: WsDeck) => {
    const cur = deckRef.current;
    setPast((p) => [...p.slice(-59), cur]);
    setFuture([]);
    const d = { ...next, updatedAt: new Date().toISOString() };
    deckRef.current = d;
    setDeck(d);
  }, []);
  const undo = useCallback(() => {
    if (!past.length) return;
    const prev = past[past.length - 1];
    setFuture([deckRef.current, ...future].slice(0, 60));
    setPast(past.slice(0, -1));
    deckRef.current = prev;
    setDeck(prev);
  }, [past, future]);
  const redo = useCallback(() => {
    if (!future.length) return;
    const next = future[0];
    setPast([...past, deckRef.current]);
    setFuture(future.slice(1));
    deckRef.current = next;
    setDeck(next);
  }, [past, future]);

  const setPage = useCallback((fn: (p: WsPage) => WsPage) => {
    const d = deckRef.current;
    const idx = Math.min(pi, d.pages.length - 1);
    commit({ ...d, pages: d.pages.map((p, i) => (i === idx ? fn(p) : p)) });
  }, [pi, commit]);
  const updateEl = useCallback((id: string, patch: Partial<WsEl>) => {
    setPage((p) => ({ ...p, elements: p.elements.map((e) => (e.id === id ? ({ ...e, ...patch } as WsEl) : e)) }));
  }, [setPage]);
  const removeEl = useCallback((id: string) => { setPage((p) => ({ ...p, elements: p.elements.filter((e) => e.id !== id) })); setSel(null); }, [setPage]);
  const dupEl = useCallback((id: string) => {
    const nid = wsUid();
    setPage((p) => {
      const e = p.elements.find((x) => x.id === id);
      return e ? { ...p, elements: [...p.elements, { ...clone(e), id: nid, x: Math.min(PW - e.w, e.x + 16), y: Math.min(PH - e.h, e.y + 16) }] } : p;
    });
    setSel(nid);
  }, [setPage]);
  const reorder = (id: string, dir: 'up' | 'down') => setPage((p) => {
    const rest = p.elements.filter((e) => e.id !== id);
    const e = p.elements.find((x) => x.id === id);
    return e ? { ...p, elements: dir === 'up' ? [...rest, e] : [e, ...rest] } : p;
  });
  const addEl = (el: WsEl) => {
    setPage((p) => ({ ...p, elements: [...p.elements, el] }));
    setSel(el.id);
  };
  const addBlock = (kind: WsEl['kind']) => {
    const el = makeBlock(kind);
    // đặt dưới phần tử thấp nhất của trang (nếu còn chỗ)
    const bottom = page.elements.reduce((a, e) => Math.max(a, e.y + e.h), 20);
    addEl({ ...el, y: bottom + el.h + 20 < PH - 40 ? bottom + 14 : Math.max(20, PH - 40 - el.h) } as WsEl);
  };
  const addPic = (name: string) => {
    const src = f3dSrc(name);
    if (selEl?.kind === 'img') { updateEl(selEl.id, { src, svgKind: undefined } as Partial<WsEl>); return; }
    addEl({ id: wsUid(), kind: 'img', x: PW / 2 - 60, y: 160, w: 120, h: 120, src });
  };

  // ---------- kéo / đổi cỡ ----------
  const onDown = (e: RPointerEvent<HTMLElement>, el: WsEl, mode: Drag['mode']) => {
    if (e.button !== 0 || editing === el.id) return;
    e.stopPropagation();
    setSel(el.id);
    if (el.lock) return;
    const node = (mode === 'move' ? e.currentTarget : e.currentTarget.parentElement) as HTMLElement;
    drag.current = { id: el.id, mode, sx: e.clientX, sy: e.clientY, el, node, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const box = (d: Drag, ev: { clientX: number; clientY: number; shiftKey?: boolean }) => {
    const dx = (ev.clientX - d.sx) / scale, dy = (ev.clientY - d.sy) / scale;
    let { x, y, w, h } = d.el;
    if (d.mode === 'move') {
      x = Math.round(Math.max(-w / 2, Math.min(PW - w / 2, x + dx)));
      y = Math.round(Math.max(-h / 2, Math.min(PH - h / 2, y + dy)));
      if (!ev.shiftKey && Math.abs(x + w / 2 - PW / 2) < 6) x = Math.round(PW / 2 - w / 2); // hút vào giữa trang
    } else {
      if (d.mode !== 's') w = Math.round(Math.max(24, Math.min(PW - x, w + dx)));
      if (d.mode !== 'e') h = Math.round(Math.max(16, Math.min(PH - y, h + dy)));
    }
    return { x, y, w, h };
  };
  const onMove = (e: RPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) < 3) return;
    d.moved = true;
    const b = box(d, e);
    Object.assign(d.node.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
  };
  const onUp = (e: RPointerEvent<HTMLElement>) => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) updateEl(d.id, box(d, e));
  };

  // ---------- phím tắt ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [contenteditable="true"]')) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
      if (!sel) return;
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeEl(sel); return; }
      if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); dupEl(sel); return; }
      if (e.key === 'Escape') { setSel(null); return; }
      const step = e.shiftKey ? 10 : 1;
      const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (mv) {
        e.preventDefault();
        const el = deckRef.current.pages[pi]?.elements.find((x) => x.id === sel);
        if (el && !el.lock) updateEl(sel, { x: el.x + mv[0], y: el.y + mv[1] });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sel, pi, undo, redo, removeEl, dupEl, updateEl]);

  // ---------- trang ----------
  const addPage = () => { const p: WsPage = { id: wsUid(), theme: page.theme, showStudentBar: page.showStudentBar, elements: [] }; commit({ ...deck, pages: [...deck.pages.slice(0, pi + 1), p, ...deck.pages.slice(pi + 1)] }); setPi(pi + 1); setSel(null); };
  const dupPage = () => { const p = clone(page); p.id = wsUid(); p.elements.forEach((e) => { e.id = wsUid(); }); commit({ ...deck, pages: [...deck.pages.slice(0, pi + 1), p, ...deck.pages.slice(pi + 1)] }); setPi(pi + 1); };
  const delPage = () => {
    if (deck.pages.length < 2) return flash('Bộ phiếu cần ít nhất một trang.');
    if (page.elements.length && !window.confirm(`Xoá trang ${pi + 1}?`)) return;
    commit({ ...deck, pages: deck.pages.filter((_, i) => i !== pi) }); setPi(Math.max(0, pi - 1)); setSel(null);
  };
  const movePage = (dir: -1 | 1) => {
    const j = pi + dir;
    if (j < 0 || j >= deck.pages.length) return;
    const pages = [...deck.pages];
    [pages[pi], pages[j]] = [pages[j], pages[pi]];
    commit({ ...deck, pages }); setPi(j);
  };
  const applyTemplate = (id: string, append: boolean) => {
    const t = WS_TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    const pages = t.build();
    if (append) { commit({ ...deck, pages: [...deck.pages, ...pages] }); setPi(deck.pages.length); }
    else {
      if (!window.confirm('Thay cả bộ phiếu đang soạn bằng mẫu này? (Bấm Hoàn tác để lấy lại)')) return;
      commit({ ...deck, title: t.name, pages }); setPi(0);
    }
    setSel(null);
  };

  // ---------- in / Word ----------
  useEffect(() => {
    if (!printing) return;
    let live = true;
    const after = () => { if (live) setPrinting(false); };
    window.addEventListener('afterprint', after, { once: true });
    const t = window.setTimeout(async () => {
      const imgs = [...document.querySelectorAll<HTMLImageElement>('.pst-print-root img')];
      await Promise.race([Promise.all(imgs.map((i) => i.decode().catch(() => undefined))), new Promise((r) => setTimeout(r, 2500))]);
      if (live) window.print();
    }, 60);
    return () => { live = false; window.clearTimeout(t); window.removeEventListener('afterprint', after); };
  }, [printing]);
  const downloadWord = async () => {
    flash('Đang tạo file Word…');
    const [{ deckToHtml }, { downloadHtmlAsDocx }] = await Promise.all([import('@/lib/worksheet/word'), import('@/lib/doc-download')]);
    const file = `studio-${deck.title}`.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').replace(/[^\w]+/g, '-').slice(0, 60);
    await downloadHtmlAsDocx(file, deckToHtml(deck), deck.title);
  };

  // ---------- hình 3D ----------
  const pics = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return F3D_CATS[cat]?.items ?? [];
    return Object.entries(F3D_VI).filter(([k, v]) => v.includes(s) || k.includes(s)).map(([k]) => k).slice(0, 80);
  }, [q, cat]);

  // ---------- sửa chữ trực tiếp ----------
  const finishEdit = (el: WsEl, node: HTMLElement) => {
    const key = MAIN_TEXT[el.kind];
    setEditing(null);
    if (!key) return;
    const v = node.innerText.replace(/\n$/, '');
    if (v !== (el as Record<string, unknown>)[key]) updateEl(el.id, { [key]: v } as Partial<WsEl>);
  };

  const renderEl = (el: WsEl, i: number) => {
    const on = el.id === sel;
    const key = MAIN_TEXT[el.kind];
    return (
      <div key={el.id} className={`pst-el${on ? ' is-sel' : ''}${el.lock ? ' is-lock' : ''}`}
        style={{ left: el.x, top: el.y, width: el.w, height: el.h, zIndex: on ? 900 : i + 1 }}
        onPointerDown={(e) => onDown(e, el, 'move')} onPointerMove={onMove} onPointerUp={onUp}
        onDoubleClick={() => { if (key) setEditing(el.id); }}>
        <div className="pst-el-in"><WorksheetElView el={el} /></div>
        {editing === el.id && key && (
          <div className="pst-inline-edit" contentEditable suppressContentEditableWarning
            style={{ fontSize: el.kind === 'text' ? el.size : el.kind === 'header' ? 20 : 14, textAlign: el.kind === 'text' ? el.align : 'left' }}
            ref={(n) => { if (n && document.activeElement !== n) { n.focus(); document.getSelection()?.selectAllChildren(n); } }}
            onPointerDown={(e) => e.stopPropagation()}
            onBlur={(e) => finishEdit(el, e.currentTarget)}
            onKeyDown={(e) => { if (e.key === 'Escape') (e.currentTarget as HTMLElement).blur(); }}>
            {String((el as Record<string, unknown>)[key] ?? '')}
          </div>
        )}
        {on && !editing && (
          <>
            <div className="pst-el-actions" onPointerDown={(e) => e.stopPropagation()}>
              <button type="button" title="Nhân đôi (Ctrl+D)" onClick={() => dupEl(el.id)}><Copy size={14} /></button>
              <button type="button" title={el.lock ? 'Mở khoá' : 'Khoá vị trí'} onClick={() => updateEl(el.id, { lock: !el.lock })}>{el.lock ? <Unlock size={14} /> : <Lock size={14} />}</button>
              <button type="button" className="is-del" title="Xoá (Delete)" onClick={() => removeEl(el.id)}><Trash2 size={14} /></button>
            </div>
            {!el.lock && (
              <>
                <span className="pst-resize-se" onPointerDown={(e) => onDown(e, el, 'se')} onPointerMove={onMove} onPointerUp={onUp} />
                <span className="pst-resize-e" onPointerDown={(e) => onDown(e, el, 'e')} onPointerMove={onMove} onPointerUp={onUp} />
                <span className="pst-resize-s" onPointerDown={(e) => onDown(e, el, 's')} onPointerMove={onMove} onPointerUp={onUp} />
              </>
            )}
          </>
        )}
      </div>
    );
  };

  if (deck.document) {
    return <WorksheetDocumentStudio
      document={deck.document}
      title={deck.title}
      onBack={() => router.push(`/giao-vien/lop/${classId}`)}
      onFreeform={() => { const next = { ...deck, document: undefined }; commit(next); flash('Đã chuyển sang bố cục thiết kế tự do.'); }}
      onDocumentChange={(html) => {
        const current = deckRef.current;
        if (!current.document || current.document.html === html) return;
        commit({ ...current, document: { ...current.document, html } });
      }}
    />;
  }
  if (!page) return null;
  const theme = WS_THEMES[page.theme];

  return (
    <div className="pst-shell">
      <header className="pst-top">
        <Link href={`/giao-vien/lop/${classId}`} className="pst-back"><ArrowLeft size={16} aria-hidden="true" /> Lớp {className}</Link>
        <input className="pst-title-in" value={deck.title} aria-label="Tên bộ phiếu" onChange={(e) => setDeck({ ...deck, title: e.target.value })} onBlur={() => commit(deck)} />
        <div className="pst-theme-dots" role="group" aria-label="Màu khung trang">
          {(Object.keys(WS_THEMES) as WsFrameTheme[]).map((k) => (
            <button key={k} type="button" title={WS_THEMES[k].label} className={`pst-theme-dot${page.theme === k ? ' is-on' : ''}`} style={{ background: WS_THEMES[k].frame }}
              onClick={() => setPage((p) => ({ ...p, theme: k }))} />
          ))}
        </div>
        <div className="pst-top-right">
          <button type="button" className="pst-btn" onClick={undo} disabled={!past.length} title="Hoàn tác (Ctrl+Z)"><Undo2 size={15} /></button>
          <button type="button" className="pst-btn" onClick={redo} disabled={!future.length} title="Làm lại (Ctrl+Y)"><Redo2 size={15} /></button>
          <button type="button" className="pst-btn" onClick={() => void downloadWord()} title="Bản chữ + bảng + hình để sửa tiếp trong Word"><FileDown size={15} /> Tải Word</button>
          <button type="button" className="pst-btn is-primary" onClick={() => { setSel(null); setPrinting(true); }}><Printer size={15} /> In / PDF</button>
        </div>
      </header>

      <div className={`pst-body${panel ? '' : ' no-drawer'}${selEl ? ' has-sel' : ''}`}>
        <nav className="pst-rail" aria-label="Công cụ">
          {([['mau', 'Mẫu', LayoutTemplate], ['khoi', 'Khối', Shapes], ['hinh', 'Hình 3D', ImageIcon], ['trang', 'Trang', Files]] as const).map(([k, label, Icon]) => (
            <button key={k} type="button" className={`pst-rail-btn${panel === k ? ' is-on' : ''}`} onClick={() => setPanel(panel === k ? null : k)}>
              <Icon size={20} aria-hidden="true" />{label}
            </button>
          ))}
        </nav>

        <aside className="pst-drawer" aria-label="Ngăn công cụ">
          {panel === 'mau' && (
            <>
              <div className="pst-drawer-head"><h2>Mẫu phiếu</h2></div>
              <p className="pst-hint">Bấm mẫu để thay cả bộ; “＋ Thêm trang” để nối vào cuối bộ đang soạn.</p>
              {WS_TEMPLATES.map((t) => (
                <div key={t.id} className="pst-tpl-card" role="button" tabIndex={0} onClick={() => applyTemplate(t.id, false)} onKeyDown={(e) => { if (e.key === 'Enter') applyTemplate(t.id, false); }}>
                  <span className="pst-tpl-badge" style={{ background: t.color }}>{t.badge} {t.subject}</span>
                  <strong>{t.name}</strong>
                  <small>{t.desc}</small>
                  <button type="button" className="pst-btn" style={{ alignSelf: 'flex-start' }} onClick={(e) => { e.stopPropagation(); applyTemplate(t.id, true); }}><Plus size={14} /> Thêm trang</button>
                </div>
              ))}
            </>
          )}
          {panel === 'khoi' && (
            <>
              <div className="pst-drawer-head"><h2>Thêm khối bài tập</h2></div>
              <div className="pst-block-grid">
                {BLOCKS.map((b) => (
                  <button key={b.kind} type="button" className="pst-block-btn" onClick={() => addBlock(b.kind)}>
                    <span style={{ fontSize: 22 }}>{b.icon}</span>{b.label}
                  </button>
                ))}
              </div>
              <p className="pst-hint">Kéo để di chuyển, kéo chấm xanh để đổi cỡ, <b>bấm đúp</b> vào chữ để sửa ngay trên trang. Ô bên phải sửa từng mục. Phím: Delete xoá, Ctrl+D nhân đôi, mũi tên nhích, Ctrl+Z hoàn tác.</p>
            </>
          )}
          {panel === 'hinh' && (
            <>
              <div className="pst-drawer-head"><h2>Hình 3D</h2></div>
              <input className="pst-search" placeholder="Tìm: mèo, quả táo, bút chì…" value={q} onChange={(e) => setQ(e.target.value)} />
              {!q && (
                <div className="pst-cat">
                  {F3D_CATS.map((c, i) => <button key={c.label} type="button" className={i === cat ? 'is-on' : ''} onClick={() => setCat(i)}>{c.label}</button>)}
                </div>
              )}
              <div className="pst-emoji-grid">
                {pics.map((n) => (
                  // eslint-disable-next-line @next/next/no-img-element -- hình 3D có sẵn trong dự án
                  <button key={n} type="button" className="pst-emoji-btn" title={F3D_VI[n] ?? n} onClick={() => addPic(n)}><img src={f3dSrc(n)} alt={F3D_VI[n] ?? n} loading="lazy" /></button>
                ))}
              </div>
              <p className="pst-hint">{selEl?.kind === 'img' ? 'Đang chọn một hình: bấm hình khác để thay.' : 'Bấm hình để thêm vào trang.'}</p>
            </>
          )}
          {panel === 'trang' && (
            <>
              <div className="pst-drawer-head"><h2>Trang ({deck.pages.length})</h2></div>
              <div className="pst-page-list">
                {deck.pages.map((p, i) => (
                  <button key={p.id} type="button" className={`pst-page-item${i === pi ? ' is-on' : ''}`} onClick={() => { setPi(i); setSel(null); }}>
                    <Thumb page={p} />Trang {i + 1}
                  </button>
                ))}
              </div>
              <div className="pst-row-2">
                <button type="button" className="pst-btn" onClick={addPage}><Plus size={14} /> Trang trắng</button>
                <button type="button" className="pst-btn" onClick={dupPage}><Copy size={14} /> Nhân đôi</button>
                <button type="button" className="pst-btn" onClick={() => movePage(-1)} disabled={pi === 0}><ArrowUp size={14} /> Lên</button>
                <button type="button" className="pst-btn" onClick={() => movePage(1)} disabled={pi >= deck.pages.length - 1}><ArrowDown size={14} /> Xuống</button>
              </div>
              <label className="pst-check"><input type="checkbox" checked={page.showStudentBar} onChange={(e) => setPage((p) => ({ ...p, showStudentBar: e.target.checked }))} /> Dải “Họ và tên – Lớp” dưới chân trang</label>
              <button type="button" className="pst-btn" onClick={delPage}><Trash2 size={14} /> Xoá trang {pi + 1}</button>
            </>
          )}
        </aside>

        <section className="pst-stage-wrap" aria-label="Trang đang soạn">
          <div className="pst-stage-scroll" ref={stage} onPointerDown={() => { setSel(null); }}>
            <div className="pst-canvas-outer" style={{ width: PW * scale, height: PH * scale }}>
              <div className="pst-sheet" style={{ transform: `scale(${scale})` }}>
                <PageView page={page} renderEl={renderEl} />
              </div>
            </div>
          </div>
          <footer className="pst-foot">
            {deck.pages.map((p, i) => (
              <button key={p.id} type="button" className={`pst-page-tab${i === pi ? ' is-on' : ''}`} onClick={() => { setPi(i); setSel(null); }}>Trang {i + 1}</button>
            ))}
            <button type="button" className="pst-page-tab" onClick={addPage} title="Thêm trang"><Plus size={13} /></button>
            <div className="pst-zoom-bar">
              <button type="button" className="pst-btn" onClick={() => setZoom(Math.max(0.3, Math.round((scale - 0.1) * 10) / 10))} aria-label="Thu nhỏ"><Minus size={13} /></button>
              <button type="button" className="pst-btn" onClick={() => setZoom('fit')}>{Math.round(scale * 100)}%</button>
              <button type="button" className="pst-btn" onClick={() => setZoom(Math.min(2, Math.round((scale + 0.1) * 10) / 10))} aria-label="Phóng to"><Plus size={13} /></button>
            </div>
          </footer>
        </section>

        <aside className="pst-insp" aria-label="Thuộc tính">
          {selEl ? <Inspector key={selEl.id} el={selEl} onChange={(patch) => updateEl(selEl.id, patch)} onDup={() => dupEl(selEl.id)} onDel={() => removeEl(selEl.id)}
            onLayer={(d) => reorder(selEl.id, d)} />
            : (
              <>
                <h3>Trang {pi + 1}</h3>
                <p className="pst-hint">Khung: <b style={{ color: theme.accent }}>{theme.label}</b>. Bấm một phần tử trên trang để sửa chữ, màu, số cột…</p>
                <p className="pst-hint"><Type size={13} /> Bấm đúp vào tiêu đề, yêu cầu bài, đoạn chữ để sửa ngay trên trang.</p>
                <p className="pst-hint"><Grid3x3 size={13} /> In / PDF giữ đúng bố cục A4. Tải Word là bản chữ + bảng + hình để sửa tiếp trong Word.</p>
                <p className="pst-hint">Bộ phiếu tự lưu trên máy này (theo lớp).</p>
              </>
            )}
        </aside>
      </div>

      {msg && <div className="pst-msg" role="status">{msg}</div>}
      {printing && createPortal(
        <div className="pst-print-root">
          {deck.pages.map((p) => <div key={p.id} className="pst-print-page"><PageView page={p} /></div>)}
        </div>, document.body,
      )}
    </div>
  );
}

type EditableExerciseKind = Extract<WsEl['kind'], 'mcq' | 'match' | 'fill_cards' | 'tf_table' | 'pills' | 'table' | 'lines' | 'odd_one'>;

const exerciseText = (el: WsEl): string => {
  if (el.kind === 'mcq') return el.items.map((item) => [item.q, ...item.opts].filter(Boolean).join(' — ')).join('\n');
  if (el.kind === 'match') return [...el.leftItems.map((x) => x.label), ...el.rightItems.map((x) => x.label)].filter(Boolean).join('\n');
  if (el.kind === 'fill_cards') return el.items.map((x) => x.caption).filter(Boolean).join('\n');
  if (el.kind === 'tf_table') return el.rows.join('\n');
  if (el.kind === 'pills') return el.items.join('\n');
  if (el.kind === 'table') return el.cells.map((r) => r.join(' — ')).join('\n');
  if (el.kind === 'lines') return 'Viết câu trả lời vào dòng trống';
  if (el.kind === 'odd_one') return el.words.join('\n');
  return '';
};

function convertExercise(el: WsEl, kind: EditableExerciseKind): WsEl {
  if (el.kind === kind) return el;
  const lines = exerciseText(el).split('\n').map((x) => x.trim()).filter(Boolean);
  const base = { id: el.id, x: el.x, y: el.y, w: el.w, h: el.h, lock: el.lock };
  if (kind === 'mcq') return { ...base, kind, cols: 2, bullet: 'dot', items: [{ q: lines[0] ?? 'Câu hỏi', opts: ['A. …', 'B. …', 'C. …', 'D. …'] }] };
  if (kind === 'match') {
    const half = Math.max(1, Math.ceil(lines.length / 2));
    return { ...base, kind, layout: 'cols', leftItems: Array.from({ length: half }, (_, i) => ({ label: lines[i] ?? `Vế trái ${i + 1}` })), rightItems: Array.from({ length: half }, (_, i) => ({ label: lines[half + i] ?? `Vế phải ${i + 1}` })) };
  }
  if (kind === 'fill_cards') return { ...base, kind, shape: 'rect', items: (lines.length ? lines : ['Điền nội dung']).slice(0, 8).map((caption) => ({ icon: '✏️', caption })) };
  if (kind === 'tf_table') return { ...base, kind, scene: 'none', rows: (lines.length ? lines : ['Nhận định 1', 'Nhận định 2']).slice(0, 10) };
  if (kind === 'pills') return { ...base, kind, cols: 2, items: (lines.length ? lines : ['Nội dung 1', 'Nội dung 2']).slice(0, 12) };
  if (kind === 'table') return { ...base, kind, header: true, color: '#dbeafe', cells: [['Nội dung', 'Trả lời'], ...(lines.length ? lines : ['Mục 1', 'Mục 2']).slice(0, 8).map((line) => [line, ''])] };
  if (kind === 'lines') return { ...base, kind, style: 'cham', rows: 3, color: '#64748b' };
  return { ...base, kind: 'odd_one', badgeText: 'Chọn nội dung khác loại', words: (lines.length ? lines : ['Từ 1', 'Từ 2', 'Từ 3']).slice(0, 8) };
}

function Inspector({ el, onChange, onDup, onDel, onLayer }: {
  el: WsEl; onChange: (patch: Partial<WsEl>) => void; onDup: () => void; onDel: () => void; onLayer: (d: 'up' | 'down') => void;
}) {
  const entries = Object.entries({ ...(OPTIONAL[el.kind] ?? {}), ...el }).filter(([k]) => !SKIP.has(k));
  const [draft, setDraft] = useState<Record<string, string>>({});
  const set = (k: string, v: unknown) => onChange({ [k]: v } as Partial<WsEl>);
  const num = (k: 'x' | 'y' | 'w' | 'h') => (
    <div className="pst-field"><label htmlFor={`f-${k}`}>{{ x: 'Ngang', y: 'Dọc', w: 'Rộng', h: 'Cao' }[k]}</label>
      <input id={`f-${k}`} type="number" value={el[k]} onChange={(e) => set(k, Math.round(Number(e.target.value) || 0))} /></div>
  );
  const area = (k: string, text: string, parse: (s: string) => unknown) => (
    <div className="pst-field" key={k}><label htmlFor={`f-${k}`}>{LABELS[k] ?? k}</label>
      <textarea id={`f-${k}`} value={draft[k] ?? text} rows={Math.min(8, Math.max(3, text.split('\n').length + 1))}
        onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
        onBlur={(e) => { const v = e.target.value; setDraft((d) => { const r = { ...d }; delete r[k]; return r; }); if (v !== text) set(k, parse(v)); }} /></div>
  );
  return (
    <>
      <h3>{BLOCKS.find((b) => b.kind === el.kind)?.label ?? 'Phần tử'}</h3>
      <div className="pst-row-2">{num('x')}{num('y')}{num('w')}{num('h')}</div>
      {(['mcq', 'match', 'fill_cards', 'tf_table', 'pills', 'table', 'lines', 'odd_one'] as EditableExerciseKind[]).includes(el.kind as EditableExerciseKind) && (
        <div className="pst-field">
          <label htmlFor="f-exercise-kind">Đổi dạng bài</label>
          <select id="f-exercise-kind" value={el.kind} onChange={(e) => onChange(convertExercise(el, e.target.value as EditableExerciseKind))}>
            <option value="mcq">Trắc nghiệm</option>
            <option value="match">Nối</option>
            <option value="tf_table">Đúng / Sai</option>
            <option value="fill_cards">Tranh + điền khuyết</option>
            <option value="pills">Thẻ từ / sắp xếp</option>
            <option value="odd_one">Gạch bỏ nội dung khác loại</option>
            <option value="table">Bảng phân loại</option>
            <option value="lines">Trả lời / viết vào dòng</option>
          </select>
          <p className="pst-hint">Đổi dạng sẽ tạo khung trình bày mới và giữ lại phần văn bản có thể nhận diện. Hãy kiểm tra, bổ sung đáp án và dữ liệu hai vế sau khi chuyển.</p>
        </div>
      )}

      <div className="pst-row-2">
        <button type="button" className="pst-btn" onClick={() => onLayer('up')}><BringToFront size={14} /> Lên trên</button>
        <button type="button" className="pst-btn" onClick={() => onLayer('down')}><SendToBack size={14} /> Xuống dưới</button>
        <button type="button" className="pst-btn" onClick={onDup}><Copy size={14} /> Nhân đôi</button>
        <button type="button" className="pst-btn" onClick={onDel}><Trash2 size={14} /> Xoá</button>
      </div>
      {entries.map(([k, v]) => {
        if (ENUMS[k]) {
          return (
            <div className="pst-field" key={k}><label htmlFor={`f-${k}`}>{LABELS[k] ?? k}</label>
              <select id={`f-${k}`} value={String(v ?? '')} onChange={(e) => set(k, e.target.value)}>
                {ENUMS[k].map((o) => <option key={o} value={o}>{ENUM_VI[String(o)] ?? o}</option>)}
              </select></div>
          );
        }
        if (k === 'cols') {
          return (
            <div className="pst-field" key={k}><label htmlFor="f-cols">{LABELS.cols}</label>
              <select id="f-cols" value={Number(v)} onChange={(e) => set(k, Number(e.target.value))}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></div>
          );
        }
        if (typeof v === 'boolean') {
          return <label key={k} className="pst-check"><input type="checkbox" checked={v} onChange={(e) => set(k, e.target.checked)} /> {LABELS[k] ?? k}</label>;
        }
        if (typeof v === 'number') {
          return (
            <div className="pst-field" key={k}><label htmlFor={`f-${k}`}>{LABELS[k] ?? k}</label>
              <input id={`f-${k}`} type="number" min={1} max={k === 'size' ? 72 : 30} value={v} onChange={(e) => set(k, Math.max(1, Number(e.target.value) || 1))} /></div>
          );
        }
        if (typeof v === 'string') {
          const isColor = /color|^bg$|^border$/i.test(k);
          if (isColor) {
            return (
              <div className="pst-field" key={k}><label htmlFor={`f-${k}`}>{LABELS[k] ?? k}</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input type="color" value={/^#[0-9a-f]{6}$/i.test(v) ? v : '#ffffff'} onChange={(e) => set(k, e.target.value)} style={{ width: 44, padding: 2 }} aria-label={LABELS[k] ?? k} />
                  <input id={`f-${k}`} value={v} placeholder="không" onChange={(e) => set(k, e.target.value)} style={{ flex: 1 }} />
                </div></div>
            );
          }
          if (k === 'text' || v.length > 40) return area(k, v, (s) => s);
          return (
            <div className="pst-field" key={k}><label htmlFor={`f-${k}`}>{LABELS[k] ?? k}</label>
              <input id={`f-${k}`} value={v} onChange={(e) => set(k, e.target.value)} /></div>
          );
        }
        if (Array.isArray(v)) {
          if (v.every((x) => typeof x === 'string')) return area(k, (v as string[]).join('\n'), (s) => s.split('\n'));
          if (v.every((x) => Array.isArray(x))) {
            return area(k, (v as string[][]).map((r) => r.join(' | ')).join('\n'), (s) => s.split('\n').map((l) => l.split('|').map((c) => c.trim())));
          }
          const sample = (v[0] ?? {}) as Record<string, unknown>;
          return area(k, (v as Record<string, unknown>[]).map(objLine).join('\n'), (s) => s.split('\n').filter((l) => l.trim()).map((l) => lineObj(l, sample)));
        }
        return null;
      })}
    </>
  );
}
