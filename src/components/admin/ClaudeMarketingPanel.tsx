'use client';

// Khối "Trợ lý Claude" trên trang Quản trị › Marketing: giao việc marketing cho lịch Claude Code trên PC quản trị
// và xem nhanh các bản nháp marketing nó nộp (bảng claude_tasks / claude_drafts — migration 0089).
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bot, Check, ChevronDown, ChevronUp, ClipboardCopy, Send } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import '@/styles/adm.css';
import '@/styles/tlc.css';

type Draft = { id: string; kind: string; title: string; body: string; status: string; created_at: string };
type Task = { id: string; status: string; note: string; created_at: string };

const KIND: Record<string, string> = { 'bao-cao': 'Báo cáo tuần', 'ke-hoach': 'Kế hoạch', 'bai-viet': 'Bài viết', video: 'Kịch bản video', khac: 'Khác' };
const when = (s: string) => new Date(s).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export default function ClaudeMarketingPanel() {
  const sb = useMemo(() => { try { return createClient(); } catch { return null; } }, []);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [pending, setPending] = useState<Task[]>([]);
  const [note, setNote] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    if (!sb) return;
    const [d, t] = await Promise.all([
      sb.from('claude_drafts').select('id, kind, title, body, status, created_at').neq('kind', 'cau-hoi').eq('status', 'moi').order('created_at', { ascending: false }).limit(12),
      sb.from('claude_tasks').select('id, status, note, created_at').eq('kind', 'marketing').in('status', ['cho', 'dang-lam']).order('created_at', { ascending: false }).limit(5),
    ]);
    if (d.error?.code === '42P01') { setMissing(true); return; }
    setDrafts((d.data ?? []) as Draft[]);
    setPending((t.data ?? []) as Task[]);
  }, [sb]);
  useEffect(() => { void load(); }, [load]);

  const give = async () => {
    if (!sb) return;
    const { error } = await sb.from('claude_tasks').insert({ kind: 'marketing', note: note.trim() });
    if (error) { setMsg({ ok: false, text: error.message }); return; }
    setNote('');
    setMsg({ ok: true, text: 'Đã giao — Claude soạn báo cáo, kế hoạch, 3 bài viết, 1 kịch bản video ở lượt chạy kế tiếp trên PC.' });
    void load();
  };
  const copy = async (d: Draft) => {
    try { await navigator.clipboard.writeText(d.body); setMsg({ ok: true, text: `Đã sao chép “${d.title}”.` }); } catch { setMsg({ ok: false, text: 'Trình duyệt không cho chép — mở bản nháp, bôi đen rồi Ctrl+C.' }); }
  };
  const used = async (d: Draft) => {
    if (!sb) return;
    await sb.from('claude_drafts').update({ status: 'da-dung', reviewed_at: new Date().toISOString() }).eq('id', d.id);
    void load();
  };

  if (missing) return null;
  return (
    <section className="adm-card tlc tlc-mk">
      <h2 className="tlc-mk-title"><Bot size={20} aria-hidden="true" /> Trợ lý Claude <small className="adm-muted">tự chạy 7:30 sáng Thứ Hai trên PC quản trị</small></h2>
      {msg && <p className={`adm-alert ${msg.ok ? 'is-ok' : 'is-error'}`} role="status">{msg.text}</p>}
      <div className="tlc-mk-give">
        <input type="text" className="tlc-mk-input" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)}
          placeholder="Mục tiêu / chủ đề (tuỳ chọn) — VD: đẩy phiếu ôn thi HK1 lớp 3, 30 giáo viên mới" aria-label="Mục tiêu chiến dịch cho Claude" />
        <button type="button" className="adm-btn is-primary" onClick={give}><Send size={16} aria-hidden="true" /> Giao việc marketing</button>
      </div>
      {pending.length > 0 && <p className="adm-muted">Đang chờ: {pending.map((t) => `${when(t.created_at)}${t.note ? ` — ${t.note}` : ''}`).join(' · ')}</p>}
      {drafts.length === 0
        ? <p className="adm-muted">Chưa có bản nháp marketing nào chờ duyệt.</p>
        : (
          <div className="tlc-list">
            {drafts.map((d) => (
              <article key={d.id} className="tlc-draft">
                <header className="tlc-draft-head">
                  <span className="adm-tag is-soft">{KIND[d.kind] ?? d.kind}</span>
                  <strong>{d.title}</strong>
                  <span className="adm-muted">{when(d.created_at)}</span>
                  <button type="button" className="adm-btn tlc-toggle" aria-expanded={open === d.id} onClick={() => setOpen(open === d.id ? null : d.id)}>
                    {open === d.id ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />} {open === d.id ? 'Thu gọn' : 'Xem'}
                  </button>
                </header>
                {open === d.id && <div className="tlc-body">{d.body}</div>}
                <div className="adm-actions">
                  <button type="button" className="adm-btn" onClick={() => copy(d)}><ClipboardCopy size={16} aria-hidden="true" /> Sao chép</button>
                  <button type="button" className="adm-btn" onClick={() => used(d)}><Check size={16} aria-hidden="true" /> Đã dùng</button>
                </div>
              </article>
            ))}
          </div>
        )}
      <p className="adm-muted"><Link href="/quan-tri/tro-ly-claude">Mở Trợ lý Claude</Link> để xem tất cả việc và bản nháp.</p>
    </section>
  );
}
