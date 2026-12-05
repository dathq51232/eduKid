import { redirect } from 'next/navigation';
export default async function WorksheetLibraryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/giao-vien/lop/${id}/de-kiem-tra?openLibrary=1`);
}
