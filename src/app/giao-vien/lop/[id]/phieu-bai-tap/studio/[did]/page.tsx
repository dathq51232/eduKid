import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import LearnHeader from '@/components/LearnHeader';
import NotConfigured from '@/components/classroom/NotConfigured';
import WorksheetStudio from '@/components/exams/WorksheetStudio';
import {loadClassPage} from '@/lib/classroom/class-page';
import type {WsDeck} from '@/lib/worksheet/types';

export const metadata:Metadata={title:'Studio phiếu · EduChain Kids',robots:{index:false}};
export const dynamic='force-dynamic';
export default async function WorksheetStudioPage({params}:{params:Promise<{id:string;did:string}>}) {
 const {id,did}=await params;
 const p=await loadClassPage(id,'phieu-bai-tap');
 if(p.state==='not_configured')return <><LearnHeader/><main className="dash wrap"><NotConfigured title="Studio phiếu"/></main></>;
 if(!/^[0-9a-f-]{36}$/i.test(did))notFound();
 const {data}=await p.supabase.from('slide_decks').select('id,title,data,class_id').eq('id',did).eq('class_id',id).maybeSingle();
 if(!data)notFound();
 const row=data as {id:string;title:string;data:WsDeck&{studioType?:string};class_id:string|null};
 if(row.data?.studioType!=='worksheet'||!Array.isArray(row.data.pages))notFound();
 return <WorksheetStudio deckId={row.id} classId={id} initial={row.data}/>;
}
