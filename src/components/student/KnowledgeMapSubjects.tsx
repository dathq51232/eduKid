'use client';
/* eslint-disable @next/next/no-img-element -- icon 3D có sẵn trong public, kích thước cố định */
// Bản đồ kiến thức có thanh chọn môn (Toán · Tiếng Việt · Tiếng Anh) — mỗi môn mở bản đồ đúng khối của em.
// Bản đồ + tiến độ từng môn do máy chủ dựng sẵn (src/app/hoc-sinh/page.tsx, trang demo); đổi môn không tải lại trang.
import { useState } from 'react';
import KnowledgeMap from './KnowledgeMap';
import type { MapDef, MapState, MapSubject } from './knowledge-map-types';
import '@/styles/bdi.css';

export type SubjectMap = { subject: MapSubject; def: MapDef; state: MapState; hrefs?: Record<string, string> };

const TABS: Record<MapSubject, { label: string; icon: string }> = {
  toan: { label: 'Toán', icon: 'abacus' },
  'tieng-viet': { label: 'Tiếng Việt', icon: 'open-book' },
  'tieng-anh': { label: 'Tiếng Anh', icon: 'blue-book' },
};

export default function KnowledgeMapSubjects({ maps, compact }: { maps: SubjectMap[]; compact?: boolean }) {
  const [subject, setSubject] = useState<MapSubject>(maps[0]?.subject ?? 'toan');
  const cur = maps.find((m) => m.subject === subject) ?? maps[0];
  if (!cur) return null;
  return (
    <>
      {maps.length > 1 && (
        <div className={`bdi-subjects${compact ? ' is-dark' : ''}`} role="tablist" aria-label="Chọn môn của bản đồ">
          {maps.map((m) => {
            const lit = Object.values(m.state).filter((s) => s.level >= 3).length;
            return (
              <button key={m.subject} type="button" role="tab" aria-selected={m.subject === cur.subject}
                className={m.subject === cur.subject ? 'is-on' : undefined} onClick={() => setSubject(m.subject)}>
                <img src={`/emoji/f3d/${TABS[m.subject].icon}.webp`} alt="" />
                {TABS[m.subject].label}
                {lit > 0 && <small aria-label={`${lit} mắt xích sáng`}>{lit}</small>}
              </button>
            );
          })}
        </div>
      )}
      <KnowledgeMap key={cur.subject} def={cur.def} state={cur.state} hrefs={cur.hrefs} compact={compact} />
    </>
  );
}
