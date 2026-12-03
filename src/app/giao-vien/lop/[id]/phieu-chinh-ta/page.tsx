import { redirect } from 'next/navigation';

// Phiếu chính tả đã gộp vào Phiếu bài tập (môn Tiếng Việt › Loại phiếu: Phiếu chính tả). Link cũ chuyển sang đó.
export default async function SpellingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/giao-vien/lop/${encodeURIComponent(id)}/phieu-bai-tap?mon=tieng-viet&loai=chinh-ta`);
}
