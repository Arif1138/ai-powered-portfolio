/**
 * Exact browser adaptation of Arif1138/Conway-s-Game-of-Life/src/ConwaysGameofLife/GameOfLife.java
 * - ROWS = 20, COLS = 40
 * - Bounded non-toroidal 8-neighbor count
 * - B3/S23 survival/birth rules
 * - Equilibrium detection mirroring Arrays.deepEquals(currentGrid, nextGrid) -> isSame = false
 */

export const GOL_ROWS = 20;
export const GOL_COLS = 40;

export type GolPresetId = "glider" | "blinker" | "pulsar" | "gosper" | "random";

export interface GolStepResult {
  grid: number[][];
  isSame: boolean;
  aliveCount: number;
}

export function createEmptyGolGrid(): number[][] {
  return Array.from({ length: GOL_ROWS }, () =>
    Array.from({ length: GOL_COLS }, () => 0)
  );
}

export function countAliveCells(grid: readonly number[][]): number {
  let total = 0;
  for (let r = 0; r < GOL_ROWS; r += 1) {
    for (let c = 0; c < GOL_COLS; c += 1) {
      total += grid[r]?.[c] ? 1 : 0;
    }
  }
  return total;
}

export function countAliveNeighbors(
  grid: readonly number[][],
  row: number,
  col: number
): number {
  let count = 0;
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < GOL_ROWS && nc >= 0 && nc < GOL_COLS) {
        count += grid[nr]?.[nc] ? 1 : 0;
      }
    }
  }
  return count;
}

export function stepGolGeneration(currentGrid: readonly number[][]): GolStepResult {
  const nextGrid = createEmptyGolGrid();
  let changed = false;
  let aliveCount = 0;

  for (let r = 0; r < GOL_ROWS; r += 1) {
    for (let c = 0; c < GOL_COLS; c += 1) {
      const aliveNeighbors = countAliveNeighbors(currentGrid, r, c);
      const isAlive = currentGrid[r]?.[c] === 1;
      const nextVal = isAlive
        ? aliveNeighbors === 2 || aliveNeighbors === 3
          ? 1
          : 0
        : aliveNeighbors === 3
          ? 1
          : 0;
      nextGrid[r]![c] = nextVal;
      if (nextVal !== (currentGrid[r]?.[c] ?? 0)) {
        changed = true;
      }
      aliveCount += nextVal;
    }
  }

  return {
    grid: nextGrid,
    isSame: !changed,
    aliveCount,
  };
}

function stampPattern(
  grid: number[][],
  coords: readonly [number, number][],
  offsetR: number,
  offsetC: number
) {
  for (const [dr, dc] of coords) {
    const r = offsetR + dr;
    const c = offsetC + dc;
    if (r >= 0 && r < GOL_ROWS && c >= 0 && c < GOL_COLS) {
      grid[r]![c] = 1;
    }
  }
}

export function createGolPreset(
  preset: GolPresetId,
  rng: () => number = Math.random
): number[][] {
  const grid = createEmptyGolGrid();

  if (preset === "random") {
    for (let r = 0; r < GOL_ROWS; r += 1) {
      for (let c = 0; c < GOL_COLS; c += 1) {
        grid[r]![c] = rng() < 0.34 ? 1 : 0;
      }
    }
    return grid;
  }

  if (preset === "glider") {
    stampPattern(
      grid,
      [
        [0, 1],
        [1, 2],
        [2, 0],
        [2, 1],
        [2, 2],
      ],
      3,
      4
    );
    return grid;
  }

  if (preset === "blinker") {
    stampPattern(
      grid,
      [
        [0, 0],
        [0, 1],
        [0, 2],
      ],
      9,
      18
    );
    stampPattern(
      grid,
      [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ],
      9,
      10
    );
    return grid;
  }

  if (preset === "pulsar") {
    const q: [number, number][] = [
      [0, 2], [0, 3], [0, 4],
      [2, 0], [3, 0], [4, 0],
      [2, 5], [3, 5], [4, 5],
      [5, 2], [5, 3], [5, 4],
    ];
    const centerR = 9;
    const centerC = 19;
    const all: [number, number][] = [];
    for (const [dr, dc] of q) {
      all.push([dr + 1, dc + 1]);
      all.push([dr + 1, -(dc + 1)]);
      all.push([-(dr + 1), dc + 1]);
      all.push([-(dr + 1), -(dc + 1)]);
    }
    stampPattern(grid, all, centerR, centerC);
    return grid;
  }

  // Gosper Glider Gun (36x9 fits cleanly inside 40x20!)
  const gun: [number, number][] = [
    [5, 1], [5, 2], [6, 1], [6, 2],
    [3, 13], [3, 14], [4, 12], [4, 16], [5, 11], [5, 17],
    [6, 11], [6, 15], [6, 17], [6, 18], [7, 11], [7, 17],
    [8, 12], [8, 16], [9, 13], [9, 14],
    [1, 25], [2, 23], [2, 25], [3, 21], [3, 22], [4, 21],
    [4, 22], [5, 21], [5, 22], [6, 23], [6, 25], [7, 25],
    [3, 35], [3, 36], [4, 35], [4, 36],
  ];
  stampPattern(grid, gun, 2, 2);
  return grid;
}
