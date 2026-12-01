'use client';
// Demo "Bản đồ kiến thức" (tiến độ mẫu) cho trang /demo-hoc-sinh?lop=bando (thêm &khoi=1…5 để xem khối khác).
// Bản đồ các môn do máy chủ dựng sẵn (src/app/demo-hoc-sinh/page.tsx) rồi truyền vào.
import { useEffect, useState } from 'react';
import KnowledgeMapSubjects from './KnowledgeMapSubjects';
import { DEMO_STATE } from './knowledge-map-toan4';
import type { MapDef, MapState, MapSubject } from './knowledge-map-types';

export type DemoMaps = Record<number, { subject: MapSubject; def: MapDef }[]>;

/** tiến độ mẫu cho bản đồ chưa có bộ mẫu riêng: vài trạm sáng, một trạm cần ôn, một trạm đang học */
function sampleState(def: MapDef): MapState {
  const levels = [5, 4, 3, 2, 3, 1, 4, 2];
  return Object.fromEntries(def.nodes.map((n, i) => [n.id, { level: i < levels.length ? levels[i] : 0, weak: i === 3, current: i === 5 }]));
}

export default function KnowledgeMapDemo({ maps }: { maps: DemoMaps }) {
  const [grade, setGrade] = useState(4);
  useEffect(() => {
    const k = Number(new URLSearchParams(location.search).get('khoi'));
    if (maps[k]) setGrade(k);
  }, [maps]);
  const list = (maps[grade] ?? []).map((m) => ({ ...m, state: m.subject === 'toan' && grade === 4 ? DEMO_STATE : sampleState(m.def) }));
  return <KnowledgeMapSubjects key={grade} maps={list} />;
}
