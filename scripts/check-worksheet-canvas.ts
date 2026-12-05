import assert from 'node:assert/strict';
import { createCanvasHistory, pushCanvasHistory, undoCanvas, redoCanvas, moveElement, resizeElement, updateElement } from '../src/lib/worksheet/canvas';
import type { WsDeck, WsPromptEl } from '../src/lib/worksheet/types';

const element: WsPromptEl = {
  id: 'q1', kind: 'prompt', x: 100, y: 120, w: 240, h: 100,
  num: '1', mascot: 'star', text: 'Câu hỏi kiểm thử',
  questionSource: { provider: 'app', questionId: 'source-1' },
  questionSnapshot: { type: 'text', prompt: 'Câu hỏi kiểm thử', options: [], answer: { value: 1 } },
};
const deck: WsDeck = {
  id: 'deck-test', title: 'Kiểm thử Studio', updatedAt: '2026-12-06T00:00:00.000Z',
  pages: [{ id: 'page-1', theme: 'green', showStudentBar: false, elements: [element] }],
};
const moved = moveElement(element, 180, 210);
assert.equal(moved.x, 180);
assert.equal(moved.y, 210);
const resized = resizeElement(moved, 320, 140);
assert.equal(resized.w, 320);
assert.equal(resized.h, 140);
const bounded = resizeElement(resized, 9999, 9999);
assert.ok(bounded.x + bounded.w <= 794);
assert.ok(bounded.y + bounded.h <= 1123);
const locked = moveElement({ ...element, lock: true }, 500, 500);
assert.equal(locked.x, element.x);
assert.equal(locked.y, element.y);

let history = createCanvasHistory(deck);
const next = updateElement(deck, 'page-1', 'q1', e => moveElement(e, 180, 210));
history = pushCanvasHistory(history, next);
const afterSecond = updateElement(next, 'page-1', 'q1', e => resizeElement(e, 320, 140));
history = pushCanvasHistory(history, afterSecond);
assert.equal(history.present.pages[0].elements[0].w, 320);
history = undoCanvas(history);
assert.equal(history.present.pages[0].elements[0].w, 240);
assert.equal(history.present.pages[0].elements[0].x, 180);
history = undoCanvas(history);
assert.equal(history.present.pages[0].elements[0].x, 100);
history = redoCanvas(history);
history = redoCanvas(history);
assert.equal(history.present.pages[0].elements[0].x, 180);
assert.equal(history.present.pages[0].elements[0].w, 320);
const restoredElement = history.present.pages[0].elements[0];
assert.equal(restoredElement.kind, 'prompt');
if (restoredElement.kind !== 'prompt') {
  throw new Error('Expected the restored canvas element to remain a prompt.');
}
assert.equal(restoredElement.questionSource?.questionId, 'source-1');
assert.equal(restoredElement.questionSnapshot?.prompt, 'Câu hỏi kiểm thử');
console.log('Worksheet canvas regression checks passed.');
