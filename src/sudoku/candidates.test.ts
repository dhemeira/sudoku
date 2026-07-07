import { describe, it, expect } from 'vitest';
import { Grid } from './grid';
import { computeCandidates } from './candidates';

describe('computeCandidates', () => {
  it('gives every empty cell all 9 digits on an empty grid', () => {
    const candidates = computeCandidates(Grid.empty());
    expect(candidates).toHaveLength(81);
    for (const cell of candidates) expect(cell).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]));
  });

  it('gives filled cells no candidates', () => {
    const grid = Grid.fromGivens([{ index: 0, value: 5 }]);
    const candidates = computeCandidates(grid);
    expect(candidates[0]).toEqual(new Set());
  });

  it('removes digits already present among row/col/box peers', () => {
    // index 0 is row0/col0/box0. Placing 5 at index1 (row0), 6 at index9 (col0),
    // and 7 at index10 (box0) should all remove those digits from index0's candidates.
    const grid = Grid.fromGivens([
      { index: 1, value: 5 },
      { index: 9, value: 6 },
      { index: 10, value: 7 },
    ]);
    const candidates = computeCandidates(grid);
    expect(candidates[0]).toEqual(new Set([1, 2, 3, 4, 8, 9]));
  });
});
