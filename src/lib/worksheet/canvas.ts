import { PH, PW, wsUid, type WsDeck, type WsEl, type WsPage } from './types';

export type CanvasHistory<T> = { past: T[]; present: T; future: T[]; limit: number };
const copy = <T,>(value: T): T => structuredClone(value);
const clamp = (n: number, min: number, max: number) => Math.min(Math.max(Number.isFinite(n) ? n : min, min), max);

export function normalizeBounds(b: {x:number;y:number;w:number;h:number}) {
  const w=clamp(b.w,24,PW), h=clamp(b.h,24,PH);
  return {x:clamp(b.x,0,PW-w),y:clamp(b.y,0,PH-h),w,h};
}
export function moveElement<T extends WsEl>(e:T,x:number,y:number):T {
  return e.lock ? e : {...e,...normalizeBounds({x,y,w:e.w,h:e.h})} as T;
}
export function resizeElement<T extends WsEl>(e:T,w:number,h:number):T {
  return e.lock ? e : {...e,...normalizeBounds({x:e.x,y:e.y,w,h})} as T;
}
export function updatePage(deck:WsDeck,pageId:string,fn:(page:WsPage)=>WsPage):WsDeck {
  return {...deck,pages:deck.pages.map(p=>p.id===pageId?fn(p):p),updatedAt:new Date().toISOString()};
}
export function updateElement(deck:WsDeck,pageId:string,id:string,fn:(el:WsEl)=>WsEl):WsDeck {
  return updatePage(deck,pageId,p=>({...p,elements:p.elements.map(e=>e.id===id?fn(e):e)}));
}
export function duplicateElement<T extends WsEl>(e:T):T {
  return {...copy(e),id:wsUid(),x:clamp(e.x+20,0,PW-e.w),y:clamp(e.y+20,0,PH-e.h),lock:false} as T;
}
export function removeElement(deck:WsDeck,pageId:string,id:string):WsDeck {
  return updatePage(deck,pageId,p=>({...p,elements:p.elements.filter(e=>e.id!==id)}));
}
export function addPage(deck:WsDeck,afterId?:string):WsDeck {
  const page:WsPage={id:wsUid(),theme:'green',showStudentBar:false,elements:[]};
  const pages=[...deck.pages],i=afterId?pages.findIndex(p=>p.id===afterId):pages.length-1;
  pages.splice(i<0?pages.length:i+1,0,page);
  return {...deck,pages,updatedAt:new Date().toISOString()};
}
export function createCanvasHistory<T>(initial:T,limit=80):CanvasHistory<T> {
  return {past:[],present:copy(initial),future:[],limit};
}
export function pushCanvasHistory<T>(h:CanvasHistory<T>,next:T):CanvasHistory<T> {
  if(JSON.stringify(h.present)===JSON.stringify(next))return h;
  return {...h,past:[...h.past,h.present].slice(-h.limit),present:copy(next),future:[]};
}
export function undoCanvas<T>(h:CanvasHistory<T>):CanvasHistory<T> {
  if(!h.past.length)return h;
  return {...h,past:h.past.slice(0,-1),present:h.past[h.past.length-1],future:[h.present,...h.future]};
}
export function redoCanvas<T>(h:CanvasHistory<T>):CanvasHistory<T> {
  if(!h.future.length)return h;
  return {...h,past:[...h.past,h.present].slice(-h.limit),present:h.future[0],future:h.future.slice(1)};
}
