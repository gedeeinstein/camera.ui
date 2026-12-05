import { CAMVIEW_CUSTOM_GRID_SIZE, patchPreferencesCamviewViewsLayout, userPreferencesCamviewViewsLayout } from '@shared/types';
import { describe, expect, it } from 'vitest';

import { templateCards, viewCards } from '../src/components/CuiCameraViewDnD/tiles.js';
import { camviewShape, DEFAULT_LAYOUTS, defaultLayoutOf, GRID_SCALE, gridInfoOf, slotCountOf, VIEW_GRID_INFO } from '../src/components/CuiCameraViewDnD/types.js';

import type { DBCamera } from '@shared/types';

const view = { name: 'Cameras', type: 'view', cameras: [] } as const;

describe('Camview custom grid validation', () => {
  it('accepts a custom grid on the 64-camera size and presets without one', () => {
    expect(userPreferencesCamviewViewsLayout.safeParse({ ...view, viewSize: CAMVIEW_CUSTOM_GRID_SIZE, grid: { rows: 3, columns: 5 } }).success).toBe(true);
    expect(userPreferencesCamviewViewsLayout.safeParse({ ...view, viewSize: 16, grid: null }).success).toBe(true);
    expect(userPreferencesCamviewViewsLayout.safeParse({ ...view, viewSize: 16 }).success).toBe(true);
  });

  it.each([0, -1, 9, 2.5])('rejects invalid custom dimensions (%s)', (dimension) => {
    const layout = { ...view, viewSize: CAMVIEW_CUSTOM_GRID_SIZE };
    expect(userPreferencesCamviewViewsLayout.safeParse({ ...layout, grid: { rows: dimension, columns: 2 } }).success).toBe(false);
    expect(userPreferencesCamviewViewsLayout.safeParse({ ...layout, grid: { rows: 2, columns: dimension } }).success).toBe(false);
  });

  it('lets a patch set or clear the grid', () => {
    expect(patchPreferencesCamviewViewsLayout.safeParse({ grid: { rows: 2, columns: 7 } }).success).toBe(true);
    expect(patchPreferencesCamviewViewsLayout.safeParse({ grid: null }).success).toBe(true);
  });
});

describe('Camview shapes', () => {
  it('leaves presets unchanged', () => {
    for (const size of [1, 4, 16, 46, 64]) {
      expect(camviewShape(size, null)).toBe(size);
      expect(gridInfoOf(size)).toEqual(VIEW_GRID_INFO[size]);
      expect(defaultLayoutOf(size)).toEqual(DEFAULT_LAYOUTS[size]);
      expect(slotCountOf(size)).toBe(size);
    }
  });

  it('lays out a rows x columns grid of equal tiles', () => {
    const shape = camviewShape(CAMVIEW_CUSTOM_GRID_SIZE, { rows: 3, columns: 5 });
    expect(shape).toBe('3x5');
    expect(slotCountOf(shape)).toBe(15);
    expect(gridInfoOf(shape)).toEqual({ cols: 5 * GRID_SCALE, rows: 3 * GRID_SCALE });

    const layout = defaultLayoutOf(shape);
    expect(layout).toHaveLength(15);
    expect(layout.every(({ w, h }) => w === GRID_SCALE && h === GRID_SCALE)).toBe(true);
    expect(layout[14]).toEqual({ x: 4 * GRID_SCALE, y: 2 * GRID_SCALE, w: GRID_SCALE, h: GRID_SCALE });
  });

  it('places assigned cameras in their custom grid slots', () => {
    const cameras = [{ _id: 'a' }, { _id: 'b' }] as DBCamera[];
    const cards = viewCards(
      '2x3',
      { ...view, _id: 'v', viewSize: CAMVIEW_CUSTOM_GRID_SIZE, grid: { rows: 2, columns: 3 }, cameras: [{ index: 0, cameraId: 'a' }, { index: 5, cameraId: 'b' }] },
      cameras,
      {},
      false,
    );
    expect(cards).toHaveLength(6);
    expect(cards[5]).toMatchObject({ lastDroppedCamera: { _id: 'b' }, x: 2 * GRID_SCALE, y: GRID_SCALE });
  });

  it('keeps cameras in order when the grid shrinks', () => {
    const cameras = ['a', 'b', 'c', 'd'].map((_id) => ({ _id })) as DBCamera[];
    const before = viewCards('2x2', { ...view, _id: 'v', viewSize: 64, cameras: cameras.map((c, index) => ({ index, cameraId: c._id })) }, cameras, {}, false);
    const after = templateCards(before, '1x3', false);
    expect(after.map((card) => card.lastDroppedCamera?._id)).toEqual(['a', 'b', 'c']);
  });
});
