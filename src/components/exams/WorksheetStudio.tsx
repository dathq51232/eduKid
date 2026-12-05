'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { PW, PH, WS_THEMES, DEFAULT_QUESTION_DESIGN, type WsDeck, type WsPage, type WsEl, type WsQuestionDesign } from '@/lib/worksheet/types';

function body(e: WsEl): string {
  switch (e.kind) {
    case 'prompt': return e.text;
    case 'text': return e.text;
    case 'header': return e.title + ' ' + (e.sub ?? '');
    case 'mcq': return e.items.map(x => x.opts.join('   ')).join('\n');
    case 'tf_table': return e.rows.join('\n');
    case 'pills': return e.items.join('   ');
    case 'match': return [...e.leftItems.map(x => x.label), ...e.rightItems.map(x => x.label)].join('   ');
    case 'table': return e.cells.map(r => r.join(' | ')).join('\n');
    case 'lines': return '................................................................................';
    case 'fill_cards': return e.items.map(x => x.caption).join('   ');
    case 'train': return e.cars.join(' — ');
    case 'calc_card': return e.lines.join('   ');
    case 'write_circles': return e.groups.map(x => x.badgeText).join('   ');
    case 'odd_one': return e.words.join('   ');
    case 'ribbon': return e.text;
    case 'img': return e.svgKind ? '◇ Hình minh họa' : '';
  }
}

function Preview({ page, index, selectedId, onSelect }: { page: WsPage; index: number; selectedId: string | null; onSelect: (id: string) => void }) {
  const t = WS_THEMES[page.theme];
  return <article style={{ position: 'relative', width: PW, height: PH, boxSizing: 'border-box', padding: 40, background: '#fff', border: '1px solid #cbd5e1', boxShadow: '0 8px 24px #0f172a18', color: '#172033' }}>
    <div style={{ position: 'absolute', inset: 12, border: '3px solid ' + t.frame, borderRadius: 18, pointerEvents: 'none' }} />
    {page.elements.map(e => {
      const prompt = e.kind === 'prompt' ? e : e.questionGroupId ? page.elements.find(x => x.kind === 'prompt' && x.questionGroupId === e.questionGroupId) as Extract<WsEl, {kind:'prompt'}> | undefined : undefined;
      const design = prompt?.design;
      if (e.kind !== 'prompt' && design?.displayType === 'fill-blank') return null;
      if (e.kind !== 'prompt' && design?.displayType === 'matching') return null;
      const selected = selectedId === e.id;
      const isPrompt = e.kind === 'prompt';
      const bg = design?.backgroundImageUrl ? `url("${design.backgroundImageUrl}")` : design?.backgroundColor ?? 'transparent';
      const groupHeight = isPrompt ? Math.max(e.h, ...page.elements.filter(x => x.questionGroupId === e.id).map(x => x.y + x.h - e.y)) : e.h;
      const choiceCards = design?.displayType === 'choice-cards' || design?.displayType === 'picture-choice';
      const style: React.CSSProperties = {
        position: 'absolute', left: e.x, top: e.y, width: e.w, minHeight: groupHeight,
        whiteSpace: 'pre-wrap', lineHeight: 1.45,
        fontSize: e.kind === 'header' ? 23 : e.kind === 'text' ? e.size : 17,
        fontWeight: e.kind === 'header' || e.kind === 'prompt' || (e.kind === 'text' && e.bold) ? 700 : 400,
        color: e.kind === 'prompt' ? (design?.accentColor ?? t.accent) : e.kind === 'text' ? e.color : '#263449',
        textAlign: e.kind === 'header' ? 'center' : e.kind === 'text' ? e.align : 'left',
        border: selected ? '2px dashed #2563eb' : isPrompt && design?.displayType !== 'original' ? `1px solid ${design?.borderColor ?? '#e2e8f0'}` : '1px solid transparent',
        borderRadius: isPrompt && design?.displayType !== 'original' ? 12 : 0,
        background: isPrompt ? bg : choiceCards && e.kind === 'mcq' ? 'transparent' : 'transparent',
        backgroundSize: 'cover', backgroundPosition: 'center',
        padding: isPrompt ? 8 : choiceCards && e.kind === 'mcq' ? 4 : 2,
        cursor: 'pointer', zIndex: selected ? 2 : 1,
        display: 'block',
      };
      return <div key={e.id} role="button" tabIndex={0} onClick={() => onSelect(e.id)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') onSelect(e.id); }} style={style}>
        {isPrompt && design?.illustrationUrl && (design.layout === 'image-top' || design.layout === 'image-left') ? <img src={design.illustrationUrl} alt="Hình minh họa câu hỏi" style={{ display: 'block', objectFit: 'contain', width: design.imageSize === 'small' ? 64 : design.imageSize === 'large' ? 150 : 100, maxHeight: design.imageSize === 'large' ? 110 : 76, margin: design.layout === 'image-left' ? '0 10px 5px 0' : '0 auto 5px', float: design.layout === 'image-left' ? 'left' : 'none' }} /> : null}
        {isPrompt ? '✦ ' + e.num + '. ' : ''}
        {isPrompt && design?.displayType === 'fill-blank' ? <span>{e.text.replace(/[?？]?$/, '')}　……………………</span> : isPrompt && design?.displayType === 'matching' ? <span style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 10 }}>{(e.questionSnapshot?.left ?? []).map((left, i) => <span key={i} style={{ display: 'contents' }}><span style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 7 }}>{left}</span><span style={{ padding: 8, border: '1px dashed #94a3b8', borderRadius: 7 }}>{e.questionSnapshot?.options?.[i] ?? 'Nối'}</span></span>)}</span> : isPrompt && design?.displayType === 'true-false' ? <span style={{ display: 'grid', gap: 6, marginTop: 8 }}>{(e.questionSnapshot?.statements ?? [e.text]).map((statement, i) => <span key={i} style={{ border: '1px solid #cbd5e1', padding: 7, borderRadius: 7 }}>{statement}　□ Đ　□ S</span>)}</span> : e.kind === 'mcq' && choiceCards ? <span style={{ display: 'grid', gridTemplateColumns: design?.displayType === 'picture-choice' ? 'repeat(2,minmax(0,1fr))' : 'repeat(4,minmax(0,1fr))', gap: 7 }}>{e.items.flatMap(item => item.opts).map((option, i) => <span key={i} style={{ display: 'block', padding: '7px 5px', textAlign: 'center', border: `1px solid ${design?.borderColor ?? '#cbd5e1'}`, borderRadius: 9, background: design?.displayType === 'picture-choice' ? '#fff' : '#f8fafc', color: '#263449' }}>{option}</span>)}</span> : e.kind === 'mcq' && design?.displayType === 'ordering' ? <span>{e.items.flatMap(item => item.opts).map((option, i) => <span key={i} style={{ display: 'inline-block', margin: 4, padding: 8, border: '1px dashed #94a3b8', borderRadius: 8 }}>☐ {option}</span>)}</span> : body(e)}
        {isPrompt && e.questionSource ? <small style={{ fontSize: 10, color: '#64748b' }}> · câu gốc đã liên kết</small> : null}
      </div>;
    })}
    <small style={{ position: 'absolute', right: 24, bottom: 18, color: '#94a3b8' }}>Trang {index + 1}</small>
  </article>;
}

export default function WorksheetStudio({ deckId, classId, initial }: { deckId: string; classId: string; initial: WsDeck }) {
  const router = useRouter(), db = useMemo(() => createClient(), []);
  const [deck, setDeck] = useState(initial), [active, setActive] = useState(0), [status, setStatus] = useState('Đã lưu'), [selectedId, setSelectedId] = useState<string | null>(null);
  const page = deck.pages[Math.min(active, deck.pages.length - 1)];
  const selected = page?.elements.find(e => e.id === selectedId) ?? null;

  useEffect(() => {
    if (deck === initial) return;
    setStatus('Đang lưu…');
    const timer = setTimeout(async () => {
      const { error } = await db.from('slide_decks').update({ title: deck.title.slice(0, 120) || 'Phiếu bài tập', grade: deck.library?.grade ?? 1, data: { ...deck, studioType: 'worksheet' } }).eq('id', deckId).eq('class_id', classId).select('id').single();
      setStatus(error ? 'Lỗi lưu — hãy thử lại' : 'Đã lưu');
    }, 650);
    return () => clearTimeout(timer);
  }, [deck, initial, db, deckId, classId]);

  const updateElement = (id: string, patch: Record<string, unknown>) => setDeck(d => ({
    ...d, updatedAt: new Date().toISOString(),
    pages: d.pages.map((p, pi) => pi !== active ? p : ({ ...p, elements: p.elements.map(e => {
      if (e.id !== id) return e;
      return { ...e, ...patch } as WsEl;
    }) })),
  }));
  const theme = (v: WsPage['theme']) => setDeck(d => ({ ...d, pages: d.pages.map((p, i) => i === active ? { ...p, theme: v } : p), updatedAt: new Date().toISOString() }));
  const editText = (value: string) => {
    if (!selected) return;
    if (selected.kind === 'prompt' || selected.kind === 'text' || selected.kind === 'ribbon') updateElement(selected.id, { text: value } as Partial<WsEl>);
    else if (selected.kind === 'header') updateElement(selected.id, { title: value } as Partial<WsEl>);
    else if (selected.kind === 'tf_table') updateElement(selected.id, { rows: value.split('\n') } as Partial<WsEl>);
    else if (selected.kind === 'pills') updateElement(selected.id, { items: value.split('\n') } as Partial<WsEl>);
    else if (selected.kind === 'mcq') {
      const opts = value.split('\n');
      const items = selected.items.map((item, i) => i === 0 ? { ...item, opts } : item);
      setDeck(d => ({ ...d, updatedAt: new Date().toISOString(), pages: d.pages.map((p, pi) => pi !== active ? p : ({ ...p, elements: p.elements.map(e => e.id === selected.id && e.kind === 'mcq' ? { ...e, items } : e) })) }));
    }
  };
  const editable = selected && ['prompt', 'text', 'header', 'ribbon', 'tf_table', 'pills', 'mcq'].includes(selected.kind);
  const value = !selected ? '' : selected.kind === 'prompt' || selected.kind === 'text' || selected.kind === 'ribbon' ? selected.text
    : selected.kind === 'header' ? selected.title
    : selected.kind === 'tf_table' ? selected.rows.join('\n')
    : selected.kind === 'pills' ? selected.items.join('\n')
    : selected.kind === 'mcq' ? selected.items[0]?.opts.join('\n') ?? '' : '';
  const answerValue = selected?.kind === 'prompt' ? JSON.stringify(selected.answerOverride ?? selected.questionSnapshot?.answer ?? {}, null, 2) : '';
  const updateAnswer = (raw: string) => {
    if (!selected || selected.kind !== 'prompt') return;
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      updateElement(selected.id, { answerOverride: parsed });
    } catch { /* chỉ lưu JSON hợp lệ */ }
  };

  return <main style={{ minHeight: '100vh', background: '#f1f5f9', color: '#0f172a' }}>
    <header style={{ position: 'sticky', top: 0, zIndex: 3, background: '#fff', borderBottom: '1px solid #e2e8f0', padding: 12, display: 'flex', gap: 12, alignItems: 'center' }}>
      <button type="button" onClick={() => router.back()}>← Quay lại</button>
      <input aria-label="Tên phiếu" value={deck.title} onChange={e => setDeck(d => ({ ...d, title: e.target.value, updatedAt: new Date().toISOString() }))} style={{ flex: 1, fontSize: 18, fontWeight: 700, border: 0 }} />
      <span style={{ fontSize: 12, color: '#64748b' }}>{status}</span>
    </header>
    <div style={{ display: 'flex', gap: 18, padding: 18, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <aside style={{ width: 280, maxWidth: '100%', background: '#fff', padding: 16, borderRadius: 12, border: '1px solid #e2e8f0' }}>
        <b>Chỉnh sửa nội dung &amp; thiết kế</b>
        <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>Chọn trực tiếp một thành phần trên trang để sửa. Bản chụp và mã câu hỏi gốc vẫn được giữ; thay đổi ở đây chỉ tác động đến tài liệu Studio.</p>
        <label style={{ display: 'block', fontSize: 13, margin: '12px 0 6px' }}>Chủ đề trang</label>
        <select value={page?.theme ?? 'green'} onChange={e => theme(e.target.value as WsPage['theme'])} style={{ width: '100%', padding: 8 }}>{Object.entries(WS_THEMES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        {selected && <section style={{ marginTop: 16, borderTop: '1px solid #e2e8f0', paddingTop: 12 }}>
          <b>Thành phần: {selected.kind}</b>
          {editable ? <label style={{ display: 'block', fontSize: 13, marginTop: 8 }}>Nội dung
            <textarea value={value} onChange={e => editText(e.target.value)} rows={7} style={{ display: 'block', width: '100%', marginTop: 6, padding: 8, resize: 'vertical' }} />
            <small style={{ color: '#64748b' }}>{selected.kind === 'mcq' ? 'Mỗi phương án một dòng. Các lựa chọn được lưu vào nội dung Studio.' : 'Nội dung hiển thị trên phiếu.'}</small>
          </label> : <p style={{ fontSize: 12, color: '#64748b' }}>Thành phần này hiện có thể chọn và giữ nguyên bố cục; chỉnh sửa trường chuyên biệt sẽ được bổ sung tiếp.</p>}
          {selected.kind === 'prompt' && (() => {
            const design: WsQuestionDesign = { ...DEFAULT_QUESTION_DESIGN, ...selected.design };
            const patchDesign = (patch: Partial<WsQuestionDesign>) => updateElement(selected.id, { design: { ...design, ...patch } });
            const field: React.CSSProperties = { display: 'block', width: '100%', padding: 8, marginTop: 5, border: '1px solid #cbd5e1', borderRadius: 7, background: '#fff' };
            const label: React.CSSProperties = { display: 'block', fontSize: 12, marginTop: 10, fontWeight: 600 };
            return <section style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #e2e8f0' }}>
              <b>Thiết kế riêng câu {selected.num}</b>
              <label style={label}>Dạng hiển thị
                <select value={design.displayType} onChange={e => patchDesign({ displayType: e.target.value as WsQuestionDesign['displayType'] })} style={field}>
                  <option value="original">Giữ dạng câu gốc</option><option value="choice-cards">Thẻ đáp án màu</option><option value="picture-choice">Chọn đáp án bằng hình</option><option value="fill-blank">Điền vào chỗ trống</option><option value="matching">Nối hai cột</option><option value="true-false">Đúng / sai</option><option value="ordering">Sắp xếp thứ tự</option>
                </select>
              </label>
              <label style={label}>Bố cục câu
                <select value={design.layout} onChange={e => patchDesign({ layout: e.target.value as WsQuestionDesign['layout'] })} style={field}>
                  <option value="stack">Nội dung xếp dọc</option><option value="image-top">Hình trên – câu dưới</option><option value="image-left">Hình trái – nội dung phải</option><option value="compact">Gọn, tiết kiệm diện tích</option>
                </select>
              </label>
              <label style={label}>URL hình minh họa
                <input value={design.illustrationUrl ?? ''} onChange={e => patchDesign({ illustrationUrl: e.target.value })} placeholder="https://.../hinh-minh-hoa.png" style={field}/>
              </label>
              <label style={label}>URL hình nền riêng của câu
                <input value={design.backgroundImageUrl ?? ''} onChange={e => patchDesign({ backgroundImageUrl: e.target.value })} placeholder="https://.../nen-cau.png" style={field}/>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <label style={label}>Màu nền
                  <input type="color" value={design.backgroundColor} onChange={e => patchDesign({ backgroundColor: e.target.value })} style={{ ...field, height: 38, padding: 3 }}/>
                </label>
                <label style={label}>Màu viền
                  <input type="color" value={design.borderColor} onChange={e => patchDesign({ borderColor: e.target.value })} style={{ ...field, height: 38, padding: 3 }}/>
                </label>
                <label style={label}>Màu nhấn
                  <input type="color" value={design.accentColor} onChange={e => patchDesign({ accentColor: e.target.value })} style={{ ...field, height: 38, padding: 3 }}/>
                </label>
                <label style={label}>Cỡ hình
                  <select value={design.imageSize} onChange={e => patchDesign({ imageSize: e.target.value as WsQuestionDesign['imageSize'] })} style={field}><option value="small">Nhỏ</option><option value="medium">Vừa</option><option value="large">Lớn</option></select>
                </label>
              </div>
              <button type="button" onClick={() => updateElement(selected.id, { design: DEFAULT_QUESTION_DESIGN })} style={{ marginTop: 10, padding: 8, border: '1px solid #cbd5e1', borderRadius: 7, background: '#fff' }}>Đặt lại thiết kế câu</button>
            </section>;
          })()}
          {selected.kind === 'prompt' && <label style={{ display: 'block', fontSize: 13, marginTop: 10 }}>Đáp án (JSON)
            <textarea key={selected.id + ':answer'} defaultValue={answerValue} onBlur={e => updateAnswer(e.target.value)} rows={5} style={{ display: 'block', width: '100%', marginTop: 6, padding: 8, resize: 'vertical', fontFamily: 'monospace', fontSize: 11 }} />
            <small style={{ color: '#64748b' }}>Đáp án ghi đè chỉ áp dụng cho phiếu này; bản đáp án gốc vẫn được giữ.</small>
          </label>}
          {selected.kind === 'prompt' && selected.questionSource && <p style={{ fontSize: 11, color: '#64748b' }}>Nguồn: {selected.questionSource.provider} · {selected.questionSource.questionId}</p>}
        </section>}
        <button type="button" onClick={() => window.print()} style={{ width: '100%', padding: 10, marginTop: 14, background: '#2563eb', color: '#fff', border: 0, borderRadius: 8 }}>In / Lưu PDF</button>
        <button type="button" onClick={async () => { const { data, error } = await db.from('slide_decks').select('data').eq('id', deckId).eq('class_id', classId).single(); if (error) { setStatus('Không tải được dữ liệu'); return; } const saved = data?.data as WsDeck & { studioType?: string }; if (saved?.studioType === 'worksheet' && Array.isArray(saved.pages)) { setDeck(saved); setActive(0); setSelectedId(null); setStatus('Đã tải bản lưu'); } }} style={{ width: '100%', padding: 10, marginTop: 8 }}>Mở lại bản đã lưu</button>
      </aside>
      <section style={{ flex: 1, minWidth: 280, overflowX: 'auto' }}>
        <nav style={{ display: 'flex', gap: 8, marginBottom: 12 }}>{deck.pages.map((p, i) => <button type="button" key={p.id} onClick={() => { setActive(i); setSelectedId(null); }} style={{ padding: 8, border: i === active ? '2px solid #2563eb' : '1px solid #cbd5e1', background: '#fff', borderRadius: 8 }}>Trang {i + 1}</button>)}</nav>
        {page && <div style={{ width: PW, maxWidth: '100%', margin: 'auto', overflowX: 'auto' }}><Preview page={page} index={active} selectedId={selectedId} onSelect={setSelectedId} /></div>}
        <p style={{ textAlign: 'center', fontSize: 12, color: '#64748b' }}>{deck.pages.length} trang · {deck.pages.reduce((n, p) => n + p.elements.filter(e => e.kind === 'prompt').length, 0)} câu hỏi · Khổ A4 ({PW} × {PH})</p>
      </section>
    </div>
    <style>{'@media print{header,aside,nav,p{display:none!important}main{background:white!important}article{break-after:page;box-shadow:none!important}button{border-color:transparent!important}}'}</style>
  </main>;
}
