/**
 * Exact browser adaptation of Arif1138/N-Queens/n_queens.c
 * Original C defaults to N = 5, using queens[row] = col, isSafe() checking
 * column and diagonal conflicts, and solve() with queens[row] = -1 backtracking.
 */

export type NQueensStepType =
  | "try"
  | "conflict"
  | "place"
  | "backtrack"
  | "solution";

export interface NQueensStep {
  type: NQueensStepType;
  row: number;
  col: number;
  conflictRow: number | null;
  conflictCol: number | null;
  queens: number[];
  attempts: number;
  backtracks: number;
  solutionCount: number;
}

export interface NQueensTraceResult {
  n: number;
  steps: NQueensStep[];
  solutions: number[][];
  totalAttempts: number;
  totalBacktracks: number;
  truncated: boolean;
}

export function isQueenSafe(
  queens: readonly number[],
  row: number,
  col: number
): { safe: boolean; conflictRow: number | null; conflictCol: number | null } {
  for (let prevRow = 0; prevRow < row; prevRow += 1) {
    const prevCol = queens[prevRow]!;
    if (prevCol === col || Math.abs(prevCol - col) === Math.abs(prevRow - row)) {
      return { safe: false, conflictRow: prevRow, conflictCol: prevCol };
    }
  }
  return { safe: true, conflictRow: null, conflictCol: null };
}

export function generateNQueensTrace(
  n: number,
  maxSteps = 4500
): NQueensTraceResult {
  const clampedN = Math.max(4, Math.min(8, Math.floor(n)));
  const queens = Array.from({ length: clampedN }, () => -1);
  const steps: NQueensStep[] = [];
  const solutions: number[][] = [];
  let attempts = 0;
  let backtracks = 0;
  let truncated = false;

  const pushStep = (step: NQueensStep) => {
    if (steps.length < maxSteps) {
      steps.push(step);
    } else {
      truncated = true;
    }
  };

  const solve = (row: number) => {
    if (row === clampedN) {
      solutions.push(queens.slice());
      pushStep({
        type: "solution",
        row: clampedN - 1,
        col: queens[clampedN - 1] ?? 0,
        conflictRow: null,
        conflictCol: null,
        queens: queens.slice(),
        attempts,
        backtracks,
        solutionCount: solutions.length,
      });
      return;
    }

    for (let col = 0; col < clampedN; col += 1) {
      attempts += 1;
      const check = isQueenSafe(queens, row, col);
      if (!check.safe) {
        pushStep({
          type: "conflict",
          row,
          col,
          conflictRow: check.conflictRow,
          conflictCol: check.conflictCol,
          queens: queens.slice(),
          attempts,
          backtracks,
          solutionCount: solutions.length,
        });
        continue;
      }

      queens[row] = col;
      pushStep({
        type: "place",
        row,
        col,
        conflictRow: null,
        conflictCol: null,
        queens: queens.slice(),
        attempts,
        backtracks,
        solutionCount: solutions.length,
      });

      solve(row + 1);

      queens[row] = -1;
      backtracks += 1;
      pushStep({
        type: "backtrack",
        row,
        col,
        conflictRow: null,
        conflictCol: null,
        queens: queens.slice(),
        attempts,
        backtracks,
        solutionCount: solutions.length,
      });
    }
  };

  solve(0);

  return {
    n: clampedN,
    steps,
    solutions,
    totalAttempts: attempts,
    totalBacktracks: backtracks,
    truncated,
  };
}
