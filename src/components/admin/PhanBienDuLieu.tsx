'use client';

// Tổ chuyên môn › PHẢN BIỆN DỮ LIỆU (migration 0092): cờ do scripts/phan-bien-du-lieu.ts (GitHub Action hằng tuần, không dùng AI)
// ghi từ kết quả làm bài thật — nghi sai đáp án, quá khó / quá dễ so với cấp, lỗi sai phổ biến. Quản trị đánh dấu đã xem / đã sửa /
// bỏ qua; "bỏ qua" cờ nghi sai thì lượt chạy sau thôi ẩn mẫu đó.
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { vaBaiLink } from './KhoDuKien';
import type { SubjectCode } from '@/lib/types';
import '@/styles/adm.css';
import '@/styles/nd.css';

type Flag = {
  key: string; lesson_id: string; grade: number | null; level: number; qtype: string; sample: string; kind: 'nghi-sai' | 'qua-de' | 'qua-kho' | 'nhieu-pho-bien';
  n: number; correct_rate: number; detail: string; status: 'moi' | 'da-xem' | 'da-sua' | 'bo-qua'; updated_at: string;
};
const KIND: Record<Flag['kind'], { label: string; cls: string; hint: string }> = {
  'nghi-sai': { label: 'Nghi sai đáp án', cls: 'nd-warn', hint: 'Gần như không ai làm đúng — mẫu sinh câu bị ẩn sau khi gộp PR tự động; câu soạn sẵn cần sửa trong mã.' },
  'qua-kho': { label: 'Khó so với cấp', cls: 'nd-gv', hint: 'Câu L1–L2 mà dưới 35% làm đúng.' },
  'qua-de': { label: 'Dễ so với cấp', cls: 'nd-qt', hint: 'Câu L4–L5 mà trên 95% làm đúng.' },
  'nhieu-pho-bien': { label: 'Lỗi sai phổ biến', cls: 'nd-cl', hint: 'Nhiều em chọn cùng một phương án nhiễu — nên nhắc trong lời giải, báo giáo viên.' },
};
const ORDER: Flag['kind'][] = ['nghi-sai', 'qua-kho', 'qua-de', 'nhieu-pho-bien'];

export default function PhanBienDuLieu({ subject }: { subject: SubjectCode }) {
  const sb = useMemo(() => createClient(), []);
  const [flags, setFlags] = useState<Flag[]>([]);
  const [showDone, setShowDone] = useState(false);
  const [missing, setMissing] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    let q = sb.from('question_flags').select('*').eq('subject', subject).order('n', { ascending: false }).limit(300);
    if (!showDone) q = q.in('status', ['moi', 'da-xem']);
    const { data, error } = await q;
    if (error?.code === '42P01') { setMissing(true); return; }
    setFlags((data ?? []) as Flag[]);
    setLoaded(true);
  }, [sb, subject, showDone]);
  useEffect(() => { void load(); }, [load]);

  const mark = async (key: string, status: Flag['status']) => { await sb.from('question_flags').update({ status }).eq('key', key); void load(); };

  if (missing) return <p className="adm-alert is-error">Chưa chạy migration 0092_question_flags.sql trên Supabase.</p>;
  return (
    <section className="adm-card nd-card">
      <h2>Phản biện bằng dữ liệu bài làm</h2>
      <p className="adm-muted">Máy gom kết quả làm bài thật của học sinh mỗi tuần (Chủ nhật 19:00, không dùng AI), mỗi mẫu câu cần từ 30 lượt làm trở lên mới kết luận.</p>
      <label className="adm-check"><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Hiện cả cờ đã sửa / bỏ qua</label>
      {loaded && flags.length === 0 && <p className="adm-muted">Chưa có cờ nào cho tổ này — hoặc chưa đủ lượt làm bài, hoặc mọi câu đang ổn.</p>}
      {ORDER.map((k) => {
        const list = flags.filter((f) => f.kind === k);
        if (!list.length) return null;
        return (
          <div key={k} className="nd-topic">
            <h3><span className={`nd-b ${KIND[k].cls}`}>{KIND[k].label}</span> {list.length} · <small className="adm-muted">{KIND[k].hint}</small></h3>
            {list.map((f) => (
              <div key={f.key} className="nd-row">
                <span className="nd-title">
                  <b>{f.lesson_id}</b> · L{f.level} · {f.qtype} — {f.detail}
                  <br /><small className="adm-muted">{f.sample}</small>
                </span>
                <span className="nd-b nd-app">{Math.round(f.correct_rate * 100)}% · {f.n} lượt</span>
                <span className="nd-act">
                  <Link className="adm-btn" href={vaBaiLink(subject, f.lesson_id, f.level)} title="Thêm dữ kiện cho bài + cấp này">Vá bài này</Link>
                  {f.status === 'moi' && <button type="button" className="adm-btn" onClick={() => mark(f.key, 'da-xem')}>Đã xem</button>}
                  {f.status !== 'da-sua' && <button type="button" className="adm-btn" onClick={() => mark(f.key, 'da-sua')}>Đã sửa</button>}
                  {f.status !== 'bo-qua' && <button type="button" className="adm-btn" onClick={() => mark(f.key, 'bo-qua')} title="Câu đúng, không cần xử lí">Bỏ qua</button>}
                </span>
              </div>
            ))}
          </div>
        );
      })}
    </section>
  );
}
