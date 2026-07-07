import { Grid } from './grid';
import { computeCandidates } from './candidates';

function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function pickMostConstrainedCell(
  grid: Grid,
  candidates: ReturnType<typeof computeCandidates>
): number | null {
  let best: number | null = null;
  let bestSize = Infinity;
  for (let index = 0; index < 81; index++) {
    if (grid.cells[index].value !== 0) continue;
    const size = candidates[index].size;
    if (size === 0) return index; // dead end - surface it immediately
    if (size < bestSize) {
      best = index;
      bestSize = size;
    }
  }
  return best;
}

/**
 * Catches dead branches that per-cell candidate counts miss: a unit with a
 * repeated value, or a unit where some digit has nowhere left to go. Without
 * this, a contradictory grid (e.g. two givens sharing a value in one row)
 * only surfaces once the search has exhausted a huge swath of the tree.
 */
function hasDeadUnit(grid: Grid, candidates: ReturnType<typeof computeCandidates>): boolean {
  return Grid.units().some((unit) => {
    const values = unit.map((i) => grid.cells[i].value).filter((v) => v !== 0);
    const placed = new Set(values);
    if (placed.size !== values.length) return true;
    for (let digit = 1; digit <= 9; digit++) {
      if (placed.has(digit)) continue;
      if (!unit.some((i) => grid.cells[i].value === 0 && candidates[i].has(digit))) return true;
    }
    return false;
  });
}

function search(
  grid: Grid,
  cap: number,
  count: { value: number },
  onSolved: (g: Grid) => boolean
): void {
  if (count.value >= cap) return;
  const candidates = computeCandidates(grid);
  if (hasDeadUnit(grid, candidates)) return;
  const cell = pickMostConstrainedCell(grid, candidates);
  if (cell === null) {
    count.value++;
    if (!onSolved(grid)) count.value = cap;
    return;
  }
  const options = candidates[cell];
  if (options.size === 0) return;
  for (const digit of shuffled([...options])) {
    if (count.value >= cap) return;
    grid.cells[cell].value = digit;
    search(grid, cap, count, onSolved);
    grid.cells[cell].value = 0;
  }
}

/** Fills all empty cells with a random valid completion, or null if none exists. */
export function solveRandom(start: Grid): Grid | null {
  const grid = start.clone();
  let result: Grid | null = null;
  const count = { value: 0 };
  search(grid, 1, count, (g) => {
    result = g.clone();
    return false; // stop after the first solution
  });
  return result;
}

/** Counts solutions up to `cap` (default 2, enough to distinguish unique from non-unique). */
export function countSolutions(start: Grid, cap = 2): number {
  const grid = start.clone();
  const count = { value: 0 };
  search(grid, cap, count, () => true);
  return count.value;
}
