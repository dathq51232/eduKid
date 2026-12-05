'use client';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import type {CSSProperties,PointerEvent} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/client';
import {PW,PH,WS_THEMES,type WsDeck,type WsPage,type WsEl} from '@/lib/worksheet/types';
import {addPage,createCanvasHistory,pushCanvasHistory,redoCanvas,undoCanvas,moveElement,resizeElement,updateElement,duplicateElement,removeElement,type CanvasHistory} from '@/lib/worksheet/canvas';

function elementText(e:WsEl):string {
 switch(e.kind){
 case 'prompt':case 'text':case 'ribbon':return e.text;
 case 'header':return e.title+' '+(e.sub??'');
 case 'mcq':return e.items.flatMap(x=>x.opts).join('     ');
 case 'tf_table':return e.rows.join('\n');
 case 'pills':return e.items.join('     ');
 case 'match':return [...e.leftItems.map(x=>x.label),...e.rightItems.map(x=>x.label)].join('     ');
 case 'table':return e.cells.map(r=>r.join(' | ')).join('\n');
 case 'lines':return '................................................................................';
 case 'fill_cards':return e.items.map(x=>x.caption).join('     ');
 case 'train':return e.cars.join(' — ');
 case 'calc_card':return e.lines.join('     ');
 case 'write_circles':return e.groups.map(x=>x.badgeText).join('     ');
 case 'odd_one':return e.words.join('     ');
 case 'img':return e.svgKind?'◇ Hình minh họa':'';
 }
}
type Drag={pageId:string;id:string;mode:'move'|'resize';start:WsDeck;pointerX:number;pointerY:number;offsetX:number;offsetY:number;startW:number;startH:number};
const button:CSSProperties={padding:'8px 10px',border:'1px solid #d4e4d5',borderRadius:8,background:'#fff',color:'#31543a',fontSize:12,cursor:'pointer'};
const panel:CSSProperties={background:'#fff',padding:14,borderRadius:12,border:'1px solid #dce8dd'};
const hint:CSSProperties={fontSize:12,color:'#718477',lineHeight:1.55};
const field:CSSProperties={display:'block',width:'100%',boxSizing:'border-box',padding:8,border:'1px solid #dce8dd',borderRadius:7,marginTop:4,color:'#173321',background:'#fff'};
export default function WorksheetStudio({deckId,classId,initial,demoMode=false}:{deckId:string;classId:string;initial:WsDeck;demoMode?:boolean}) {
 const router=useRouter(),db=useMemo(()=>demoMode?null:createClient(),[demoMode]);
 const [deck,setDeck]=useState(initial),[active,setActive]=useState(0),[selected,setSelected]=useState<string|null>(null);
 const [status,setStatus]=useState('Đã lưu'),[zoom,setZoom]=useState(75),[grid,setGrid]=useState(true);
 const [history,setHistory]=useState<CanvasHistory<WsDeck>>(()=>createCanvasHistory(initial));
 const canvasRef=useRef<HTMLDivElement|null>(null),dragRef=useRef<Drag|null>(null),mounted=useRef(false),deckRef=useRef(deck);
 deckRef.current=deck;
 const page=deck.pages[Math.min(active,deck.pages.length-1)];
 const picked=page?.elements.find(e=>e.id===selected)??null;
 const commit=useCallback((next:WsDeck)=>{setHistory(h=>pushCanvasHistory(h,next));setDeck(next);deckRef.current=next;},[]);
 const edit=(id:string,fn:(e:WsEl)=>WsEl)=>commit(updateElement(deck,page.id,id,fn));
 useEffect(()=>{if(!mounted.current){mounted.current=true;return;}const key='educhain:worksheet-draft:'+deckId;const snapshot=JSON.stringify({...deck,studioType:'worksheet'});try{localStorage.setItem(key,snapshot);}catch{setStatus('Không tạo được bản dự phòng cục bộ');}if(demoMode){setStatus('Demo — bản nháp lưu trên trình duyệt, không đồng bộ Supabase');return;}if(!db){setStatus('Chưa cấu hình Supabase');return;}setStatus('Đang lưu…');const timer=setTimeout(async()=>{
  const {error}=await db.from('slide_decks').update({title:deck.title.slice(0,120)||'Phiếu bài tập',grade:deck.library?.grade??1,data:{...deck,studioType:'worksheet'}}).eq('id',deckId).eq('class_id',classId).select('id').single();
  if(error){setStatus('Lỗi lưu — bản nháp vẫn được giữ trên thiết bị');return;}
  try{if(localStorage.getItem(key)===snapshot)localStorage.removeItem(key);}catch{}setStatus('Đã lưu');
 },650);return()=>clearTimeout(timer)},[deck,db,deckId,classId,demoMode]);
 useEffect(()=>{const key='educhain:worksheet-draft:'+deckId;try{const raw=localStorage.getItem(key);if(raw){const backup=JSON.parse(raw) as WsDeck&{studioType?:string};if(backup.studioType==='worksheet'&&Array.isArray(backup.pages)&&String(backup.updatedAt??'')>String(initial.updatedAt??'')){setDeck(backup);setHistory(createCanvasHistory(backup));setStatus('Đã khôi phục bản nháp trên thiết bị — chưa đồng bộ');}}}catch{setStatus('Không đọc được bản nháp cục bộ');}},[deckId,initial]);
 useEffect(()=>{const warn=(ev:BeforeUnloadEvent)=>{if(status==='Đang lưu…'||status.startsWith('Lỗi lưu')){ev.preventDefault();ev.returnValue='';}};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[status]);
 const undo=useCallback(()=>{setHistory(h=>{const n=undoCanvas(h);if(n!==h)setDeck(n.present);return n;});setSelected(null);},[]);
 const redo=useCallback(()=>{setHistory(h=>{const n=redoCanvas(h);if(n!==h)setDeck(n.present);return n;});setSelected(null);},[]);
 const onKey=useCallback((ev:KeyboardEvent)=>{const t=ev.target as HTMLElement|null;if(t&&(['INPUT','TEXTAREA','SELECT'].includes(t.tagName)||t.isContentEditable))return;
  if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='z'){ev.preventDefault();if(ev.shiftKey){redo();}else{undo();}}
  else if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='y'){ev.preventDefault();redo();}
  else if((ev.key==='Delete'||ev.key==='Backspace')&&picked&&!picked.lock){ev.preventDefault();commit(removeElement(deck,page.id,picked.id));setSelected(null);}
 },[deck,page,picked,commit,undo,redo]);
 useEffect(()=>{window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[onKey]);
 const start=(ev:PointerEvent<HTMLDivElement>,el:WsEl,mode:'move'|'resize')=>{ev.stopPropagation();setSelected(el.id);if(el.lock)return;
  const r=canvasRef.current?.getBoundingClientRect();if(!r)return;const s=r.width/PW,x=(ev.clientX-r.left)/s,y=(ev.clientY-r.top)/s;
  dragRef.current={pageId:page.id,id:el.id,mode,start:deck,pointerX:x,pointerY:y,offsetX:x-el.x,offsetY:y-el.y,startW:el.w,startH:el.h};ev.currentTarget.setPointerCapture(ev.pointerId);
 };
 const move=(ev:PointerEvent<HTMLDivElement>)=>{const d=dragRef.current;if(!d)return;const r=canvasRef.current?.getBoundingClientRect();if(!r)return;
  const s=r.width/PW,x=(ev.clientX-r.left)/s,y=(ev.clientY-r.top)/s;
  setDeck(cur=>{const next=updateElement(cur,d.pageId,d.id,e=>d.mode==='move'?moveElement(e,x-d.offsetX,y-d.offsetY):resizeElement(e,d.startW+(x-d.pointerX),d.startH+(y-d.pointerY)));deckRef.current=next;return next;});
 };
 const end=()=>{const d=dragRef.current;if(!d)return;dragRef.current=null;const finalDeck=deckRef.current;setHistory(h=>({...h,past:[...h.past,d.start].slice(-h.limit),present:structuredClone(finalDeck),future:[]}));};
 const load=async()=>{if(demoMode||!db){setStatus('Chế độ demo không tải dữ liệu Supabase');return;}setStatus('Đang tải…');const {data,error}=await db.from('slide_decks').select('data').eq('id',deckId).eq('class_id',classId).single();if(error){setStatus('Không tải được dữ liệu');return;}
  const saved=data?.data as WsDeck&{studioType?:string};if(saved?.studioType==='worksheet'&&Array.isArray(saved.pages)){setDeck(saved);setHistory(createCanvasHistory(saved));setActive(0);setSelected(null);try{localStorage.removeItem('educhain:worksheet-draft:'+deckId);}catch{}setStatus('Đã tải bản lưu');}else setStatus('Bản lưu không đúng định dạng');};
 const add=()=>{const n=addPage(deck,page?.id);commit(n);setActive(n.pages.findIndex(p=>!deck.pages.some(old=>old.id===p.id)));setSelected(null);};
 const bound=(k:'x'|'y'|'w'|'h',v:number)=>{if(picked&&!picked.lock)edit(picked.id,e=>({...e,[k]:v} as WsEl));};
 return <main style={{minHeight:'100vh',background:'#f0f7f1',color:'#173321',fontFamily:'Inter,system-ui,sans-serif'}}>
 <header style={{position:'sticky',top:0,zIndex:5,background:'#fff',borderBottom:'1px solid #d7e8d8',padding:10,display:'flex',gap:9,alignItems:'center',flexWrap:'wrap'}}>
  <button style={button} onClick={()=>router.back()}>← Quay lại</button><b style={{color:'#287a42'}}>EduChain Kids / Studio phiếu</b>{demoMode&&<small style={{background:'#fff7d6',padding:'5px 8px',borderRadius:7,color:'#8a5a00'}}>DEMO · Không ghi dữ liệu thật</small>}
  <input aria-label="Tên phiếu" value={deck.title} onChange={e=>setDeck(d=>({...d,title:e.target.value,updatedAt:new Date().toISOString()}))} style={{flex:1,minWidth:100,fontSize:17,fontWeight:700,border:0,outline:'none'}}/>
  <small style={{color:status.startsWith('Lỗi')?'#b91c1c':'#64816a'}}>{status}</small>
  <button style={button} disabled={!history.past.length} onClick={undo}>↶ Hoàn tác</button><button style={button} disabled={!history.future.length} onClick={redo}>↷ Làm lại</button>
  <button style={button} onClick={load} disabled={demoMode}>Mở bản lưu</button><button style={{...button,background:'#287a42',color:'#fff'}} onClick={()=>window.print()}>In / PDF</button>
 </header>
 <div className="ws-p1-layout" style={{display:'grid',gridTemplateColumns:'210px minmax(420px,1fr) 230px',gap:14,padding:14,alignItems:'start'}}>
  <aside style={panel}><b style={{color:'#287a42'}}>Thư viện & trang</b><p style={hint}>Mỗi khối trên trang là một bản thể hiện riêng. Chỉnh sửa tại đây không ghi ngược vào ngân hàng câu hỏi.</p>
   <button style={{...button,width:'100%',background:'#eaf6ec'}} onClick={add}>＋ Thêm trang A4</button>
   <div style={{display:'grid',gap:7,marginTop:12}}>{deck.pages.map((p,i)=><button key={p.id} style={{...button,textAlign:'left',background:i===active?'#eaf6ec':'#fff',borderColor:i===active?'#2f8a4b':'#dce8dd'}} onClick={()=>{setActive(i);setSelected(null)}}>📄 Trang {i+1} · {p.elements.length} khối</button>)}</div>
   {picked&&<div style={{borderTop:'1px solid #e5eee5',marginTop:14,paddingTop:12}}><b style={{fontSize:13}}>Khối đã chọn</b>
    <button style={{...button,width:'100%',marginTop:8}} onClick={()=>{const c=duplicateElement(picked);commit({...deck,pages:deck.pages.map((p,i)=>i===active?{...p,elements:[...p.elements,c]}:p)});setSelected(c.id)}}>⧉ Nhân bản</button>
    <button style={{...button,width:'100%',marginTop:6}} onClick={()=>edit(picked.id,e=>({...e,lock:!e.lock}))}>{picked.lock?'🔓 Mở khóa':'🔒 Khóa khối'}</button>
    <button style={{...button,width:'100%',marginTop:6,color:'#b42318'}} disabled={!!picked.lock} onClick={()=>{commit(removeElement(deck,page.id,picked.id));setSelected(null)}}>Xóa khối</button>
   </div>}
  </aside>
  <section style={{minWidth:0}}>
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,marginBottom:10,flexWrap:'wrap'}}><b style={{color:'#287a42'}}>Bản thiết kế A4 · {PW} × {PH}</b>
    <div><button style={button} onClick={()=>setZoom(z=>Math.max(40,z-10))}>−</button> <small>{zoom}%</small> <button style={button} onClick={()=>setZoom(z=>Math.min(100,z+10))}>＋</button> <button style={button} onClick={()=>setGrid(g=>!g)}>{grid?'Ẩn lưới':'Hiện lưới'}</button></div>
   </div>
   <nav style={{display:'flex',gap:6,marginBottom:10}}>{deck.pages.map((p,i)=><button key={p.id} style={{...button,background:i===active?'#287a42':'#fff',color:i===active?'#fff':'#31543a'}} onClick={()=>{setActive(i);setSelected(null)}}>Trang {i+1}</button>)}</nav>
   {page&&<div style={{overflow:'auto',padding:10,background:'#e4eee5',borderRadius:14,minHeight:500}}>
    <div ref={canvasRef} onPointerDown={()=>setSelected(null)} style={{position:'relative',width:PW,height:PH,transformOrigin:'top center',transform:'scale('+(zoom/100)+')',margin:'0 auto '+(PH*(zoom/100-1))+'px',boxSizing:'border-box',padding:40,backgroundColor:'#fff',border:'1px solid #cbd5e1',boxShadow:'0 10px 28px #17332120',backgroundImage:grid?'linear-gradient(#2f8a4b0a 1px,transparent 1px),linear-gradient(90deg,#2f8a4b0a 1px,transparent 1px)':'none',backgroundSize:'20px 20px'}}>
     <div style={{position:'absolute',inset:12,border:'3px solid '+(WS_THEMES[page.theme]?.frame??'#76B947'),borderRadius:18,pointerEvents:'none'}}/>
     {page.elements.map(el=><div key={el.id} onPointerDown={ev=>start(ev,el,'move')} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      style={{position:'absolute',left:el.x,top:el.y,width:el.w,height:el.h,boxSizing:'border-box',overflow:'hidden',padding:4,cursor:el.lock?'default':'grab',touchAction:'none',userSelect:'none',whiteSpace:'pre-wrap',lineHeight:1.45,fontSize:el.kind==='header'?23:el.kind==='text'?el.size:17,fontWeight:el.kind==='header'||el.kind==='prompt'||(el.kind==='text'&&el.bold)?700:400,color:el.kind==='prompt'?(WS_THEMES[page.theme]?.accent??'#2e7d32'):el.kind==='text'?el.color:'#263449',textAlign:el.kind==='header'?'center':el.kind==='text'?el.align:'left',outline:selected===el.id?'2px solid #27934b':'1px solid transparent',background:selected===el.id?'#eaf6ec66':'transparent'}}>
       {el.kind==='prompt'?'✦ '+el.num+'. ':''}{elementText(el)}{el.kind==='prompt'&&el.questionSource?<small style={{fontSize:10,color:'#64748b'}}> · câu gốc đã liên kết</small>:null}
       {selected===el.id&&!el.lock&&<div onPointerDown={ev=>start(ev,el,'resize')} onPointerMove={move} onPointerUp={end} style={{position:'absolute',right:0,bottom:0,width:13,height:13,background:'#278a45',border:'2px solid white',borderRadius:3,cursor:'nwse-resize'}}/>}
       {selected===el.id&&el.lock&&<span style={{position:'absolute',right:3,top:1,fontSize:11}}>🔒</span>}
     </div>)}
     <small style={{position:'absolute',right:24,bottom:18,color:'#94a3b8'}}>Trang {active+1}</small>
    </div>
   </div>}
   <p style={{textAlign:'center',fontSize:12,color:'#64816a'}}>{deck.pages.length} trang · {deck.pages.reduce((n,p)=>n+p.elements.filter(e=>e.kind==='prompt').length,0)} câu hỏi · Kéo khối để di chuyển, kéo góc xanh để đổi kích thước</p>
  </section>
  <aside style={panel}><b style={{color:'#287a42'}}>Thuộc tính</b>
   <label style={{display:'block',fontSize:12,color:'#64816a',margin:'14px 0 6px'}}>Màu chủ đề</label>
   <select value={page?.theme??'green'} onChange={e=>commit({...deck,pages:deck.pages.map((p,i)=>i===active?{...p,theme:e.target.value as WsPage['theme']}:p)})} style={field}>{Object.entries(WS_THEMES).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select>
   {picked?<><div style={{borderTop:'1px solid #e5eee5',marginTop:14,paddingTop:12}}><b style={{fontSize:13}}>Khối đang chọn · {picked.kind}</b><div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:10}}>{(['x','y','w','h'] as const).map(k=><label key={k} style={{fontSize:11,color:'#64816a'}}>{k.toUpperCase()}<input type="number" disabled={!!picked.lock} value={Math.round(picked[k])} onChange={e=>bound(k,Number(e.target.value))} style={field}/></label>)}</div></div></>:<p style={hint}>Chọn một phần tử trên trang A4 để xem và chỉnh thuộc tính.</p>}
   <div style={{borderTop:'1px solid #e5eee5',marginTop:14,paddingTop:12}}><b style={{fontSize:13}}>Bảo toàn dữ liệu</b><p style={hint}>Mọi chỉnh sửa chỉ áp dụng lên bản thể hiện trong Studio. Liên kết câu hỏi gốc và snapshot được giữ nguyên.</p></div>
  </aside>
 </div>
 <div className="ws-print-document" aria-hidden="true">{deck.pages.map((printPage,printIndex)=><article className="ws-print-page" key={printPage.id} style={{position:'relative',width:PW,height:PH,boxSizing:'border-box',padding:40,background:'#fff',color:'#172033',breakAfter:printIndex===deck.pages.length-1?'auto':'page'}}><div style={{position:'absolute',inset:12,border:'3px solid '+(WS_THEMES[printPage.theme]?.frame??'#76B947'),borderRadius:18,pointerEvents:'none'}}/>{printPage.elements.map(el=><div key={el.id} style={{position:'absolute',left:el.x,top:el.y,width:el.w,height:el.h,boxSizing:'border-box',padding:4,whiteSpace:'pre-wrap',lineHeight:1.45,fontSize:el.kind==='header'?23:el.kind==='text'?el.size:17,fontWeight:el.kind==='header'||el.kind==='prompt'||(el.kind==='text'&&el.bold)?700:400,color:el.kind==='prompt'?(WS_THEMES[printPage.theme]?.accent??'#2e7d32'):el.kind==='text'?el.color:'#263449',textAlign:el.kind==='header'?'center':el.kind==='text'?el.align:'left'}}>{el.kind==='prompt'?'✦ '+el.num+'. ':''}{elementText(el)}{el.kind==='prompt'&&el.questionSource?<small style={{fontSize:10,color:'#64748b'}}> · câu gốc đã liên kết</small>:null}</div>)}<small style={{position:'absolute',right:24,bottom:18,color:'#94a3b8'}}>Trang {printIndex+1}</small></article>)}</div>
 <style>{'.ws-print-document{display:none}@media print{@page{size:A4 portrait;margin:0}html,body{margin:0!important;padding:0!important;background:#fff!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.ws-p1-layout,header{display:none!important}.ws-print-document{display:block!important}.ws-print-page{width:210mm!important;height:297mm!important;break-after:page;page-break-after:always;overflow:hidden}.ws-print-page:last-child{break-after:auto;page-break-after:auto}main{background:#fff!important}}@media(max-width:1050px){.ws-p1-layout{grid-template-columns:190px minmax(0,1fr)!important}.ws-p1-layout>aside:last-child{grid-column:1/-1}}@media(max-width:700px){.ws-p1-layout{display:flex!important;flex-direction:column}.ws-p1-layout>aside,.ws-p1-layout>section{width:100%!important;box-sizing:border-box}}@media print{header,aside,nav,section>p{display:none!important}main{background:white!important}}'}</style>
 </main>;
}
