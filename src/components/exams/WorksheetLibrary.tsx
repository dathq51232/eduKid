'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { FileText, ClipboardList, Search, Pencil, Copy, Trash2, RefreshCw } from 'lucide-react';
import { isSmTitle } from '@/lib/exams/strand-matrix';

type DeckRow = { id: string; title: string; grade: number; updated_at: string; data: { studioType?: string; library?: { documentType?: string; subject?: string; grade?: number }; pages?: unknown[] } };
type ExamRow = { id: string; title: string; subject: string; exam_code: string; updated_at: string };
type Props = { classId: string };
type Item = { id: string; title: string; kind: 'worksheet' | 'exam' | 'matrix'; subject: string; grade: number; updated_at: string };

const subjectName: Record<string, string> = { toan: 'Toán', 'tieng-viet': 'Tiếng Việt', 'tieng-anh': 'Tiếng Anh' };

export default function WorksheetLibrary({ classId }: Props) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [filter, setFilter] = useState<'all' | 'worksheet' | 'exam'>('all');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setBusy(true);
    const db = createClient();
    const [decks, exams] = await Promise.all([
      db.from('slide_decks').select('id,title,grade,updated_at,data').eq('class_id', classId).order('updated_at', { ascending: false }).limit(200),
      db.rpc('teacher_list_exams', { p_class: classId }),
    ]);
    const deckItems: Item[] = ((decks.data ?? []) as DeckRow[])
      .filter((r) => r.data?.studioType === 'worksheet' && Array.isArray(r.data.pages))
      .map((r) => ({ id: r.id, title: r.title, kind: 'worksheet', subject: r.data.library?.subject ?? '', grade: r.grade ?? r.data.library?.grade ?? 1, updated_at: r.updated_at }));
    const examItems: Item[] = ((exams.data ?? []) as ExamRow[])
      .map((r) => ({ id: r.id, title: r.title, kind: isSmTitle(r.title) ? 'matrix' as const : 'exam' as const, subject: r.subject, grade: 0, updated_at: r.updated_at }));
    setItems([...deckItems, ...examItems].sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at)));
    if (decks.error) setMessage('Không tải được kho phiếu Studio: ' + decks.error.message);
    else if (exams.error) setMessage('Chưa tải được danh sách đề kiểm tra. Kiểm tra migration 0015_exam_papers.sql.');
    else setMessage('');
    setBusy(false);
  }, [classId]);

  useEffect(() => { void load(); }, [load]);

  const visible = items.filter((item) => (filter === 'all' || (filter === 'worksheet' ? item.kind === 'worksheet' : item.kind !== 'worksheet')) && item.title.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi')));
  const remove = async (item: Item) => {
    if (!window.confirm(`Xóa "${item.title}" khỏi kho lưu trữ? Thao tác này không thể hoàn tác.`)) return;
    const db = createClient();
    const result = item.kind === 'worksheet'
      ? await db.from('slide_decks').delete().eq('id', item.id).eq('class_id', classId)
      : await db.rpc('teacher_delete_exam', { p_exam: item.id });
    if (result.error) { setMessage('Chưa xóa được tài liệu: ' + result.error.message); return; }
    await load();
  };
  const duplicate = async (item: Item) => {
    const db = createClient();
    if (item.kind === 'worksheet') {
      const { data, error } = await db.from('slide_decks').select('title,grade,data').eq('id', item.id).eq('class_id', classId).single();
      if (error || !data) { setMessage('Không đọc được phiếu để nhân bản.'); return; }
      const source = data.data as Record<string, unknown>;
      const { id: _oldId, ...copyData } = source;
      const { error: insertError } = await db.from('slide_decks').insert({ class_id: classId, title: (item.title + ' – Bản sao').slice(0, 120), grade: data.grade, data: { ...copyData, id: crypto.randomUUID(), title: item.title + ' – Bản sao', updatedAt: new Date().toISOString() } });
      if (insertError) setMessage('Chưa nhân bản được phiếu: ' + insertError.message);
    } else {
      const { data, error } = await db.rpc('teacher_get_exam', { p_exam: item.id });
      const row = (data ?? [])[0] as { title: string; subject: string; exam_code: string; data: unknown } | undefined;
      if (error || !row) { setMessage('Không đọc được đề để nhân bản.'); return; }
      const { error: saveError } = await db.rpc('teacher_save_exam', { p_class: classId, p_exam: null, p_title: (row.title + ' – Bản sao').slice(0, 200), p_subject: row.subject, p_exam_code: row.exam_code, p_data: row.data });
      if (saveError) setMessage('Chưa nhân bản được đề: ' + saveError.message);
    }
    await load();
  };

  return <section className="dash-section" aria-label="Kho lưu trữ phiếu và đề">
    <div className="dash-card-head"><div><h2>Kho lưu trữ phiếu &amp; đề</h2><p className="dash-muted">Tập trung tài liệu đã lưu của lớp. Mở lại để chỉnh sửa nội dung, ma trận hoặc thiết kế.</p></div><button type="button" className="btn btn-outline btn-sm" onClick={() => void load()} disabled={busy}><RefreshCw aria-hidden="true"/> Làm mới</button></div>
    <div className="comments-actions" style={{alignItems:'center',marginBottom:12}}>
      <label className="adm-field" style={{flex:'1 1 260px'}}><span>Tìm tài liệu</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nhập tên phiếu hoặc đề kiểm tra…"/></label>
      <label className="adm-field"><span>Loại tài liệu</span><select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}><option value="all">Tất cả</option><option value="worksheet">Phiếu bài tập</option><option value="exam">Ma trận &amp; đề kiểm tra</option></select></label>
    </div>
    {message && <p className="adm-alert is-info" role="status">{message}</p>}
    {busy && <p className="dash-muted">Đang tải kho lưu trữ…</p>}
    {!busy && visible.length === 0 && <div className="dash-empty"><FolderEmpty/> <p>Chưa có tài liệu phù hợp. Sau khi tạo phiếu hoặc đề, hãy bấm Lưu để đưa vào kho.</p></div>}
    <ul className="exam-saved">
      {visible.map(item => <li key={item.kind + item.id}>
        <div className="exam-saved-open" style={{cursor:'default'}}>
          <strong>{item.title}</strong>
          <span>{item.kind === 'worksheet' ? 'Phiếu bài tập · Studio' : item.kind === 'matrix' ? 'Ma trận theo mạch' : 'Đề kiểm tra'} · {subjectName[item.subject] ?? item.subject} · {item.grade ? `Khối ${item.grade} · ` : ''}{new Date(item.updated_at).toLocaleDateString('vi-VN')}</span>
        </div>
        <div className="comments-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => item.kind === 'worksheet' ? router.push(`/giao-vien/lop/${classId}/phieu-bai-tap/studio/${item.id}`) : router.push(`/giao-vien/lop/${classId}/de-kiem-tra?${item.kind === 'matrix' ? 'openMatrix' : 'openExam'}=${item.id}`)}><Pencil aria-hidden="true"/> {item.kind === 'worksheet' ? 'Mở Studio' : item.kind === 'matrix' ? 'Chỉnh sửa ma trận' : 'Chỉnh sửa đề'}</button>
          <button type="button" className="mini-btn" onClick={() => void duplicate(item)} aria-label={`Nhân bản ${item.title}`}><Copy aria-hidden="true"/></button>
          <button type="button" className="mini-btn" onClick={() => void remove(item)} aria-label={`Xóa ${item.title}`}><Trash2 aria-hidden="true"/></button>
        </div>
      </li>)}
    </ul>
    <p className="dash-muted">{visible.length} / {items.length} tài liệu</p>
  </section>;
}

function FolderEmpty() { return <div style={{display:'flex',justifyContent:'center',padding:18,color:'#64748b'}}><FileText size={30}/><ClipboardList size={30}/><Search size={30}/></div>; }
