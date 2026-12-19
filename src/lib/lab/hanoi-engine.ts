/**
 * Exact browser adaptation of Arif1138/HanoiTower/hanoi.c
 *   void hanoi(int n, int i, int j) {
 *     if (n > 0) {
 *       hanoi(n - 1, i, 6 - i - j);
 *       printf("%d -> %d\n", i, j);
 *       hanoi(n - 1, 6 - i - j, j);
 *     }
 *   }
 */

export interface HanoiMoveStep {
  stepIndex: number;
  disk: number;
  fromPeg: 1 | 2 | 3;
  toPeg: 1 | 2 | 3;
  auxPeg: 1 | 2 | 3;
  pegs: [number[], number[], number[]];
  callStack: string[];
}

export interface HanoiSimulationResult {
  diskCount: number;
  totalMoves: number;
  initialPegs: [number[], number[], number[]];
  steps: HanoiMoveStep[];
}

export function generateHanoiSteps(diskCount: number): HanoiSimulationResult {
  const n = Math.max(2, Math.min(7, Math.floor(diskCount)));
  const initialStack = Array.from({ length: n }, (_, idx) => n - idx);
  const pegs: [number[], number[], number[]] = [initialStack.slice(), [], []];
  const initialPegs: [number[], number[], number[]] = [
    initialStack.slice(),
    [],
    [],
  ];
  const callStack: string[] = [];
  const steps: HanoiMoveStep[] = [];

  const hanoi = (k: number, i: 1 | 2 | 3, j: 1 | 2 | 3) => {
    if (k <= 0) return;
    const aux = (6 - i - j) as 1 | 2 | 3;
    callStack.push(`hanoi(${k}, ${i}, ${j})`);
    hanoi(k - 1, i, aux);

    const movedDisk = pegs[i - 1]!.pop()!;
    pegs[j - 1]!.push(movedDisk);

    steps.push({
      stepIndex: steps.length + 1,
      disk: movedDisk,
      fromPeg: i,
      toPeg: j,
      auxPeg: aux,
      pegs: [pegs[0]!.slice(), pegs[1]!.slice(), pegs[2]!.slice()],
      callStack: callStack.slice(),
    });

    hanoi(k - 1, aux, j);
    callStack.pop();
  };

  hanoi(n, 1, 3);

  return {
    diskCount: n,
    totalMoves: steps.length,
    initialPegs,
    steps,
  };
}
