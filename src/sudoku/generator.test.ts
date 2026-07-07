import { describe, it, expect } from 'vitest';
import { Grid } from './grid';
import { Tier, solveLogically } from './technique';
import { generatePuzzle } from './generator';

function hasNoConflicts(grid: Grid): boolean {
  return Grid.units().every((unit) => {
    const values = unit.map((i) => grid.cells[i].value).filter((v) => v !== 0);
    return new Set(values).size === values.length;
  });
}

describe('generatePuzzle', () => {
  it.each([Tier.NakedSingle, Tier.LockedCandidates])(
    'generates a well-posed puzzle whose hardest technique is exactly tier %i',
    (target) => {
      const puzzle = generatePuzzle(target, { sampleWidth: 10, maxAttempts: 80 });
      expect(hasNoConflicts(puzzle)).toBe(true);
      const graded = solveLogically(puzzle);
      expect(graded.solved).toBe(true);
      expect(graded.hardestTier).toBe(target);
    },
    60000
  );
});
