'use client';

import SlideView, { SlideFrame } from '@/components/deck/SlideView';
import type { Slide } from '@/lib/deck/types';

export default function Grid({ title, slides }: { title: string; slides: Slide[] }) {
  return <main style={{ padding: 24, background: '#eceae4', minHeight: '100vh' }}>
    <h1 style={{ margin: '0 0 16px', fontSize: 22 }}>{title}</h1>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 16 }}>
      {slides.map((s, i) => <figure key={s.id} style={{ margin: 0 }}>
        <SlideFrame>{(k) => <SlideView slide={s} mode="thumb" scale={k} />}</SlideFrame>
        <figcaption style={{ fontSize: 13, marginTop: 4 }}>{i + 1}. {s.phase ?? ''}</figcaption>
      </figure>)}
    </div>
  </main>;
}
