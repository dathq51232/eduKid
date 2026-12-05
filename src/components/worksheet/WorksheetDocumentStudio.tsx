'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, FileDown, PencilLine, Printer, Check, MousePointer2 } from 'lucide-react';
import { imageKeys, loadImages, type LoadedImage } from '@/lib/plans/images';
import { htmlToDocx, type DocImage } from '@/lib/docx-write';
import { downloadDocx } from '@/lib/doc-download';

type PrintDocument = { html: string; screenCss?: string; filename?: string };
const withSrc = (html: string, imgs: Map<string, LoadedImage>) =>
  html.replace(/data-img="([^"]+)"/g, (m, key: string) => imgs.get(key) ? `${m} src="${imgs.get(key)!.url}"` : m);
const stripBlobSrc = (html: string) => html.replace(/\s+src="blob:[^"]*"/g, '');

export default function WorksheetDocumentStudio({ document, title, onBack, onFreeform, onDocumentChange }: {
  document: PrintDocument;
  title: string;
  onBack: () => void;
  onFreeform: () => void;
  onDocumentChange: (html: string) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const originalHtml = useRef(document.html);
  const [html, setHtml] = useState(document.html);
  const [imgs, setImgs] = useState<Map<string, LoadedImage> | null>(null);
  const [selected, setSelected] = useState<{ id: string; heading: string } | null>(null);
  const selectedRef = useRef<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const editingRef = useRef(false);
  useEffect(() => { editingRef.current = editing; }, [editing]);
  const keys = useMemo(() => imageKeys(html), [html]);
  const screen = document.screenCss
    ? `<style id="studio-screen">${document.screenCss}</style>`
    : '<style id="studio-screen">@media screen{html{background:#e8edf4}body{max-width:21cm;margin:18px auto 40px;background:#fff;box-shadow:0 4px 24px #0f172a22;padding:0 0 12px}img{max-width:100%;height:auto}}</style>';
  const srcDoc = useMemo(() => imgs ? withSrc(html, imgs).replace(/<\/head>/i, `${screen}</head>`) : '', [html, imgs, screen]);

  useEffect(() => {
    let live = true;
    setImgs(null);
    void loadImages(imageKeys(html)).then((loaded) => { if (live) setImgs(loaded); });
    return () => { live = false; };
  }, [html]);

  const capture = useCallback(() => {
    const d = frame.current?.contentDocument;
    if (!d?.body) return;
    d.getElementById('studio-screen')?.remove();
    d.querySelectorAll('[data-ws-exercise]').forEach((el) => {
      el.removeAttribute('contenteditable');
      (el as HTMLElement).style.outline = '';
      (el as HTMLElement).style.outlineOffset = '';
    });
    const body = d.body.cloneNode(true) as HTMLElement;
    const next = html.replace(/<body[^>]*>[\s\S]*<\/body>/i, `<body>${stripBlobSrc(body.innerHTML)}</body>`);
    d.head.insertAdjacentHTML('beforeend', screen);
    setHtml(next);
    onDocumentChange(next);
    setDirty(true);
  }, [html, screen, onDocumentChange]);

  const selectExercise = (id: string, heading: string) => {
    const d = frame.current?.contentDocument;
    if (!d) return;
    d.querySelectorAll<HTMLElement>('[data-ws-exercise]').forEach((el) => {
      el.style.outline = el.dataset.wsExercise === id ? '2px solid #2563eb' : '';
      el.style.outlineOffset = el.dataset.wsExercise === id ? '4px' : '';
      el.contentEditable = el.dataset.wsExercise === id && editingRef.current ? 'true' : 'false';
    });
    selectedRef.current = id;
    setSelected({ id, heading });
  };

  const onFrameLoad = () => {
    const d = frame.current?.contentDocument;
    if (!d) return;
    d.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const section = target?.closest<HTMLElement>('[data-ws-exercise]');
      if (!section) return;
      const id = section.dataset.wsExercise ?? '';
      if (editingRef.current && selectedRef.current === id) return;
      event.preventDefault();
      event.stopPropagation();
      if (editingRef.current) { capture(); editingRef.current = false; setEditing(false); }
      selectExercise(id, section.dataset.wsHeading ?? `Bài ${id}`);
    }, true);
    d.querySelectorAll<HTMLElement>('[data-ws-exercise]').forEach((el) => { el.style.cursor = 'pointer'; });
    const first = d.querySelector<HTMLElement>('[data-ws-exercise]');
    if (first) selectExercise(first.dataset.wsExercise ?? '', first.dataset.wsHeading ?? 'Bài tập');
  };

  const toggleEditing = () => {
    const next = !editing;
    setEditing(next);
    const d = frame.current?.contentDocument;
    d?.querySelectorAll<HTMLElement>('[data-ws-exercise]').forEach((el) => {
      el.contentEditable = next && el.dataset.wsExercise === selected?.id ? 'true' : 'false';
    });
    editingRef.current = next;
    if (!next) capture();
  };

  useEffect(() => {
    const d = frame.current?.contentDocument;
    if (!d) return;
    d.querySelectorAll<HTMLElement>('[data-ws-exercise]').forEach((el) => {
      el.contentEditable = editing && el.dataset.wsExercise === selected?.id ? 'true' : 'false';
    });
  }, [editing, selected]);

  const print = () => {
    const d = frame.current?.contentDocument;
    if (!d) return;
    d.getElementById('studio-screen')?.remove();
    d.querySelectorAll('[data-ws-exercise]').forEach((el) => { (el as HTMLElement).style.outline = ''; });
    frame.current?.contentWindow?.print();
    d.head.insertAdjacentHTML('beforeend', screen);
  };

  const download = async () => {
    if (!imgs) return;
    setBusy(true);
    try {
      const map = new Map<string, DocImage>();
      for (const [key, value] of imgs) map.set(key, value);
      downloadDocx(document.filename || `phieu-${title}`, htmlToDocx(html, map, { title }));
    } finally { setBusy(false); }
  };

  return (
    <div className="pst-shell pst-document-shell">
      <header className="pst-top">
        <button type="button" className="pst-back" onClick={onBack}><ArrowLeft size={16} /> Quay lại lớp</button>
        <strong className="pst-title-in" style={{ display: 'block', padding: '8px 12px' }}>{title}</strong>
        <div className="pst-top-right">
          <button type="button" className="pst-btn" onClick={toggleEditing} disabled={!imgs}><PencilLine size={15} /> {editing ? 'Lưu chỉnh sửa' : 'Sửa bài đang chọn'}</button>
          <button type="button" className="pst-btn" onClick={onFreeform}>Chuyển sang thiết kế tự do</button>
          <button type="button" className="pst-btn" onClick={print} disabled={!imgs}><Printer size={15} /> In / PDF</button>
          <button type="button" className="pst-btn is-primary" onClick={() => void download()} disabled={!imgs || busy}><FileDown size={15} /> Tải Word</button>
        </div>
      </header>
      <div className="pst-document-workspace">
        <aside className="pst-document-inspector">
          <h3><MousePointer2 size={16} /> Chỉnh sửa theo bài</h3>
          <p>Chọn trực tiếp một bài trên tờ phiếu. Bố cục, tranh, bảng và khoảng cách gốc được giữ nguyên.</p>
          <div className="pst-document-selected">
            <small>ĐANG CHỌN</small>
            <b>{selected?.heading ?? 'Chưa chọn bài'}</b>
            {editing && <span>Đang bật sửa nội dung. Bấm “Lưu chỉnh sửa” để cập nhật bản xem trước.</span>}
          </div>
          <p className="pst-document-tip">Mẹo: bấm vào nội dung của bài đang chọn để sửa chữ. Các bài khác và phần trình bày vẫn được giữ nguyên.</p>
          {dirty && <p className="pst-document-saved"><Check size={14} /> Thay đổi đang nằm trong Studio</p>}
          <button type="button" className="pst-btn" onClick={() => {
            const original = originalHtml.current;
            setHtml(original);
            onDocumentChange(original);
            setDirty(false);
            setEditing(false);
            editingRef.current = false;
            selectedRef.current = null;
            setSelected(null);
          }}>Khôi phục bản gốc</button>
        </aside>
        <main className="pst-document-preview">
          {imgs ? <iframe ref={frame} title="Bản in gốc của phiếu" srcDoc={srcDoc} onLoad={onFrameLoad} /> : <div className="pst-document-loading">Đang nạp hình ảnh và dựng trang in gốc…</div>}
        </main>
      </div>
    </div>
  );
}
