import { Grid } from './grid';
import { Tier, solveLogically } from './technique';
import type { SolveResult } from './technique';
import { solveRandom } from './solver';

export interface GenerateOptions {
  sampleWidth?: number;
  maxAttempts?: number;
  seedSize?: number;
}

function shuffledIndices(): number[] {
  const indices = Array.from({ length: 81 }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

/**
 * Distance from the target difficulty: solved puzzles are scored by how far their
 * hardest tier is from the target (0 = exact match); unsolved (stalled) trials are
 * always considered farther away than any solved one, but ranked among themselves
 * by how much progress they made (higher hardest-tier-so-far = closer to unlocking).
 * Ties break toward fewer remaining empty cells (more progress).
 */
function distanceFromTarget(target: Tier, result: SolveResult): [number, number] {
  const remaining = result.grid.cells.filter((c) => c.value === 0).length;
  const distance = result.solved
    ? Math.abs((result.hardestTier ?? 0) - target)
    : 1000 - (result.hardestTier ?? 0);
  return [distance, remaining];
}

function isCloser(a: [number, number], b: [number, number]): boolean {
  if (a[0] !== b[0]) return a[0] < b[0];
  return a[1] < b[1];
}

function attempt(target: Tier, sampleWidth: number, seedSize: number): Grid | null {
  const solved = solveRandom(Grid.empty());
  if (!solved) return null;

  const puzzleFrom = (indices: Set<number>) =>
    Grid.fromGivens([...indices].map((index) => ({ index, value: solved.cells[index].value })));

  const givenIndices = new Set(shuffledIndices().slice(0, seedSize));
  let current = puzzleFrom(givenIndices);
  let graded = solveLogically(current);
  if (graded.solved && graded.hardestTier === target) return current;

  while (givenIndices.size < 81) {
    const emptyIndices = shuffledIndices().filter((i) => !givenIndices.has(i));
    const samples = emptyIndices.slice(0, Math.min(sampleWidth, emptyIndices.length));
    if (samples.length === 0) break;

    let best: { index: number; puzzle: Grid; graded: SolveResult } | null = null;
    for (const index of samples) {
      const trialIndices = new Set(givenIndices);
      trialIndices.add(index);
      const trialPuzzle = puzzleFrom(trialIndices);
      const trialGraded = solveLogically(trialPuzzle);
      if (trialGraded.solved && trialGraded.hardestTier === target) return trialPuzzle;
      if (
        !best ||
        isCloser(distanceFromTarget(target, trialGraded), distanceFromTarget(target, best.graded))
      ) {
        best = { index, puzzle: trialPuzzle, graded: trialGraded };
      }
    }
    if (!best) break;
    givenIndices.add(best.index);
    current = best.puzzle;
    graded = best.graded;
  }

  return graded.solved && graded.hardestTier === target ? current : null;
}

/**
 * Generates a well-posed puzzle whose hardest required technique is exactly `target`,
 * following the bottom-up Difficulty-Driven Generation algorithm from Hunt, Pong & Tucker,
 * "Difficulty-Driven Sudoku Puzzle Generation" (UMAP Journal 29(3), 2008).
 */
function tierName(tier: Tier): string {
  return Object.entries(Tier).find(([, value]) => value === tier)?.[0] ?? String(tier);
}

export function generatePuzzle(target: Tier, options: GenerateOptions = {}): Grid {
  console.log(`Generating puzzle with target difficulty ${tierName(target)}...`);
  const { sampleWidth = 8, maxAttempts = 50, seedSize = 10 } = options;
  for (let i = 0; i < maxAttempts; i++) {
    const result = attempt(target, sampleWidth, seedSize);
    console.log(
      `Attempt ${String(i + 1)}/${String(maxAttempts)}: ${result ? 'success' : 'failure'}`
    );
    if (result) return result;
  }
  throw new Error(
    `Could not generate a puzzle for the requested difficulty after ${String(maxAttempts)} attempts.`
  );
}
