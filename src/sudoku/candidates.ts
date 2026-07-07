import { Grid } from './grid';

export type Candidates = Set<number>[];

export function computeCandidates(grid: Grid): Candidates {
  return grid.cells.map((cell, index) => {
    if (cell.value !== 0) return new Set<number>();
    const used = new Set(grid.peers(index).map((peer) => peer.value));
    const candidates = new Set<number>();
    for (let digit = 1; digit <= 9; digit++) {
      if (!used.has(digit)) candidates.add(digit);
    }
    return candidates;
  });
}
