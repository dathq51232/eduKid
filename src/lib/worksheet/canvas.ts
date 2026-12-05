import { PH, PW, wsUid, type WsDeck, type WsEl, type WsPage } from './types';

/**
 * Pure, immutable operations for the A4 worksheet canvas.
 * Coordinates are page-local CSS pixels at 96 DPI (A4 portrait: 794 × 1123).
 * Question source/snapshot payloads are copied as data and never written back
 * to the question bank by any operation in this module.
 */
export type CanvasSelection = { pageId: string; elementIds: string[] };
export type CanvasPoint = { x: number; y: number };
export type CanvasSize = { w: number; h: number };
export type CanvasBounds = { x: number; y: number; w: number; h: number };
export type CanvasHistory<T> = {
  past: T[];
  present: T;
  future: T[];
  limit: number;
};

const MIN_SIZE = 24;
const clone = <T,>(value: T): T => structuredClone(value);
const finite = (n: number, fallback = 0) => Number.isFinite(n) ? n : fallback;
const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), Math.max(min, max));

export function normalizeBounds(bounds: CanvasBounds, pageWidth = PW, pageHeight = PH): CanvasBounds {
  const w = clamp(finite(bounds.w, MIN_SIZE), MIN_SIZE, pageWidth);
  const h = clamp(finite(bounds.h, MIN_SIZE), MIN_SIZE, pageHeight);
  return {
    x: clamp(finite(bounds.x), 0, pageWidth - w),
    y: clamp(finite(bounds.y), 0, pageHeight - h),
    w,
    h,
  };
}

export function moveElement<T extends WsEl>(element: T, point: CanvasPoint): T {
  if (element.lock) return element;
  const b = normalizeBounds({ x: point.x, y: point.y, w: element.w, h: element.h });
  return { ...element, ...b } as T;
}

export function resizeElement<T extends WsEl>(element: T, size: CanvasSize, anchor: CanvasPoint = { x: element.x, y: element.y }): T {
  if (element.lock) return element;
  const b = normalizeBounds({ x: anchor.x, y: anchor.y, w: size.w, h: size.h });
  return { ...element, ...b } as T;
}

export function patchElement<T extends WsEl>(element: T, patch: Partial<T>): T {
  if (element.lock) return element;
  const next = { ...element, ...clone(patch), id: element.id } as T;
  const bounds = normalizeBounds({ x: next.x, y: next.y, w: next.w, h: next.h });
  return { ...next, ...bounds } as T;
}

export function duplicateElement<T extends WsEl>(element: T, offset: CanvasPoint = { x: 20, y: 20 }): T {
  const copy = clone(element);
  return {
    ...copy,
    id: wsUid(),
    x: clamp(element.x + finite(offset.x), 0, PW - element.w),
    y: clamp(element.y + finite(offset.y), 0, PH - element.h),
    lock: false,
  } as T;
}

export function setElementLocked<T extends WsEl>(element: T, locked: boolean): T {
  return { ...element, lock: locked } as T;
}

export function updatePage(deck: WsDeck, pageId: string, updater: (page: WsPage) => WsPage): WsDeck {
  let found = false;
  const pages = deck.pages.map((page) => {
    if (page.id !== pageId) return page;
    found = true;
    return updater(page);
  });
  return found ? { ...deck, pages, updatedAt: new Date().toISOString() } : deck;
}

export function updateElement(deck: WsDeck, pageId: string, elementId: string, updater: (element: WsEl) => WsEl): WsDeck {
  return updatePage(deck, pageId, (page) => ({
    ...page,
    elements: page.elements.map((element) => element.id === elementId ? updater(element) : element),
  }));
}

export function removeElements(deck: WsDeck, pageId: string, elementIds: string[]): WsDeck {
  const ids = new Set(elementIds);
  return updatePage(deck, pageId, (page) => ({
    ...page,
    elements: page.elements.filter((element) => !ids.has(element.id)),
  }));
}

export function duplicateElements(deck: WsDeck, pageId: string, elementIds: string[]): { deck: WsDeck; createdIds: string[] } {
  const ids = new Set(elementIds);
  const sourcePage = deck.pages.find((page) => page.id === pageId);
  if (!sourcePage) return { deck, createdIds: [] };
  const copies = sourcePage.elements.filter((element) => ids.has(element.id) && !element.lock).map((element) => duplicateElement(element));
  if (!copies.length) return { deck, createdIds: [] };
  const next = updatePage(deck, pageId, (page) => ({ ...page, elements: [...page.elements, ...copies] }));
  return { deck: next, createdIds: copies.map((element) => element.id) };
}

export function addPage(deck: WsDeck, afterPageId?: string): WsDeck {
  const page: WsPage = {
    id: wsUid(),
    theme: deck.pages[0]?.theme ?? 'green',
    showStudentBar: false,
    elements: [],
  };
  const index = afterPageId ? deck.pages.findIndex((item) => item.id === afterPageId) : deck.pages.length - 1;
  const pages = [...deck.pages];
  pages.splice(index < 0 ? pages.length : index + 1, 0, page);
  return { ...deck, pages, updatedAt: new Date().toISOString() };
}

export function removePage(deck: WsDeck, pageId: string): WsDeck {
  if (deck.pages.length <= 1) return deck;
  const pages = deck.pages.filter((page) => page.id !== pageId);
  return pages.length === deck.pages.length ? deck : { ...deck, pages, updatedAt: new Date().toISOString() };
}

export function reorderElement(deck: WsDeck, pageId: string, elementId: string, direction: 'forward' | 'backward' | 'front' | 'back'): WsDeck {
  return updatePage(deck, pageId, (page) => {
    const from = page.elements.findIndex((element) => element.id === elementId);
    if (from < 0 || page.elements[from].lock) return page;
    const elements = [...page.elements];
    const [element] = elements.splice(from, 1);
    const to = direction === 'front' ? elements.length
      : direction === 'back' ? 0
      : clamp(from + (direction === 'forward' ? 1 : -1), 0, elements.length);
    elements.splice(to, 0, element);
    return { ...page, elements };
  });
}

export function createCanvasHistory<T>(initial: T, limit = 80): CanvasHistory<T> {
  return { past: [], present: clone(initial), future: [], limit: Math.max(1, limit) };
}

export function pushCanvasHistory<T>(history: CanvasHistory<T>, next: T): CanvasHistory<T> {
  if (JSON.stringify(history.present) === JSON.stringify(next)) return history;
  return {
    past: [...history.past, history.present].slice(-history.limit),
    present: clone(next),
    future: [],
    limit: history.limit,
  };
}

export function undoCanvas<T>(history: CanvasHistory<T>): CanvasHistory<T> {
  if (!history.past.length) return history;
  const previous = history.past[history.past.length - 1];
  return {
    ...history,
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redoCanvas<T>(history: CanvasHistory<T>): CanvasHistory<T> {
  if (!history.future.length) return history;
  const [next, ...future] = history.future;
  return {
    ...history,
    past: [...history.past, history.present].slice(-history.limit),
    present: next,
    future,
  };
}

export function canUndoCanvas(history: CanvasHistory<unknown>): boolean {
  return history.past.length > 0;
}

export function canRedoCanvas(history: CanvasHistory<unknown>): boolean {
  return history.future.length > 0;
}
