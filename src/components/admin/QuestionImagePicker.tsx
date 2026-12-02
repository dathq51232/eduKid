'use client';

// Chọn ảnh cho câu hỏi (Tổ chuyên môn › Soạn câu — migration 0093):
//   1) Thư viện hình 3D có sẵn của app (gõ tên tiếng Việt) — không tốn gì, ưu tiên dùng;
//   2) Tải ảnh lên kho "hinh-cau-hoi" — trình duyệt nén sang webp ≤ 640 px, ≤ 300 KB. Không dùng ảnh học sinh thật.
// Bắt buộc có mô tả ảnh (đọc cho em khiếm thị, hiện khi ảnh lỗi).
import { useMemo, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import Figure from '@/components/Figure';
import { createClient } from '@/lib/supabase/client';
import { F3D_VI, f3dSrc } from '@/lib/deck/f3d-catalog';
import { QUESTION_IMAGE_BUCKET, safeImageSrc, type Figure as FigureData } from '@/lib/figures';
import '@/styles/adm.css';

type ImageFig = Extract<FigureData, { kind: 'image' }>;
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase();
const LIB = Object.entries(F3D_VI).map(([k, vi]) => ({ src: f3dSrc(k), vi })).filter((x) => safeImageSrc(x.src));

/** Nén ảnh sang webp, cạnh dài ≤ 640 px, giảm chất lượng tới khi ≤ 300 KB */
async function toWebp(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 640 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  for (const q of [0.85, 0.75, 0.6, 0.45]) {
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', q));
    if (b && b.size <= 300 * 1024) return b;
  }
  throw new Error('Ảnh quá lớn sau khi nén — chọn ảnh khác.');
}

export default function QuestionImagePicker({ value, onChange }: { value?: ImageFig; onChange: (f: ImageFig | undefined) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [alt, setAlt] = useState(value?.alt ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const found = useMemo(() => (q.trim() ? LIB.filter((x) => fold(x.vi).includes(fold(q.trim()))) : LIB).slice(0, 48), [q]);

  const pick = (src: string, vi: string) => { const a = alt.trim().length >= 3 ? alt.trim() : vi; setAlt(a); onChange({ kind: 'image', src, alt: a }); setErr(''); };
  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true); setErr('');
    try {
      const blob = await toWebp(file);
      const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.webp`;
      const sb = createClient();
      const { error } = await sb.storage.from(QUESTION_IMAGE_BUCKET).upload(path, blob, { contentType: 'image/webp', upsert: false });
      if (error) throw new Error(error.message);
      const src = sb.storage.from(QUESTION_IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
      if (!safeImageSrc(src)) throw new Error('Đường dẫn ảnh không hợp lệ.');
      onChange({ kind: 'image', src, alt: alt.trim() || 'Ảnh minh hoạ' });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const setAltText = (a: string) => { setAlt(a); if (value) onChange({ ...value, alt: a }); };

  if (!open && !value) return <button type="button" className="adm-btn qip-add" onClick={() => setOpen(true)}><ImagePlus size={14} aria-hidden="true" /> Thêm hình</button>;
  return (
    <div className="qip">
      {value && (
        <div className="qip-cur">
          <Figure figure={value} compact />
          <button type="button" className="adm-btn" onClick={() => { onChange(undefined); setOpen(true); }}><Trash2 size={14} aria-hidden="true" /> Bỏ hình</button>
        </div>
      )}
      <label className="adm-field"><span>Mô tả ảnh (bắt buộc, ≥ 3 kí tự)</span>
        <input value={alt} maxLength={200} onChange={(e) => setAltText(e.target.value)} placeholder="VD: 3 quả táo đỏ trên bàn" />
      </label>
      {value && alt.trim().length < 3 && <p className="sc-issues">Cần mô tả ảnh.</p>}
      {!value && <>
        <div className="qip-bar">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm hình 3D: táo, mèo, đồng hồ, xe đạp…" aria-label="Tìm hình trong thư viện" />
          <label className="adm-btn qip-up"><Upload size={14} aria-hidden="true" /> {busy ? 'Đang tải…' : 'Tải ảnh lên'}
            <input type="file" accept="image/*" disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
          </label>
          <button type="button" className="adm-btn" onClick={() => setOpen(false)}>Đóng</button>
        </div>
        {err && <p className="sc-issues">{err}</p>}
        <div className="qip-grid">
          {found.map((x) => (
            <button key={x.src} type="button" className="qip-item" onClick={() => pick(x.src, x.vi)} title={x.vi}>
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh nhỏ của thư viện */}
              <img src={x.src} alt="" loading="lazy" /><span>{x.vi}</span>
            </button>
          ))}
        </div>
      </>}
    </div>
  );
}
