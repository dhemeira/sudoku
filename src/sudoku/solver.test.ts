import { describe, it, expect } from 'vitest';
import { Grid } from './grid';
import { solveRandom, countSolutions } from './solver';

function baseSolution(): number[] {
  return Array.from({ length: 81 }, (_, i) => {
    const r = Math.floor(i / 9);
    const c = i % 9;
    return ((r * 3 + Math.floor(r / 3) + c) % 9) + 1;
  });
}

describe('solveRandom', () => {
  it('fills in the one correct value for a grid missing a single cell', () => {
    const solved = baseSolution();
    const givens = solved.map((value, index) => ({ index, value })).filter((g) => g.index !== 40);
    const result = solveRandom(Grid.fromGivens(givens));
    expect(result).not.toBeNull();
    expect(result?.cells.map((c) => c.value)).toEqual(solved);
  });

  it('returns a fully-valid completion for an empty grid', () => {
    const result = solveRandom(Grid.empty());
    expect(result).not.toBeNull();
    for (const unit of Grid.units()) {
      const values = unit.map((i) => result?.cells[i].value);
      expect(new Set(values)).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]));
    }
  });

  it('returns null for a contradictory grid', () => {
    const grid = Grid.fromGivens([
      { index: 0, value: 5 },
      { index: 1, value: 5 },
    ]);
    expect(solveRandom(grid)).toBeNull();
  });
});

describe('countSolutions', () => {
  it('finds exactly one solution for a grid missing a single cell', () => {
    const solved = baseSolution();
    const givens = solved.map((value, index) => ({ index, value })).filter((g) => g.index !== 40);
    expect(countSolutions(Grid.fromGivens(givens))).toBe(1);
  });

  it('caps out at the requested count for a wide-open grid', () => {
    expect(countSolutions(Grid.empty(), 2)).toBe(2);
  });
});
