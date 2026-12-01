'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BellRing, Check, Copy, QrCode as QrIcon } from 'lucide-react';
import QrCode from '@/components/billing/QrCode';
import { createClient } from '@/lib/supabase/client';
import { KIND_NAME, PLAN_NAME, billingError, fmtDay, vietQrPayload, vnd, type BillingOffer, type BillingPublic, type Plan } from '@/lib/billing';
import '@/styles/adm.css';
import '@/styles/dash.css';
import '@/styles/mini.css';
import '@/styles/pay.css';

/** Năm học chứa ngày hết hạn: 15/1/2027 hoặc 31/5/2027 → "2026–2027" (giờ Việt Nam) */
const vnDate = (iso: string) => new Date(Date.parse(iso) + 7 * 3600_000);
const schoolYear = (iso: string) => { const y = vnDate(iso).getUTCFullYear(); return `${y - 1}–${y}`; };
/** Học kỳ hết ngày 15/1 là HK1, hết 31/5 là HK2 (mua từ 16/12 được học luôn hết HK2) */
const termName = (iso: string) => `${vnDate(iso).getUTCMonth() === 0 ? 'Học kỳ 1' : 'Học kỳ 2'} năm học ${schoolYear(iso)}`;

type Req = { id: string; code: string; plan: Plan; amount: number; created_at: string };

function CopyLine({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  const [ok, setOk] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 1500); } catch { window.prompt('Chép:', value); }
  };
  return (
    <div className="pay-line">
      <span>{label}</span>
      <strong className={mono ? 'is-mono' : undefined}>{value}</strong>
      <button type="button" className="mini-btn" onClick={() => void copy()} aria-label={`Chép ${label}`}>{ok ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {ok ? 'Đã chép' : 'Chép'}</button>
    </div>
  );
}

/** Chọn gói (học kỳ / năm học, giá theo gói lớp học hoặc gia đình — migration 0074) -> tạo mã chuyển khoản riêng -> hiện QR VietQR + thông tin tài khoản. */
/** family: phụ huynh đăng nhập email đóng gói gia đình (migration 0085) — gọi hàm parent_* thay cho student_* */
export default function PaymentPanel({ info, offer, auto = false, family = false }: { info: BillingPublic; offer: BillingOffer; auto?: boolean; family?: boolean }) {
  const router = useRouter();
  const [req, setReq] = useState<Req | null>(null);
  const [busy, setBusy] = useState<Plan | null>(null);
  const [err, setErr] = useState('');
  // "Tôi đã chuyển khoản" (0084): báo quản trị đối chiếu sao kê + xác nhận; xác nhận xong em học đủ chức năng ngay
  const [claimed, setClaimed] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const claim = async () => {
    if (!req) return;
    setClaiming(true); setErr('');
    const { error } = await createClient().rpc(family ? 'parent_claim_family_payment' : 'student_claim_payment', { p_payment: req.id });
    setClaiming(false);
    if (error) return setErr(billingError(error.message));
    setClaimed(true);
    router.refresh();
  };
  const ready = Boolean(info.bank_bin && info.account_no);
  // Lớp ở trường: cô đã công bố một gói (migration 0075) thì chỉ hiện gói đó; lớp gia đình / cô để phụ huynh chọn thì hiện cả hai
  const fixed: Plan | null = offer.kind === 'school' && (offer.fee_plan === 'term' || offer.fee_plan === 'year') ? offer.fee_plan : null;
  const plans: Plan[] = fixed ? [fixed] : ['term', 'year'];

  const choose = async (plan: Plan) => {
    setBusy(plan);
    setErr('');
    const { data, error } = await createClient().rpc(family ? 'parent_request_family_payment' : 'student_request_payment', { p_plan: plan });
    setBusy(null);
    if (error) return setErr(billingError(error.message));
    setReq(((data ?? []) as Req[])[0] ?? null);
    router.refresh();
  };

  // auto (khung Thanh toán ở Góc phụ huynh): lớp đã có gói cô công bố → lấy mã chuyển khoản ngay, một lần
  const started = useRef(false);
  useEffect(() => {
    if (!auto || !ready || !fixed || started.current) return;
    started.current = true;
    void choose(fixed);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy một lần khi mở khung
  }, [auto, ready, fixed]);

  if (!ready) return <p className="adm-alert is-info">Nhà trường chưa cấu hình tài khoản nhận học phí. Bố mẹ liên hệ thầy cô chủ nhiệm nhé.</p>;
  return (
    <div className="pay-panel">
      <p className="pay-kind">
        <strong>{KIND_NAME[offer.kind]}</strong>{offer.kind === 'school' && offer.class_name ? ` · lớp ${offer.class_name}` : ''}
        <span>{offer.kind === 'school' ? 'Giá ưu đãi cho em học theo lớp (vào bằng mã lớp). Tính cho mỗi em.' : 'Một lần cho cả nhà: mọi con ba mẹ tự thêm trong tài khoản (tối đa 4 con) đều được học, con thêm sau cũng vậy.'}</span>
        {/* Không nhắc tên / vai trò giáo viên khi nói chuyện tiền: chỉ ghi gói áp dụng cho lớp */}
        {fixed && <span className="pay-announce">Gói áp dụng cho lớp{offer.class_name ? ` ${offer.class_name}` : ''}: <b>{PLAN_NAME[fixed]} — {vnd(fixed === 'term' ? offer.price_term : offer.price_year)}</b></span>}
      </p>
      <div className="pay-plans">
        {plans.map((p) => (
          <button key={p} type="button" className={`pay-plan${req?.plan === p ? ' is-on' : ''}`} onClick={() => void choose(p)} disabled={busy !== null}>
            <span className="pay-plan-name">{PLAN_NAME[p]}</span>
            <strong>{vnd(p === 'term' ? offer.price_term : offer.price_year)}</strong>
            <span className="pay-plan-note">{p === 'term' ? `${termName(offer.term_end)} · học đến hết ${fmtDay(offer.term_end)}` : `Cả năm học ${schoolYear(offer.year_end)} · học đến hết ${fmtDay(offer.year_end)}`}</span>
            {p === 'year' && offer.price_term * 2 > offer.price_year && <span className="pay-plan-save">Tiết kiệm {vnd(offer.price_term * 2 - offer.price_year)} so với đóng 2 học kỳ</span>}
            <span className="pay-plan-cta"><QrIcon aria-hidden="true" /> {busy === p ? 'Đang tạo mã…' : 'Lấy mã chuyển khoản'}</span>
          </button>
        ))}
      </div>
      {err && <p className="adm-alert is-error" role="alert">{err}</p>}
      {req && info.bank_bin && info.account_no && (
        <section className="pay-qr" aria-label="Thông tin chuyển khoản">
          <QrCode text={vietQrPayload({ bin: info.bank_bin, account: info.account_no, amount: req.amount, content: req.code })} size={232}
            label={`Mã QR chuyển khoản ${vnd(req.amount)} nội dung ${req.code}`} />
          <div className="pay-info">
            <p className="pay-step">Mở app ngân hàng → <strong>Quét mã QR</strong>. Số tiền và nội dung đã điền sẵn — bố mẹ chỉ cần xác nhận.</p>
            <CopyLine label="Ngân hàng" value={info.bank_name ?? info.bank_bin} />
            <CopyLine label="Số tài khoản" value={info.account_no} mono />
            {info.account_name && <CopyLine label="Chủ tài khoản" value={info.account_name} />}
            <CopyLine label="Số tiền" value={String(req.amount)} mono />
            <CopyLine label="Nội dung" value={req.code} mono />
            <p className="pay-warn">Ghi <strong>đúng nội dung {req.code}</strong> để EduChain Kids nhận ra khoản đóng của em. Sau khi nhận tiền, quản trị xác nhận và em học tiếp được ngay (trong giờ làm việc).</p>
            {info.note && <p className="dash-muted">{info.note}</p>}
            {claimed
              ? <p className="pay-claimed" role="status"><Check aria-hidden="true" /> Đã báo cho EduChain Kids. Khi đối chiếu xong (trong giờ làm việc), em được học đủ chức năng ngay — không cần làm gì thêm.</p>
              : <button type="button" className="pay-claim" onClick={() => void claim()} disabled={claiming}><BellRing aria-hidden="true" /> {claiming ? 'Đang gửi…' : 'Tôi đã chuyển khoản'}</button>}
          </div>
        </section>
      )}
    </div>
  );
}
