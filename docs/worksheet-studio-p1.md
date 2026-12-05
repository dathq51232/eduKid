# Studio phiếu — P1 Canvas Foundation

## Baseline and visual direction

- Base branch: `feat/studio-phieu` (existing Studio implementation; this branch does not replace it).
- Theme: EduChain green + white.
- Density: balanced.
- Canvas: A4 portrait, 794 × 1123 CSS px at 96 DPI.
- Layout: top command bar, left content library, central page canvas, right properties inspector.

## P1 behavior contract

1. Page coordinates are local to each A4 page and clamped to its printable bounds.
2. Locked elements cannot be moved, resized, edited, duplicated, or reordered.
3. Duplicate creates a new element ID and a deep copy of the element payload.
4. Delete removes only the canvas instance; it never deletes the source question.
5. Page add/remove and z-order changes are immutable document transformations.
6. Undo/redo stores document snapshots, clears the redo stack after a new edit, and caps history at 80 snapshots by default.
7. Question source and snapshot metadata travel with a duplicated instance as copied data. Canvas operations never call question-bank write APIs.
8. Operations are pure/immutable: the input deck and its nested page/element arrays are not mutated.

## Implementation

`src/lib/worksheet/canvas.ts` provides reusable typed operations:

- Bounds: `normalizeBounds`, `moveElement`, `resizeElement`, `patchElement`
- Instance lifecycle: `duplicateElement`, `duplicateElements`, `removeElements`
- Locking and layers: `setElementLocked`, `reorderElement`
- Pages: `addPage`, `removePage`
- History: `createCanvasHistory`, `pushCanvasHistory`, `undoCanvas`, `redoCanvas`, `canUndoCanvas`, `canRedoCanvas`

## Data safety

- No Supabase migration or schema change is included.
- No existing question-bank row is updated or deleted.
- No existing deck is rewritten by this helper module.
- Existing `WsDeck` and its legacy `document` payload remain intact; this module operates on the existing type model.
- The current Studio UI, persistence adapter, and export paths remain in place for a later integration pass.

## Acceptance checks for the UI integration

- A4 page can be selected and navigated across multiple pages.
- Move/resize respects page bounds; locked elements remain stationary.
- Duplicate gets a distinct ID; delete affects only the selected instance.
- Undo/redo restores full page and element state, including source snapshots.
- Save/reopen preserves element positions, dimensions, locks, ordering, and page count.
- Print/PDF output remains A4 and is not affected by editor-only selection state.

## Verification status

The GitHub connector was used to add this foundation to a dedicated branch. It does not execute the repository's local npm scripts or browser tests. Run `npm run typecheck`, `npm run lint`, `npm run build`, and the worksheet/deck checks in a local checkout before merging.
