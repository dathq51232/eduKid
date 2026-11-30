'use client';

import EmojiText from '@/components/EmojiText';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';
import { shuffle } from '@/lib/shuffle';
import type { AnswerValue, Question } from '@/lib/types';
import '@/styles/question.css';
import '@/styles/drag.css';

type Props = {
  question: Question;
  answer: AnswerValue;
  onAnswerChange: (value: AnswerValue) => void;
  isSubmitted: boolean;
  isCorrect: boolean;
};

type DragState = { key: string; grabDy: number; lastY: number; order: string[]; start: string[] };

// Sắp xếp bằng KÉO THẢ: giữ chuột / ngón tay vào thẻ rồi kéo lên, xuống; các thẻ khác tự nhường chỗ.
// Bàn phím: chọn thẻ (Tab) rồi bấm mũi tên lên / xuống.
// Hiệu năng: thẻ đang kéo đi theo con trỏ bằng transform đặt thẳng vào phần tử (không setState mỗi khung hình);
// chỉ cập nhật state khi thứ tự thật sự đổi.
export default function OrderingQuestion({ question, answer, onAnswerChange, isSubmitted, isCorrect }: Props) {
  const items = Array.isArray(answer) ? answer : [];
  const listRef = useRef<HTMLOListElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const [live, setLive] = useState<string[] | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const shown = live ?? items;

  useEffect(() => {
    if (!Array.isArray(answer)) onAnswerChange(shuffle(question.options, question.id));
  }, [answer, onAnswerChange, question.id, question.options]);

  const itemEl = (key: string) => listRef.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`) ?? null;
  // thẻ đang kéo: bù vị trí sau khi thứ tự đổi (thẻ đã nhảy sang ô mới trong bố cục)
  const follow = () => {
    const d = dragRef.current;
    const el = d && itemEl(d.key);
    if (d && el) el.style.transform = `translateY(${d.lastY - d.grabDy - el.offsetTop}px)`;
  };
  useLayoutEffect(follow, [live]);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || isSubmitted) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onAnswerChange(next);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLLIElement>, key: string) => {
    if (isSubmitted || e.button > 0 || !listRef.current) return;
    e.preventDefault();
    const li = e.currentTarget;
    const y = e.clientY - listRef.current.getBoundingClientRect().top;
    dragRef.current = { key, grabDy: y - li.offsetTop, lastY: y, order: [...items], start: [...items] };
    setDragKey(key);
    setLive([...items]);

    const onMove = (ev: PointerEvent) => {
      const d = dragRef.current;
      const list = listRef.current;
      if (!d || !list) return;
      d.lastY = ev.clientY - list.getBoundingClientRect().top;
      const me = itemEl(d.key);
      if (!me) return;
      // tâm thẻ đang kéo vượt qua tâm thẻ nào thì thẻ đó nhường chỗ
      const center = d.lastY - d.grabDy + me.offsetHeight / 2;
      let idx = 0;
      for (const el of Array.from(list.children) as HTMLElement[]) {
        if (el === me) continue;
        if (center > el.offsetTop + el.offsetHeight / 2) idx++;
      }
      const cur = d.order.indexOf(d.key);
      if (idx !== cur) {
        const o = [...d.order];
        o.splice(cur, 1);
        o.splice(idx, 0, d.key);
        d.order = o;
        setLive(o);
      } else follow();
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      const d = dragRef.current;
      dragRef.current = null;
      const el = d && itemEl(d.key);
      if (el) el.style.transform = '';
      setDragKey(null);
      setLive(null);
      if (d && d.order.join('\u0000') !== d.start.join('\u0000')) onAnswerChange(d.order);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const state = isSubmitted ? (isCorrect ? ' is-right' : ' is-wrong') : '';

  return (
    <>
      <p className="question-hint">Giữ và kéo từng thẻ lên, xuống để xếp cho đúng thứ tự.</p>
      <ol ref={listRef} className={`order-list dnd-list${state}${dragKey ? ' is-dragging' : ''}`}>
        {shown.map((item, index) => (
          <li
            key={item}
            data-key={item}
            className={`order-item dnd-item${dragKey === item ? ' is-lifted' : ''}`}
            tabIndex={isSubmitted ? -1 : 0}
            aria-label={`Thẻ ${index + 1}: ${item}. Dùng mũi tên lên, xuống để đổi chỗ.`}
            onPointerDown={(e) => onPointerDown(e, item)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp') { e.preventDefault(); move(index, index - 1); }
              if (e.key === 'ArrowDown') { e.preventDefault(); move(index, index + 1); }
            }}
          >
            <span className="order-no" aria-hidden="true">{index + 1}</span>
            <span className="order-text"><EmojiText text={item} /></span>
            {!isSubmitted && <GripVertical className="dnd-grip" aria-hidden="true" />}
          </li>
        ))}
      </ol>
    </>
  );
}
