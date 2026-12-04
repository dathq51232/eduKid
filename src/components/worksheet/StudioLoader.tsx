'use client';

// Nạp động Studio phiếu (trình soạn nặng, chỉ chạy ở trình duyệt) — trang lớp không phải tải trước.
import dynamic from 'next/dynamic';

const WorksheetStudio = dynamic(() => import('./WorksheetStudio'), {
  ssr: false,
  loading: () => <p style={{ padding: 24, fontWeight: 700 }}>Đang mở Studio phiếu…</p>,
});

export default function StudioLoader(props: { classId: string; className: string }) {
  return <WorksheetStudio {...props} />;
}
