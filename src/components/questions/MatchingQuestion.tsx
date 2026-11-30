'use client';

import EmojiText from '@/components/EmojiText';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { shuffle } from '@/lib/shuffle';
import type { AnswerValue, Question } from '@/lib/types';
import IllustrationIcon from '@/components/IllustrationIcon';
import { illustrationIconSrc } from '@/lib/illustration-icons';
import '@/styles/match.css';
import '@/styles/question.css';
import '@/styles/drag.css';

type Props = {
  question: Question;
  answer: AnswerValue;
  onAnswerChange: (value: AnswerValue) => void;
  isSubmitted: boolean;
  isCorrect: boolean;
};

type Pt = { x: number; y: number };
type Geo = { w: number; h: number; L: Record<string, Pt>; R: Record<string, Pt> };
type Drag = { side: 'L' | 'R'; key: string; sx: number; sy: number; moved: boolean };

const COLORS = ['#2f6fed', '#e2483d', '#1f9d6b', '#d99a12', '#8a4fd8', '#0f8fa8', '#c2457a', '#5b6b84'];

/** Đường cong chữ S nối mép phải ô trái với mép trái ô phải: hai điểm điều khiển nằm ngang nên các dây song song, ít cắt nhau */
function curve(a: Pt, b: Pt) {
  const dx = Math.max(28, Math.abs(b.x - a.x) * 0.5);
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${(a.x + dx).toFixed(1)} ${a.y.toFixed(1)} ${(b.x - dx).toFixed(1)} ${b.y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

// Ghép cặp: KÉO từ một ô sang ô bên kia (chuột hoặc ngón tay) — dây nối cong đi theo tay em.
// Vẫn chạm được: chạm ô trái rồi chạm ô phải. Kéo dây của cặp đã nối ra chỗ trống để bỏ nối.
// Hiệu năng: dây đang kéo cập nhật thẳng vào phần tử SVG (không setState mỗi khung hình).
export default function MatchingQuestion({ question, answer, onAnswerChange, isSubmitted, isCorrect }: Props) {
  const pairs = useMemo(() => (answer && typeof answer === 'object' && !Array.isArray(answer) ? answer : {}) as Record<string, string>, [answer]);
  const [activeLeft, setActiveLeft] = useState<string | null>(null);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [dragging, setDragging] = useState<Drag | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const tempRef = useRef<SVGPathElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const skipClick = useRef(false);
  // ref đọc geo mới nhất trong lúc kéo (listener gắn một lần lúc bấm xuống)
  const geoRef = useRef<Geo | null>(null);
  const lefts = useMemo(() => question.leftItems ?? [], [question.leftItems]);
  const rights = useMemo(() => shuffle(question.options, `${question.id}-r`), [question.id, question.options]);

  const colorOf = (left: string) => COLORS[lefts.indexOf(left) % COLORS.length];
  const leftOfRight = (right: string) => Object.keys(pairs).find((l) => pairs[l] === right);

  // đo vị trí các điểm neo (mép trong của mỗi ô) theo khung bảng
  const measure = useCallback(() => {
    const b = boardRef.current;
    if (!b) return;
    const br = b.getBoundingClientRect();
    const L: Record<string, Pt> = {};
    const R: Record<string, Pt> = {};
    b.querySelectorAll<HTMLElement>('[data-left]').forEach((el) => {
      const r = el.getBoundingClientRect();
      L[el.dataset.left!] = { x: r.right - br.left, y: r.top + r.height / 2 - br.top };
    });
    b.querySelectorAll<HTMLElement>('[data-right]').forEach((el) => {
      const r = el.getBoundingClientRect();
      R[el.dataset.right!] = { x: r.left - br.left, y: r.top + r.height / 2 - br.top };
    });
    const g = { w: br.width, h: br.height, L, R };
    geoRef.current = g;
    setGeo(g);
  }, []);

  useLayoutEffect(() => {
    measure();
    const b = boardRef.current;
    if (!b || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(b);
    return () => ro.disconnect();
  }, [measure, lefts, rights, pairs]);

  const link = (left: string, right: string) => {
    const next = { ...pairs };
    const owner = leftOfRight(right);
    if (owner) delete next[owner];
    next[left] = right;
    onAnswerChange(next);
    setActiveLeft(null);
  };
  const unlink = (left: string) => {
    const next = { ...pairs };
    delete next[left];
    onAnswerChange(Object.keys(next).length ? next : null);
  };

  const pickLeft = (left: string) => {
    if (isSubmitted || skipClick.current) return;
    if (pairs[left]) {
      unlink(left);
      setActiveLeft(left);
      return;
    }
    setActiveLeft(activeLeft === left ? null : left);
  };
  const pickRight = (right: string) => {
    if (isSubmitted || skipClick.current || !activeLeft) return;
    link(activeLeft, right);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>, side: 'L' | 'R', key: string) => {
    if (isSubmitted || e.button > 0) return;
    skipClick.current = false;
    dragRef.current = { side, key, sx: e.clientX, sy: e.clientY, moved: false };

    const onMove = (ev: PointerEvent) => {
      const d = dragRef.current;
      const b = boardRef.current;
      if (!d || !b) return;
      if (!d.moved) {
        if (Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < 8) return;
        d.moved = true;
        setDragging({ ...d });
      }
      const br = b.getBoundingClientRect();
      const p = { x: ev.clientX - br.left, y: ev.clientY - br.top };
      const g = geoRef.current;
      const anchor = g && (d.side === 'L' ? g.L[d.key] : g.R[d.key]);
      if (anchor && tempRef.current) tempRef.current.setAttribute('d', d.side === 'L' ? curve(anchor, p) : curve(p, anchor));
      // tô sáng ô đích dưới tay
      b.querySelectorAll('.is-drop').forEach((el) => el.classList.remove('is-drop'));
      const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(d.side === 'L' ? '[data-right]' : '[data-left]');
      if (hit && b.contains(hit)) hit.classList.add('is-drop');
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      const d = dragRef.current;
      dragRef.current = null;
      boardRef.current?.querySelectorAll('.is-drop').forEach((el) => el.classList.remove('is-drop'));
      if (!d || !d.moved) return; // chạm (không kéo): để onClick xử lý
      skipClick.current = true; // bỏ cú click đi kèm sau khi thả
      window.setTimeout(() => { skipClick.current = false; }, 0);
      setDragging(null);
      const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>(d.side === 'L' ? '[data-right]' : '[data-left]');
      if (hit && boardRef.current?.contains(hit)) {
        if (d.side === 'L') link(d.key, hit.dataset.right!);
        else link(hit.dataset.left!, d.key);
      } else if (d.side === 'L' && pairs[d.key]) unlink(d.key); // kéo dây ra chỗ trống: bỏ nối
      else if (d.side === 'R') { const owner = leftOfRight(d.key); if (owner) unlink(owner); }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };


  const state = isSubmitted ? (isCorrect ? ' is-right' : ' is-wrong') : '';
  const draggingColor = dragging ? colorOf(dragging.side === 'L' ? dragging.key : leftOfRight(dragging.key) ?? lefts[0]) : '#2f6fed';

  return (
    <>
      <p className="question-hint">Kéo từ một ô sang ô bên kia để nối (hoặc chạm ô trái rồi chạm ô phải). Đã nối {Object.keys(pairs).length}/{lefts.length}.</p>
      <div ref={boardRef} className={`match-board dnd-match${state}${dragging ? ' is-dragging' : ''}`}>
        {geo && (
          <svg className="dnd-wires" viewBox={`0 0 ${geo.w} ${geo.h}`} width={geo.w} height={geo.h} aria-hidden="true">
            {Object.entries(pairs).map(([l, r]) => {
              const a = geo.L[l];
              const b = geo.R[r];
              if (!a || !b || (dragging && dragging.side === 'L' && dragging.key === l)) return null;
              const c = colorOf(l);
              return (
                <g key={l}>
                  <path d={curve(a, b)} stroke="#fff" strokeWidth={9} fill="none" strokeLinecap="round" />
                  <path d={curve(a, b)} stroke={c} strokeWidth={5} fill="none" strokeLinecap="round" />
                  <circle cx={a.x} cy={a.y} r={7} fill={c} stroke="#fff" strokeWidth={2} />
                  <circle cx={b.x} cy={b.y} r={7} fill={c} stroke="#fff" strokeWidth={2} />
                </g>
              );
            })}
            {dragging && <path ref={tempRef} stroke={draggingColor} strokeWidth={5} strokeDasharray="10 8" fill="none" strokeLinecap="round" />}
          </svg>
        )}
        <ul className="match-col" aria-label="Cột trái">
          {lefts.map((left) => {
            const paired = Boolean(pairs[left]);
            return (
              <li key={left}>
                <button
                  type="button"
                  data-left={left}
                  className={`match-cell dnd-cell${activeLeft === left ? ' is-active' : ''}${paired ? ' is-paired' : ''}`}
                  style={paired ? { borderColor: colorOf(left) } : undefined}
                  aria-pressed={activeLeft === left}
                  aria-label={paired ? `${left}, đã nối với ${pairs[left]}` : left}
                  disabled={isSubmitted}
                  onPointerDown={(e) => onPointerDown(e, 'L', left)}
                  onClick={() => pickLeft(left)}
                >
                  {/* có hình minh hoạ thì hiện hình; không có thì hiện chữ */}
                  {illustrationIconSrc(left) ? <IllustrationIcon value={left} alt={left} className="match-illustration" /> : <span className="match-text"><EmojiText text={left} /></span>}
                  <i className="dnd-dot is-r" aria-hidden="true" style={paired ? { background: colorOf(left) } : undefined} />
                </button>
              </li>
            );
          })}
        </ul>
        <ul className="match-col" aria-label="Cột phải">
          {rights.map((right) => {
            const owner = leftOfRight(right);
            return (
              <li key={right}>
                <button
                  type="button"
                  data-right={right}
                  className={`match-cell dnd-cell${owner ? ' is-paired' : ''}`}
                  style={owner ? { borderColor: colorOf(owner) } : undefined}
                  aria-label={owner ? `${right}, đã nối với ${owner}` : right}
                  disabled={isSubmitted}
                  onPointerDown={(e) => onPointerDown(e, 'R', right)}
                  onClick={() => pickRight(right)}
                >
                  <EmojiText text={right} />
                  <i className="dnd-dot is-l" aria-hidden="true" style={owner ? { background: colorOf(owner) } : undefined} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
