import { Grid } from './grid';
import { computeCandidates } from './candidates';
import type { Candidates } from './candidates';

export const Tier = {
  NakedSingle: 1,
  HiddenSingle: 2,
  LockedCandidates: 3,
  NakedPair: 4,
  HiddenPair: 5,
  XWing: 6,
  Swordfish: 7,
  SimpleColoring: 8,
  XYWing: 9,
} as const;
export type Tier = (typeof Tier)[keyof typeof Tier];

export interface Placement {
  index: number;
  digit: number;
}

export interface Elimination {
  index: number;
  digit: number;
}

export interface TechniqueStep {
  tier: Tier;
  placements: Placement[];
  eliminations: Elimination[];
}

type TechniqueFn = (grid: Grid, candidates: Candidates) => TechniqueStep | null;

function combinations<T>(items: T[], size: number): T[][] {
  if (size === 0) return [[]];
  if (items.length < size) return [];
  const [first, ...rest] = items;
  const withFirst = combinations(rest, size - 1).map((combo) => [first, ...combo]);
  const withoutFirst = combinations(rest, size);
  return [...withFirst, ...withoutFirst];
}

function sameSet(a: Set<number>, b: Set<number>): boolean {
  if (a.size !== b.size) return false;
  for (const item of a) if (!b.has(item)) return false;
  return true;
}

function findNakedSingle(grid: Grid, candidates: Candidates): TechniqueStep | null {
  for (let index = 0; index < 81; index++) {
    if (grid.cells[index].value !== 0) continue;
    const cand = candidates[index];
    if (cand.size === 1) {
      return {
        tier: Tier.NakedSingle,
        placements: [{ index, digit: [...cand][0] }],
        eliminations: [],
      };
    }
  }
  return null;
}

function findHiddenSingle(grid: Grid, candidates: Candidates): TechniqueStep | null {
  for (const unit of Grid.units()) {
    for (let digit = 1; digit <= 9; digit++) {
      const cells = unit.filter((i) => grid.cells[i].value === 0 && candidates[i].has(digit));
      if (cells.length === 1) {
        return {
          tier: Tier.HiddenSingle,
          placements: [{ index: cells[0], digit }],
          eliminations: [],
        };
      }
    }
  }
  return null;
}

function findLockedCandidates(grid: Grid, candidates: Candidates): TechniqueStep | null {
  // Pointing: a box's candidates for a digit all lie in one row/col -> eliminate elsewhere in that row/col.
  for (const box of Grid.boxes()) {
    for (let digit = 1; digit <= 9; digit++) {
      const cells = box.filter((i) => grid.cells[i].value === 0 && candidates[i].has(digit));
      if (cells.length < 2) continue;
      const rows = new Set(cells.map((i) => Grid.getRow(i)));
      const cols = new Set(cells.map((i) => Grid.getCol(i)));
      const line =
        rows.size === 1
          ? Grid.rows()[[...rows][0]]
          : cols.size === 1
            ? Grid.cols()[[...cols][0]]
            : null;
      if (!line) continue;
      const eliminations = line
        .filter((i) => !box.includes(i) && grid.cells[i].value === 0 && candidates[i].has(digit))
        .map((index) => ({ index, digit }));
      if (eliminations.length > 0)
        return { tier: Tier.LockedCandidates, placements: [], eliminations };
    }
  }
  // Claiming: a row/col's candidates for a digit all lie in one box -> eliminate elsewhere in that box.
  for (const line of [...Grid.rows(), ...Grid.cols()]) {
    for (let digit = 1; digit <= 9; digit++) {
      const cells = line.filter((i) => grid.cells[i].value === 0 && candidates[i].has(digit));
      if (cells.length < 2) continue;
      const boxIndex =
        Math.floor(Grid.getRow(cells[0]) / 3) * 3 + Math.floor(Grid.getCol(cells[0]) / 3);
      const sameBox = cells.every(
        (i) => Math.floor(Grid.getRow(i) / 3) * 3 + Math.floor(Grid.getCol(i) / 3) === boxIndex
      );
      if (!sameBox) continue;
      const box = Grid.boxes()[boxIndex];
      const eliminations = box
        .filter((i) => !line.includes(i) && grid.cells[i].value === 0 && candidates[i].has(digit))
        .map((index) => ({ index, digit }));
      if (eliminations.length > 0)
        return { tier: Tier.LockedCandidates, placements: [], eliminations };
    }
  }
  return null;
}

function findNakedPair(grid: Grid, candidates: Candidates): TechniqueStep | null {
  for (const unit of Grid.units()) {
    const pairCells = unit.filter((i) => grid.cells[i].value === 0 && candidates[i].size === 2);
    for (const [a, b] of combinations(pairCells, 2)) {
      if (!sameSet(candidates[a], candidates[b])) continue;
      const digits = [...candidates[a]];
      const eliminations = unit
        .filter((i) => i !== a && i !== b && grid.cells[i].value === 0)
        .flatMap((index) =>
          digits.filter((digit) => candidates[index].has(digit)).map((digit) => ({ index, digit }))
        );
      if (eliminations.length > 0) return { tier: Tier.NakedPair, placements: [], eliminations };
    }
  }
  return null;
}

function findHiddenPair(grid: Grid, candidates: Candidates): TechniqueStep | null {
  for (const unit of Grid.units()) {
    const empties = unit.filter((i) => grid.cells[i].value === 0);
    for (const [d1, d2] of combinations([1, 2, 3, 4, 5, 6, 7, 8, 9], 2)) {
      const cellsWithD1 = empties.filter((i) => candidates[i].has(d1));
      const cellsWithD2 = empties.filter((i) => candidates[i].has(d2));
      if (cellsWithD1.length !== 2 || cellsWithD2.length !== 2) continue;
      if (cellsWithD1[0] !== cellsWithD2[0] || cellsWithD1[1] !== cellsWithD2[1]) continue;
      const eliminations = cellsWithD1.flatMap((index) =>
        [...candidates[index]]
          .filter((digit) => digit !== d1 && digit !== d2)
          .map((digit) => ({ index, digit }))
      );
      if (eliminations.length > 0) return { tier: Tier.HiddenPair, placements: [], eliminations };
    }
  }
  return null;
}

function findFish(
  grid: Grid,
  candidates: Candidates,
  size: number,
  tier: Tier
): TechniqueStep | null {
  for (const [primary, secondary] of [
    [Grid.rows(), Grid.cols()],
    [Grid.cols(), Grid.rows()],
  ] as const) {
    for (let digit = 1; digit <= 9; digit++) {
      const linesWithCandidates = primary
        .map((line, lineIndex) => ({
          lineIndex,
          crossIndices: line
            .filter((i) => grid.cells[i].value === 0 && candidates[i].has(digit))
            .map((i) => (primary === Grid.rows() ? Grid.getCol(i) : Grid.getRow(i))),
        }))
        .filter((l) => l.crossIndices.length >= 2 && l.crossIndices.length <= size);
      for (const lines of combinations(linesWithCandidates, size)) {
        const crossUnion = new Set(lines.flatMap((l) => l.crossIndices));
        if (crossUnion.size !== size) continue;
        const usedLineIndices = new Set(lines.map((l) => l.lineIndex));
        const eliminations: Elimination[] = [];
        for (const crossIndex of crossUnion) {
          const crossLine = secondary[crossIndex];
          for (const i of crossLine) {
            const lineIndex = primary === Grid.rows() ? Grid.getRow(i) : Grid.getCol(i);
            if (usedLineIndices.has(lineIndex)) continue;
            if (grid.cells[i].value === 0 && candidates[i].has(digit))
              eliminations.push({ index: i, digit });
          }
        }
        if (eliminations.length > 0) return { tier, placements: [], eliminations };
      }
    }
  }
  return null;
}

const findXWing: TechniqueFn = (grid, candidates) => findFish(grid, candidates, 2, Tier.XWing);
const findSwordfish: TechniqueFn = (grid, candidates) =>
  findFish(grid, candidates, 3, Tier.Swordfish);

function findSimpleColoring(grid: Grid, candidates: Candidates): TechniqueStep | null {
  for (let digit = 1; digit <= 9; digit++) {
    const strongLinks = new Map<number, Set<number>>();
    const addLink = (a: number, b: number) => {
      const linksA = strongLinks.get(a) ?? new Set<number>();
      linksA.add(b);
      strongLinks.set(a, linksA);
      const linksB = strongLinks.get(b) ?? new Set<number>();
      linksB.add(a);
      strongLinks.set(b, linksB);
    };
    for (const unit of Grid.units()) {
      const cells = unit.filter((i) => grid.cells[i].value === 0 && candidates[i].has(digit));
      if (cells.length === 2) addLink(cells[0], cells[1]);
    }
    if (strongLinks.size === 0) continue;

    const colorOf = new Map<number, 0 | 1>();
    const visited = new Set<number>();
    for (const start of strongLinks.keys()) {
      if (visited.has(start)) continue;
      const component: number[] = [];
      const queue = [start];
      colorOf.set(start, 0);
      visited.add(start);
      while (queue.length > 0) {
        const current = queue.shift();
        if (current === undefined) break;
        component.push(current);
        for (const next of strongLinks.get(current) ?? []) {
          if (visited.has(next)) continue;
          visited.add(next);
          colorOf.set(next, colorOf.get(current) === 0 ? 1 : 0);
          queue.push(next);
        }
      }

      // Rule: two same-colored cells see each other -> that whole color is impossible.
      for (const color of [0, 1] as const) {
        const cellsOfColor = component.filter((i) => colorOf.get(i) === color);
        const conflict = cellsOfColor.some((a) =>
          cellsOfColor.some((b) => a !== b && Grid.peerIndices(a).includes(b))
        );
        if (conflict) {
          const eliminations = cellsOfColor.map((index) => ({ index, digit }));
          return { tier: Tier.SimpleColoring, placements: [], eliminations };
        }
      }

      // Rule: a candidate cell seeing both colors of this chain cannot hold the digit.
      const colorZero = component.filter((i) => colorOf.get(i) === 0);
      const colorOne = component.filter((i) => colorOf.get(i) === 1);
      const eliminations: Elimination[] = [];
      for (let index = 0; index < 81; index++) {
        if (component.includes(index)) continue;
        if (grid.cells[index].value !== 0 || !candidates[index].has(digit)) continue;
        const peers = Grid.peerIndices(index);
        const seesZero = colorZero.some((i) => peers.includes(i));
        const seesOne = colorOne.some((i) => peers.includes(i));
        if (seesZero && seesOne) eliminations.push({ index, digit });
      }
      if (eliminations.length > 0)
        return { tier: Tier.SimpleColoring, placements: [], eliminations };
    }
  }
  return null;
}

function findXYWing(grid: Grid, candidates: Candidates): TechniqueStep | null {
  const bivalueCells = Array.from({ length: 81 }, (_, i) => i).filter(
    (i) => grid.cells[i].value === 0 && candidates[i].size === 2
  );
  for (const pivot of bivalueCells) {
    const [a, b] = [...candidates[pivot]];
    const pivotPeers = Grid.peerIndices(pivot).filter((i) => bivalueCells.includes(i));
    for (const [wing1, wing2] of combinations(pivotPeers, 2)) {
      if (wing1 === wing2) continue;
      const cand1 = candidates[wing1];
      const cand2 = candidates[wing2];
      if (sameSet(cand1, cand2)) continue;
      const isWingOf = (cand: Set<number>, digit: number) => cand.has(digit) && cand.size === 2;
      const otherOf = (cand: Set<number>, exclude: number) => [...cand].find((d) => d !== exclude);
      let shared: number | null = null;
      if (isWingOf(cand1, a) && isWingOf(cand2, b) && !cand1.has(b) && !cand2.has(a)) {
        const c1 = otherOf(cand1, a);
        const c2 = otherOf(cand2, b);
        if (c1 !== undefined && c1 === c2) shared = c1;
      } else if (isWingOf(cand1, b) && isWingOf(cand2, a) && !cand1.has(a) && !cand2.has(b)) {
        const c1 = otherOf(cand1, b);
        const c2 = otherOf(cand2, a);
        if (c1 !== undefined && c1 === c2) shared = c1;
      }
      if (shared === null) continue;
      const wing1Peers = new Set(Grid.peerIndices(wing1));
      const wing2Peers = Grid.peerIndices(wing2);
      const eliminations = wing2Peers
        .filter((i) => i !== pivot && wing1Peers.has(i))
        .filter((i) => grid.cells[i].value === 0 && candidates[i].has(shared))
        .map((index) => ({ index, digit: shared }));
      if (eliminations.length > 0) return { tier: Tier.XYWing, placements: [], eliminations };
    }
  }
  return null;
}

export const TECHNIQUES: { tier: Tier; run: TechniqueFn }[] = [
  { tier: Tier.NakedSingle, run: findNakedSingle },
  { tier: Tier.HiddenSingle, run: findHiddenSingle },
  { tier: Tier.LockedCandidates, run: findLockedCandidates },
  { tier: Tier.NakedPair, run: findNakedPair },
  { tier: Tier.HiddenPair, run: findHiddenPair },
  { tier: Tier.XWing, run: findXWing },
  { tier: Tier.Swordfish, run: findSwordfish },
  { tier: Tier.SimpleColoring, run: findSimpleColoring },
  { tier: Tier.XYWing, run: findXYWing },
];

function applyStep(grid: Grid, step: TechniqueStep): void {
  for (const { index, digit } of step.placements) grid.cells[index].value = digit;
  // Eliminations are candidate-only; they take effect via recomputing candidates next round.
}

export interface SolveResult {
  grid: Grid;
  solved: boolean;
  hardestTier: Tier | null;
  rounds: number;
}

export function solveLogically(start: Grid): SolveResult {
  const grid = start.clone();
  let hardestTier: Tier | null = null;
  let rounds = 0;
  let candidates = computeCandidates(grid);
  let eliminated: Candidates = candidates.map(() => new Set());

  const live = () =>
    candidates.map((set, i) => new Set([...set].filter((d) => !eliminated[i].has(d))));
  const isSolved = () => grid.cells.every((c) => c.value !== 0);
  const track = (tier: Tier) => {
    if (hardestTier === null || tier > hardestTier) hardestTier = tier;
  };
  const resetAfterPlacement = () => {
    candidates = computeCandidates(grid);
    eliminated = candidates.map(() => new Set());
  };

  for (;;) {
    // A round: exhaust every naked/hidden single visible right now.
    let placedSingle = false;
    let step = findNakedSingle(grid, live()) ?? findHiddenSingle(grid, live());
    while (step) {
      applyStep(grid, step);
      track(step.tier);
      resetAfterPlacement();
      placedSingle = true;
      step = findNakedSingle(grid, live()) ?? findHiddenSingle(grid, live());
    }
    if (placedSingle) rounds++;

    if (isSolved()) return { grid, solved: true, hardestTier, rounds };

    // No singles left: try exactly one higher-level move, hardest-tier-last.
    let escalated = false;
    for (const { tier, run } of TECHNIQUES) {
      if (tier === Tier.NakedSingle || tier === Tier.HiddenSingle) continue;
      const found = run(grid, live());
      if (!found) continue;
      for (const { index, digit } of found.placements) grid.cells[index].value = digit;
      for (const { index, digit } of found.eliminations) eliminated[index].add(digit);
      if (found.placements.length > 0) resetAfterPlacement();
      track(tier);
      escalated = true;
      rounds++;
      break;
    }

    if (!escalated) return { grid, solved: isSolved(), hardestTier, rounds };
  }
}
