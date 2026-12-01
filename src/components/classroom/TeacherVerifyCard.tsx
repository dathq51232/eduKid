'use client';

// XÁC MINH GIÁO VIÊN (migration 0087) — ở trang Thông tin cá nhân của giáo viên.
// Bước 1: email ngành (.edu.vn) tự nhận; số điện thoại. Bước 2: tải 1–3 ảnh / PDF giấy tờ vào kho riêng tư
// "teacher-docs/<user_id>/…" (chỉ chính thầy cô và quản trị xem; xoá ngay khi có kết quả xác minh).
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BadgeCheck, Clock, FileUp, Mail, Phone, ShieldCheck, TriangleAlert, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import '@/styles/btn.css';
import '@/styles/tvf.css';

export type Verification = {
  status: 'none' | 'submitted' | 'more_info' | 'verified' | 'rejected';
  phone: string | null; doc_kind: string | null; doc_paths: string[]; admin_note: string | null;
  submitted_at: string | null; reviewed_at: string | null; edu_email: boolean;
};

export const DOC_KINDS: { v: string; label: string }[] = [
  { v: 'phan_cong', label: 'Quyết định phân công / tiếp nhận' },
  { v: 'the_vien_chuc', label: 'Thẻ viên chức / công chức' },
  { v: 'xac_nhan_truong', label: 'Giấy xác nhận của nhà trường' },
  { v: 'khac', label: 'Giấy tờ khác chứng minh là giáo viên' },
];
const MAX = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const ERR: Record<string, string> = {
  consent_required: 'Thầy cô cần đánh dấu đồng ý trước khi gửi.',
  invalid_phone: 'Số điện thoại chưa đúng (10 số, bắt đầu bằng 0).',
  invalid_files: 'Tệp chưa hợp lệ — chọn 1 đến 3 ảnh hoặc PDF.',
  already_verified: 'Tài khoản đã được xác minh.',
  not_allowed: 'Chỉ tài khoản giáo viên mới gửi được.',
};
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

export default function TeacherVerifyCard({ userId, initial, defaultPhone }: { userId: string; initial: Verification | null; defaultPhone: string }) {
  const router = useRouter();
  const v = initial ?? { status: 'none', phone: null, doc_kind: null, doc_paths: [], admin_note: null, submitted_at: null, reviewed_at: null, edu_email: false };
  const [phone, setPhone] = useState(v.phone ?? defaultPhone);
  const [kind, setKind] = useState(v.doc_kind ?? 'phan_cong');
  const [files, setFiles] = useState<File[]>([]);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);

  if (!initial) {
    return (
      <section className="tvf" id="xac-minh">
        <h2><ShieldCheck aria-hidden="true" /> Xác minh tài khoản giáo viên</h2>
        <p className="tvf-muted">Chức năng xác minh sắp mở (quản trị cần cập nhật hệ thống — migration 0087).</p>
      </section>
    );
  }

  const status = done ? 'submitted' : v.status;
  const showForm = status === 'none' || status === 'more_info' || status === 'rejected';
  const pick = (list: FileList | null) => {
    setErr('');
    const arr = Array.from(list ?? []).slice(0, 3);
    const bad = arr.find((f) => !TYPES.includes(f.type) || f.size > MAX);
    if (bad) { setErr(`Tệp "${bad.name}" chưa hợp lệ: chỉ nhận ảnh JPG / PNG / WEBP hoặc PDF, tối đa 5 MB.`); return; }
    setFiles(arr);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!files.length) return setErr('Thầy cô chọn ít nhất 1 tệp giấy tờ.');
    if (!consent) return setErr(ERR.consent_required);
    setBusy(true);
    const sb = createClient();
    try {
      // gửi lại: xoá giấy tờ cũ trong thư mục của mình trước
      const { data: old } = await sb.storage.from('teacher-docs').list(userId);
      if (old?.length) await sb.storage.from('teacher-docs').remove(old.map((o) => `${userId}/${o.name}`));
      const paths: string[] = [];
      for (const [i, f] of files.entries()) {
        const ext = f.type === 'application/pdf' ? 'pdf' : f.type.split('/')[1].replace('jpeg', 'jpg');
        const path = `${userId}/${Date.now()}-${i + 1}.${ext}`;
        const { error } = await sb.storage.from('teacher-docs').upload(path, f, { contentType: f.type, upsert: false });
        if (error) throw new Error('upload');
        paths.push(path);
      }
      const { error } = await sb.rpc('teacher_submit_verification', { p_phone: phone, p_doc_kind: kind, p_paths: paths, p_consent: consent });
      if (error) {
        await sb.storage.from('teacher-docs').remove(paths);
        const k = Object.keys(ERR).find((x) => error.message.includes(x));
        throw new Error(k ? ERR[k] : 'Chưa gửi được. Thầy cô thử lại sau nhé.');
      }
      setDone(true);
      router.refresh();
    } catch (x) {
      setErr(x instanceof Error && x.message !== 'upload' ? x.message : 'Chưa tải được tệp lên. Kiểm tra mạng rồi thử lại nhé.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`tvf is-${status}`} id="xac-minh" aria-labelledby="tvf-t">
      <div className="tvf-hd">
        <h2 id="tvf-t"><ShieldCheck aria-hidden="true" /> Xác minh tài khoản giáo viên</h2>
        <span className={`tvf-badge is-${status}`}>
          {status === 'verified' ? <><BadgeCheck aria-hidden="true" /> Đã xác minh</>
            : status === 'submitted' ? <><Clock aria-hidden="true" /> Đang chờ xem giấy tờ</>
            : status === 'more_info' ? <><TriangleAlert aria-hidden="true" /> Cần bổ sung</>
            : status === 'rejected' ? <><X aria-hidden="true" /> Chưa được xác minh</>
            : 'Chưa xác minh'}
        </span>
      </div>
      <p className="tvf-lead">Thầy cô vẫn dùng được ngay. Tài khoản <b>đã xác minh</b> được mở gói lớp đầy đủ, nhận phí cộng tác và được phụ huynh tin tưởng hơn.</p>

      <ul className="tvf-steps">
        <li className={v.edu_email ? 'is-ok' : undefined}><Mail aria-hidden="true" /> {v.edu_email ? 'Email ngành giáo dục (.edu.vn) — đã nhận' : 'Email ngành giáo dục (.edu.vn): không bắt buộc, có thì xác minh nhanh hơn'}</li>
        <li className={v.phone ? 'is-ok' : undefined}><Phone aria-hidden="true" /> {v.phone ? `Số điện thoại: ${v.phone}` : 'Số điện thoại để EduChain Kids liên hệ khi cần'}</li>
        <li className={status === 'verified' || status === 'submitted' ? 'is-ok' : undefined}><FileUp aria-hidden="true" /> Giấy tờ chứng minh là giáo viên (1–3 ảnh hoặc PDF)</li>
      </ul>

      {status === 'verified' && <p className="tvf-ok">EduChain Kids đã xác minh thầy cô{v.reviewed_at ? ` ngày ${new Date(v.reviewed_at).toLocaleDateString('vi-VN')}` : ''}. Giấy tờ đã được xoá khỏi hệ thống. Cảm ơn thầy cô!</p>}
      {status === 'submitted' && <p className="tvf-wait">Đã gửi{v.submitted_at && !done ? ` lúc ${fmt(v.submitted_at)}` : ''}. EduChain Kids sẽ xem trong 1–2 ngày làm việc; có kết quả, giấy tờ được xoá ngay.</p>}
      {(status === 'more_info' || status === 'rejected') && v.admin_note && <p className="tvf-note"><b>Ghi chú của EduChain Kids:</b> {v.admin_note}</p>}

      {showForm && (
        <form className="tvf-form" onSubmit={submit}>
          <label>
            <span>Số điện thoại</span>
            <input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09xx xxx xxx" required maxLength={16} />
          </label>
          <label>
            <span>Loại giấy tờ</span>
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              {DOC_KINDS.map((d) => <option key={d.v} value={d.v}>{d.label}</option>)}
            </select>
          </label>
          <label className="tvf-file">
            <span>Ảnh chụp hoặc PDF (tối đa 3 tệp, mỗi tệp ≤ 5 MB)</span>
            <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple onChange={(e) => pick(e.target.files)} />
            {files.length > 0 && <small>{files.map((f) => f.name).join(' · ')}</small>}
          </label>
          <p className="tvf-hint">Có thể che bớt số định danh / mã số thuế; chỉ cần thấy rõ họ tên, trường và chức danh giáo viên.</p>
          <label className="tvf-consent">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>Tôi đồng ý gửi giấy tờ này để EduChain Kids xác minh tôi là giáo viên. Giấy tờ chỉ quản trị EduChain Kids xem và được xoá ngay khi có kết quả xác minh.</span>
          </label>
          {err && <p className="tvf-err" role="alert">{err}</p>}
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Đang gửi…' : status === 'none' ? 'Gửi xác minh' : 'Gửi lại giấy tờ'}</button>
        </form>
      )}
    </section>
  );
}
