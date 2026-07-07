import { describe, it, expect } from 'vitest';
import { Grid } from './grid';
import { Tier, TECHNIQUES, solveLogically } from './technique';
import type { Candidates } from './candidates';

function fullCandidates(): Candidates {
  return Array.from({ length: 81 }, () => new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]));
}

function run(tier: Tier, grid: Grid, candidates: Candidates) {
  const technique = TECHNIQUES.find((t) => t.tier === tier);
  if (!technique) throw new Error(`no technique registered for tier ${String(tier)}`);
  return technique.run(grid, candidates);
}

describe('findNakedSingle', () => {
  it('places a digit when only one candidate remains in a cell', () => {
    const grid = Grid.empty();
    const candidates = fullCandidates();
    candidates[0] = new Set([5]);
    const step = run(Tier.NakedSingle, grid, candidates);
    expect(step).toEqual({
      tier: Tier.NakedSingle,
      placements: [{ index: 0, digit: 5 }],
      eliminations: [],
    });
  });
});

describe('findHiddenSingle', () => {
  it('places a digit confined to one cell within a unit', () => {
    const grid = Grid.empty();
    const candidates = fullCandidates();
    candidates[3] = new Set([2, 7]);
    for (const i of [0, 1, 2, 4, 5, 6, 7, 8]) candidates[i].delete(7);
    const step = run(Tier.HiddenSingle, grid, candidates);
    expect(step).toEqual({
      tier: Tier.HiddenSingle,
      placements: [{ index: 3, digit: 7 }],
      eliminations: [],
    });
  });
});

describe('findLockedCandidates', () => {
  it('eliminates via pointing (box confines a digit to one line)', () => {
    const grid = Grid.empty();
    const candidates = fullCandidates();
    // Box0 candidates for digit 4 confined to row0 (cells 0,1); rest of box0 loses 4.
    for (const i of [2, 9, 10, 11, 18, 19, 20]) candidates[i].delete(4);
    // Rest of row0 outside box0 keeps 4 as a target for elimination, except a couple
    // cells we clear to keep the elimination set small and easy to assert on.
    for (const i of [3, 5, 6, 7, 8]) candidates[i].delete(4);
    const step = run(Tier.LockedCandidates, grid, candidates);
    expect(step).toEqual({
      tier: Tier.LockedCandidates,
      placements: [],
      eliminations: [{ index: 4, digit: 4 }],
    });
  });

  it('eliminates via claiming (a line confines a digit to one box)', () => {
    const grid = Grid.empty();
    const candidates = fullCandidates();
    // Row0 candidates for digit 6 confined to box0 (cells 0,1); rest of row0 loses 6.
    for (const i of [2, 3, 4, 5, 6, 7, 8]) candidates[i].delete(6);
    const step = run(Tier.LockedCandidates, grid, candidates);
    expect(step?.tier).toBe(Tier.LockedCandidates);
    expect(step?.placements).toEqual([]);
    expect(step?.eliminations.length).toBeGreaterThan(0);
    for (const e of step?.eliminations ?? []) {
      expect(e.digit).toBe(6);
      expect([9, 10, 11, 18, 19, 20]).toContain(e.index);
    }
  });
});

describe('findNakedPair', () => {
  it('eliminates the pair digits from the rest of the unit', () => {
    const grid = Grid.empty();
    const candidates = fullCandidates();
    candidates[0] = new Set([3, 7]);
    candidates[1] = new Set([3, 7]);
    const step = run(Tier.NakedPair, grid, candidates);
    expect(step?.tier).toBe(Tier.NakedPair);
    expect(step?.eliminations.length).toBeGreaterThan(0);
    expect(step?.eliminations).toContainEqual({ index: 2, digit: 3 });
    expect(step?.eliminations).toContainEqual({ index: 2, digit: 7 });
    for (const e of step?.eliminations ?? []) expect([3, 7]).toContain(e.digit);
  });
});

describe('findHiddenPair', () => {
  it('confines two digits to two cells and strips their other candidates', () => {
    const grid = Grid.empty();
    const candidates = fullCandidates();
    candidates[0] = new Set([2, 8, 4]);
    candidates[1] = new Set([2, 8, 5]);
    for (const i of [2, 3, 4, 5, 6, 7, 8]) {
      candidates[i].delete(2);
      candidates[i].delete(8);
    }
    const step = run(Tier.HiddenPair, grid, candidates);
    expect(step?.tier).toBe(Tier.HiddenPair);
    expect(step?.placements).toEqual([]);
    expect(step?.eliminations).toEqual(
      expect.arrayContaining([
        { index: 0, digit: 4 },
        { index: 1, digit: 5 },
      ])
    );
  });
});

describe('findXWing', () => {
  it('eliminates a digit from crossing columns outside the two X-Wing rows', () => {
    const grid = Grid.empty();
    const candidates = fullCandidates();
    const digit = 5;
    // Row0: confine digit5 to columns 2 and 6.
    for (const i of [0, 1, 3, 4, 5, 7, 8]) candidates[i].delete(digit);
    // Row3 (indices 27-35): confine digit5 to columns 2 and 6.
    for (const i of [27, 28, 30, 31, 32, 34, 35]) candidates[i].delete(digit);
    const step = run(Tier.XWing, grid, candidates);
    expect(step?.tier).toBe(Tier.XWing);
    expect(step?.eliminations.length).toBeGreaterThan(0);
    for (const e of step?.eliminations ?? []) {
      expect(e.digit).toBe(digit);
      expect([2, 6]).toContain(Grid.getCol(e.index));
      expect([0, 3]).not.toContain(Grid.getRow(e.index));
    }
  });
});

describe('findSwordfish', () => {
  it('eliminates a digit from crossing columns outside the three Swordfish rows', () => {
    const grid = Grid.empty();
    const candidates = fullCandidates();
    const digit = 7;
    // Row0: confine to cols {1,4}. Row3: confine to cols {4,7}. Row6: confine to cols {1,7}.
    for (const i of [0, 2, 3, 5, 6, 7, 8]) candidates[i].delete(digit);
    for (const i of [27, 28, 29, 30, 32, 33, 35]) candidates[i].delete(digit);
    for (const i of [54, 56, 57, 58, 59, 60, 62]) candidates[i].delete(digit);
    const step = run(Tier.Swordfish, grid, candidates);
    expect(step?.tier).toBe(Tier.Swordfish);
    expect(step?.eliminations.length).toBeGreaterThan(0);
    for (const e of step?.eliminations ?? []) {
      expect(e.digit).toBe(digit);
      expect([1, 4, 7]).toContain(Grid.getCol(e.index));
      expect([0, 3, 6]).not.toContain(Grid.getRow(e.index));
    }
  });
});

describe('findSimpleColoring', () => {
  it('eliminates a digit from every cell of a color that conflicts with itself', () => {
    const grid = Grid.empty();
    const candidates = fullCandidates();
    const digit = 9;
    // Row0 confines digit9 to cells 0,1 (strong link). Col1 confines it to cells 1,10 (strong link).
    // Cells 0 and 10 end up same-colored *and* peers (both in box0) -> contradiction.
    for (const i of [2, 3, 4, 5, 6, 7, 8]) candidates[i].delete(digit);
    for (const i of [19, 28, 37, 46, 55, 64, 73]) candidates[i].delete(digit);
    const step = run(Tier.SimpleColoring, grid, candidates);
    expect(step?.tier).toBe(Tier.SimpleColoring);
    expect(step?.eliminations).toEqual(
      expect.arrayContaining([
        { index: 0, digit },
        { index: 10, digit },
      ])
    );
  });

  it('eliminates a digit from a cell that sees both colors of a chain', () => {
    const grid = Grid.empty();
    const candidates = fullCandidates();
    const digit = 9;
    // Row0 confines digit9 to cells 0,1. Col1 confines it to cells 1,46 (not 10, to avoid
    // the box0 contradiction from the test above).
    for (const i of [2, 3, 4, 5, 6, 7, 8]) candidates[i].delete(digit);
    for (const i of [10, 19, 28, 37, 55, 64, 73]) candidates[i].delete(digit);
    const step = run(Tier.SimpleColoring, grid, candidates);
    expect(step?.tier).toBe(Tier.SimpleColoring);
    expect(step?.eliminations).toContainEqual({ index: 9, digit });
  });
});

describe('findXYWing', () => {
  it('eliminates the shared candidate from cells that see both wings', () => {
    const grid = Grid.empty();
    const candidates = fullCandidates();
    candidates[0] = new Set([1, 2]); // pivot
    candidates[1] = new Set([1, 3]); // wing1
    candidates[9] = new Set([2, 3]); // wing2
    const step = run(Tier.XYWing, grid, candidates);
    expect(step?.tier).toBe(Tier.XYWing);
    expect(step?.eliminations.length).toBeGreaterThan(0);
    expect(step?.eliminations).toContainEqual({ index: 2, digit: 3 });
    for (const e of step?.eliminations ?? []) expect(e.digit).toBe(3);
  });
});

describe('solveLogically', () => {
  it('solves a puzzle down to the last few cells using only singles', () => {
    // A valid full solution via the standard shift-by-3 base pattern.
    const solved = Array.from({ length: 81 }, (_, i) => {
      const r = Math.floor(i / 9);
      const c = i % 9;
      return ((r * 3 + Math.floor(r / 3) + c) % 9) + 1;
    });
    const givens = solved
      .map((value, index) => ({ index, value }))
      .filter((_, index) => ![0, 10, 20, 30, 40].includes(index));
    const puzzle = Grid.fromGivens(givens);
    const result = solveLogically(puzzle);
    expect(result.solved).toBe(true);
    expect(result.hardestTier).not.toBeGreaterThan(Tier.HiddenSingle);
    for (let i = 0; i < 81; i++) expect(result.grid.cells[i].value).toBe(solved[i]);
  });

  it('reports null hardestTier and stays unsolved on a hopeless empty grid', () => {
    const result = solveLogically(Grid.empty());
    expect(result.solved).toBe(false);
    expect(result.hardestTier).toBeNull();
  });
});
