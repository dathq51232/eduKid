'use client';

// Quản trị › TỔ CHUYÊN MÔN — gộp Nội dung học + Soạn câu mới + Kho dữ kiện thành một chỗ, chia theo 3 tổ (Toán, Tiếng Việt,
// Tiếng Anh). Tab: Tổng quan · Bài & câu hỏi · Mới cập nhật · Soạn mới (ma trận / dữ kiện / giao Claude) · Chờ duyệt ·
// Phản biện dữ liệu (cờ từ kết quả làm bài thật, 0092) · Đề định kỳ.
// Căn cứ: Chương trình GDPT 2018 (YCCĐ theo bài), Thông tư 27/2020 (đề định kỳ 3 mức; L1–L2 → M1, L3 → M2, L4–L5 → M3).
// URL: /quan-tri/to-chuyen-mon?mon=<toan|tieng-viet|tieng-anh>&tab=<…> (trang Soạn câu đọc sẵn ?mon).
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BookPlus, Bot, Calculator, Database, Languages, PenLine, Wand2 } from 'lucide-react';
import { loadGrade } from '@/lib/grade-loader';
import { CONTENT_LIVE } from '@/lib/content/store';
import { generatorFor } from '@/lib/sets';
import type { SubjectCode } from '@/lib/types';
import NoiDungHoc, { type NoiDungTab } from './NoiDungHoc';
import SoanCau from './SoanCau';
import KhoDuKien from './KhoDuKien';
import PhanBienDuLieu from './PhanBienDuLieu';
import BaiMoi from './BaiMoi';
import { useAdminUser } from './AdminContext';
import '@/styles/adm.css';
import '@/styles/nd.css';

const TO: { code: SubjectCode; name: string; icon: typeof Calculator }[] = [
  { code: 'toan', name: 'Tổ Toán', icon: Calculator },
  { code: 'tieng-viet', name: 'Tổ Tiếng Việt', icon: PenLine },
  { code: 'tieng-anh', name: 'Tổ Tiếng Anh', icon: Languages },
];
const TABS = [
  { k: 'tong-quan', label: 'Tổng quan' }, { k: 'bai', label: 'Bài & câu hỏi' }, { k: 'moi', label: 'Mới cập nhật' },
  { k: 'soan', label: 'Soạn mới' }, { k: 'duyet', label: 'Chờ duyệt' }, { k: 'phan-bien', label: 'Phản biện dữ liệu' }, { k: 'de', label: 'Đề định kỳ' },
] as const;
type Tab = (typeof TABS)[number]['k'];
type Mode = 'ma-tran' | 'du-kien' | 'bai-moi';
const MODES: Mode[] = ['ma-tran', 'du-kien', 'bai-moi'];

export default function ToChuyenMon() {
  const me = useAdminUser();
  const router = useRouter();
  const params = useSearchParams();
  const mon = (TO.some((t) => t.code === params.get('mon')) ? params.get('mon') : 'toan') as SubjectCode;
  const tab = (TABS.some((t) => t.k === params.get('tab')) ? params.get('tab') : 'tong-quan') as Tab;
  const [mode, setMode] = useState<Mode>(MODES.includes(params.get('cach') as Mode) ? (params.get('cach') as Mode) : 'ma-tran');
  const cach = params.get('cach');
  useEffect(() => { if (MODES.includes(cach as Mode)) setMode(cach as Mode); }, [cach]); // bấm "Vá bài này" khi đang ở trang
  const bai = params.get('bai') ?? undefined;
  const cap = Number(params.get('cap')) || undefined;
  const go = (m: SubjectCode, t: Tab) => router.replace(`/quan-tri/to-chuyen-mon?mon=${m}&tab=${t}`, { scroll: false });

  if (!me.isAdmin) return <p className="adm-alert is-error">Chỉ quản trị viên hệ thống vào được Tổ chuyên môn.</p>;
  const to = TO.find((t) => t.code === mon)!;

  return (
    <div className="adm-stack nd">
      <div className="adm-head nd-head">
        <div>
          <h1>Tổ chuyên môn</h1>
          <p>Soạn, phản biện, duyệt câu hỏi và đề theo từng môn — căn cứ Chương trình GDPT 2018 (yêu cầu cần đạt từng bài) và Thông tư 27/2020 (đề định kỳ 3 mức). Mọi câu qua máy kiểm trước khi đến tay học sinh.</p>
        </div>
      </div>

      <div className="nd-to" role="tablist" aria-label="Chọn tổ">
        {TO.map((t) => (
          <button key={t.code} type="button" role="tab" aria-selected={t.code === mon} className={t.code === mon ? 'is-on' : ''} onClick={() => go(t.code, tab)}>
            <t.icon size={18} aria-hidden="true" /> {t.name}
          </button>
        ))}
      </div>
      <div className="nd-tabs" role="tablist" aria-label={`Việc của ${to.name}`}>
        {TABS.map((t) => (
          <button key={t.k} type="button" role="tab" aria-selected={tab === t.k} className={tab === t.k ? 'is-on' : ''} onClick={() => go(mon, t.k)}>{t.label}</button>
        ))}
      </div>

      {(['tong-quan', 'bai', 'moi', 'duyet'] as Tab[]).includes(tab) && <NoiDungHoc key={`${mon}-${tab}`} embed={{ subject: mon, tab: tab as NoiDungTab }} />}

      {tab === 'soan' && <>
        <div className="nd-mode">
          <button type="button" className={`adm-btn${mode === 'ma-tran' ? ' is-primary' : ''}`} onClick={() => setMode('ma-tran')}><Wand2 size={16} aria-hidden="true" /> Soạn theo ma trận</button>
          <button type="button" className={`adm-btn${mode === 'du-kien' ? ' is-primary' : ''}`} onClick={() => setMode('du-kien')}><Database size={16} aria-hidden="true" /> Nhập nhanh dữ kiện</button>
          <button type="button" className={`adm-btn${mode === 'bai-moi' ? ' is-primary' : ''}`} onClick={() => setMode('bai-moi')}><BookPlus size={16} aria-hidden="true" /> Bài / chuyên đề mới</button>
          <Link className="adm-btn" href="/quan-tri/tro-ly-claude"><Bot size={16} aria-hidden="true" /> Giao Claude soạn nháp</Link>
        </div>
        <p className="adm-muted nd-hint">
          {mode === 'ma-tran'
            ? 'Soạn theo ma trận dạng × cấp L1–L5 cho một bài: tạo mẫu đề bài, nạp file kết quả, máy kiểm từng câu, gắn hình, lưu nháp / xuất bản.'
            : mode === 'du-kien'
              ? 'Dữ kiện “câu hỏi | đáp án | sai 1 | sai 2” cho bài còn ít câu: đã duyệt thì được nạp vào app mỗi Chủ nhật và bộ sinh câu tự ghép thành nhiều đề.'
              : 'Khai báo bài theo sách mà app chưa có, theo dõi độ đủ câu L1–L5 của bài mới và chuyên đề mới, xuất bản khi đủ.'}
        </p>
        {mode === 'ma-tran' && <SoanCau key={`${mon}-${bai ?? ''}`} />}
        {mode === 'du-kien' && <KhoDuKien key={`${mon}-${bai ?? ''}-${cap ?? ''}`} embedSubject={mon} initLesson={bai} initLevel={cap} />}
        {mode === 'bai-moi' && <BaiMoi key={mon} subject={mon} />}
      </>}

      {tab === 'phan-bien' && <PhanBienDuLieu key={mon} subject={mon} />}
      {tab === 'de' && <DeDinhKy subject={mon} />}
    </div>
  );
}

/** Độ phủ câu theo 3 mức Thông tư 27 cho từng khối × học kì — để tổ biết đủ câu ra đề định kỳ chưa */
function DeDinhKy({ subject }: { subject: SubjectCode }) {
  const [ready, setReady] = useState(0);
  useEffect(() => { let live = true; Promise.all([1, 2, 3, 4, 5].map((g) => loadGrade(g))).then(() => live && setReady((v) => v + 1)); return () => { live = false; }; }, []);
  const rows = useMemo(() => {
    const out: { grade: number; hk: number; lessons: number; m: number[]; gen: number; lackM3: string[] }[] = [];
    for (const grade of [1, 2, 3, 4, 5]) for (const hk of [1, 2]) {
      const ls = CONTENT_LIVE.filter((l) => l.grade === grade && l.subject === subject && (l.semester ?? 1) === hk && l.kind !== 'review' && !/^nc\d-/.test(l.id));
      if (!ls.length) continue;
      const m = [0, 0, 0];
      const lackM3: string[] = [];
      let gen = 0;
      for (const l of ls) {
        const g = Boolean(generatorFor(l.id));
        if (g) gen++;
        const own = l.questions;
        m[0] += own.filter((q) => q.level <= 2).length;
        m[1] += own.filter((q) => q.level === 3).length;
        const m3 = own.filter((q) => q.level >= 4).length;
        m[2] += m3;
        if (!m3 && !g) lackM3.push(l.title);
      }
      out.push({ grade, hk, lessons: ls.length, m, gen, lackM3 });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject, ready]);

  return (
    <>
      <section className="adm-card nd-card">
        <h2>Đề định kỳ theo Thông tư 27/2020</h2>
        <p className="adm-muted">Đề kiểm tra định kỳ gồm câu ở 3 mức: <b>Mức 1</b> nhận biết, nhắc lại (cấp L1–L2 của app) · <b>Mức 2</b> kết nối, sắp xếp (L3) · <b>Mức 3</b> vận dụng giải quyết vấn đề (L4–L5). Giáo viên ra đề theo ma trận, chia câu theo số tiết đã dạy, tạo đề A/B và xuất Word ở <i>Lớp › Đề kiểm tra</i>. Tổ trưởng chốt lịch kiểm tra định kỳ từng khối theo quy định hiện hành.</p>
      </section>
      <section className="adm-card nd-card">
        <h2>Độ phủ câu theo mức · từng khối, học kì</h2>
        {rows.length === 0 && <p className="adm-muted">Đang nạp bài của 5 khối…</p>}
        {rows.length > 0 && (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Khối · HK</th><th>Bài</th><th>Có bộ sinh câu</th><th>Câu M1</th><th>Câu M2</th><th>Câu M3</th><th>Bài chưa có câu M3</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={`${r.grade}-${r.hk}`}>
                    <td>Lớp {r.grade} · HK{r.hk}</td><td>{r.lessons}</td><td>{r.gen}/{r.lessons}</td>
                    <td>{r.m[0]}</td><td>{r.m[1]}</td><td>{r.m[2]}</td>
                    <td>{r.lackM3.length ? <span className="nd-b nd-warn" title={r.lackM3.join('\n')}>{r.lackM3.length} bài</span> : <span className="nd-b nd-ok">đủ</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="adm-muted nd-foot">Câu M1–M3 đếm câu soạn sẵn và câu soạn thêm đã xuất bản; bài có bộ sinh câu còn sinh thêm câu mới ở mọi mức khi ra đề. Bài “chưa có câu M3” không có bộ sinh — ưu tiên soạn thêm câu L4–L5 ở tab Soạn mới.</p>
      </section>
    </>
  );
}
