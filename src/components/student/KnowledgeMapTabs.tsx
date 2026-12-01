'use client';
// Bản đồ kiến thức trên Trang của em, có thanh chọn khối (Toán 1–5).
// Mặc định là khối của lớp em (hoặc ?khoi=N); em học bài khối khác thì bấm sang khối đó để xem bản đồ tương ứng.
// Tiến độ từng khối do máy chủ tính sẵn (src/app/hoc-sinh/page.tsx) — đổi khối không phải tải lại trang.
import { useState } from 'react';
import KnowledgeMap from './KnowledgeMap';
import type { MapState } from './knowledge-map-types';
import '@/styles/bdi.css';

export type GradeMap = { grade: number; title: string; state: MapState; hrefs?: Record<string, string>; lit: number };

export default function KnowledgeMapTabs({ maps, initial }: { maps: GradeMap[]; initial: number }) {
  const [grade, setGrade] = useState(maps.some((m) => m.grade === initial) ? initial : maps[0]?.grade);
  const cur = maps.find((m) => m.grade === grade);
  if (!cur) return null;
  return (
    <>
      {maps.length > 1 && (
        <div className="bdi-grades" role="tablist" aria-label="Chọn khối của bản đồ">
          {maps.map((m) => (
            <button key={m.grade} type="button" role="tab" aria-selected={m.grade === grade}
              className={m.grade === grade ? 'is-on' : undefined} onClick={() => setGrade(m.grade)}>
              Lớp {m.grade}{m.lit > 0 && <small aria-label={`${m.lit} mắt xích sáng`}>{m.lit}</small>}
            </button>
          ))}
        </div>
      )}
      <KnowledgeMap key={cur.grade} grade={cur.grade} state={cur.state} hrefs={cur.hrefs} compact />
    </>
  );
}
