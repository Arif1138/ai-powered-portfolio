import { describe, expect, it } from "vitest";
import {
  bstCountNodes,
  bstDelete,
  bstGetHeight,
  bstInorder,
  bstInsert,
  bstPostorder,
  bstPreorder,
  bstSearchWithTrace,
  buildSampleBst,
} from "@/lib/lab/bst-engine";
import {
  countAliveCells,
  createEmptyGolGrid,
  createGolPreset,
  stepGolGeneration,
} from "@/lib/lab/game-of-life-engine";
import { generateHanoiSteps } from "@/lib/lab/hanoi-engine";
import {
  LOTKA_VOLTERRA_DEFAULT_PARAMS,
  simulateLotkaVolterra,
} from "@/lib/lab/lotka-volterra-engine";
import { generateNQueensTrace, isQueenSafe } from "@/lib/lab/n-queens-engine";
import {
  createInitialSnakeState,
  dequeueSnake,
  enqueueSnake,
  getSnakeBodyOrdered,
  getSnakeHead,
  SNAKE_MAX_LEN,
  stepSnakeGame,
} from "@/lib/lab/snake-engine";

describe("Engineering Lab Verified Algorithm Engines", () => {
  it("Snake engine wraps circular queue, handles departing tail, food growth, and wall collision", () => {
    const fixedRng = () => 0;
    let state = createInitialSnakeState(fixedRng);
    expect(state.queue.length).toBe(3);
    expect(getSnakeHead(state.queue)).toEqual({ row: 5, col: 4 });

    // Place food immediately ahead at (5,5)
    state = { ...state, food: { row: 5, col: 5 } };
    state = stepSnakeGame(state, "RIGHT", fixedRng);
    expect(state.score).toBe(1);
    expect(state.queue.length).toBe(4);
    expect(state.occupied[5]?.[5]).toBe(true);

    // Reverse direction should be blocked when length > 1
    const blockedReverse = stepSnakeGame(state, "LEFT", fixedRng);
    expect(blockedReverse.direction).toBe("RIGHT");
    expect(blockedReverse.gameOver).toBe(false);

    // Walk into wall
    for (let i = 0; i < 6; i += 1) {
      state = stepSnakeGame(state, "RIGHT", fixedRng);
    }
    expect(state.gameOver).toBe(true);
    expect(state.collisionReason).toBe("wall");

    // Verify circular wrap-around directly
    let q = createInitialSnakeState(fixedRng).queue;
    for (let i = 0; i < SNAKE_MAX_LEN; i += 1) {
      const dq = dequeueSnake(q);
      q = enqueueSnake(dq.queue, { row: i % 10, col: Math.floor(i / 10) });
    }
    expect(q.front).toBe(0);
    expect(q.length).toBe(3);
    expect(getSnakeBodyOrdered(q)).toHaveLength(3);
  });

  it("BST engine matches BinarySearchTree.c 0/1/2-child deletion and traversal extensions", () => {
    let root = buildSampleBst();
    expect(bstInorder(root)).toEqual([20, 30, 40, 50, 60, 70, 80]);
    expect(bstPreorder(root)).toEqual([50, 30, 20, 40, 70, 60, 80]);
    expect(bstPostorder(root)).toEqual([20, 40, 30, 60, 80, 70, 50]);
    expect(bstCountNodes(root)).toBe(7);
    expect(bstGetHeight(root)).toBe(3);

    // Ignore duplicates
    root = bstInsert(root, 50);
    expect(bstCountNodes(root)).toBe(7);

    // Exact deletion sequence from main()
    root = bstDelete(root, 20)!; // 0-child leaf
    expect(bstInorder(root)).toEqual([30, 40, 50, 60, 70, 80]);
    root = bstDelete(root, 30)!; // 1-child bypass
    expect(bstInorder(root)).toEqual([40, 50, 60, 70, 80]);
    root = bstDelete(root, 50)!; // 2-child inorder successor (60)
    expect(bstInorder(root)).toEqual([40, 60, 70, 80]);
    expect(root.data).toBe(60);

    expect(bstSearchWithTrace(root, 70).found).toBe(true);
    expect(bstSearchWithTrace(root, 999).found).toBe(false);
  });

  it("Conway's Game of Life detects equilibrium block and oscillates blinker accurately", () => {
    const block = createEmptyGolGrid();
    block[5]![5] = 1;
    block[5]![6] = 1;
    block[6]![5] = 1;
    block[6]![6] = 1;
    const eqRes = stepGolGeneration(block);
    expect(eqRes.isSame).toBe(true);
    expect(eqRes.aliveCount).toBe(4);

    const blinker = createGolPreset("blinker");
    const aliveBefore = countAliveCells(blinker);
    const step1 = stepGolGeneration(blinker);
    expect(step1.isSame).toBe(false);
    expect(step1.aliveCount).toBe(aliveBefore);
    const step2 = stepGolGeneration(step1.grid);
    expect(step2.grid).toEqual(blinker);
  });

  it("N-Queens produces exact solution counts for N=4 (2) and N=5 (10)", () => {
    const n4 = generateNQueensTrace(4);
    expect(n4.solutions).toHaveLength(2);

    const n5 = generateNQueensTrace(5);
    expect(n5.solutions).toHaveLength(10);
    for (const sol of n5.solutions) {
      for (let r = 0; r < 5; r += 1) {
        expect(isQueenSafe(sol, r, sol[r]!).safe).toBe(true);
      }
    }
  });

  it("Lotka-Volterra RK4 stays closed around equilibrium while Euler drifts outward", () => {
    // Stationary equilibrium point test: (gamma/delta, alpha/beta) = (1, 1)
    const eqSim = simulateLotkaVolterra({
      ...LOTKA_VOLTERRA_DEFAULT_PARAMS,
      x0: 1.0,
      y0: 1.0,
      tMax: 20,
    });
    const lastEq = eqSim.rk4[eqSim.rk4.length - 1]!;
    expect(lastEq.x).toBeCloseTo(1.0, 5);
    expect(lastEq.y).toBeCloseTo(1.0, 5);

    // Default homework orbit (4.0, 0.2): RK4 conserves Hamiltonian better than Euler
    const sim = simulateLotkaVolterra({
      ...LOTKA_VOLTERRA_DEFAULT_PARAMS,
      stepH: 0.02,
      tMax: 25,
    });
    const hamiltonian = (x: number, y: number) =>
      x - Math.log(Math.max(1e-6, x)) + y - Math.log(Math.max(1e-6, y));
    const h0 = hamiltonian(4.0, 0.2);
    const lastRk4 = sim.rk4[sim.rk4.length - 1]!;
    const lastEuler = sim.euler[sim.euler.length - 1]!;
    const rk4Drift = Math.abs(hamiltonian(lastRk4.x, lastRk4.y) - h0);
    const eulerDrift = Math.abs(hamiltonian(lastEuler.x, lastEuler.y) - h0);
    expect(rk4Drift).toBeLessThan(0.01);
    expect(eulerDrift).toBeGreaterThan(rk4Drift * 10);
  });

  it("Tower of Hanoi yields exact 2^n - 1 moves with strict disk-ordering invariant", () => {
    for (const n of [3, 4]) {
      const sim = generateHanoiSteps(n);
      expect(sim.totalMoves).toBe(2 ** n - 1);
      for (const step of sim.steps) {
        expect(step.auxPeg).toBe(6 - step.fromPeg - step.toPeg);
        for (const peg of step.pegs) {
          for (let i = 1; i < peg.length; i += 1) {
            expect(peg[i]!).toBeLessThan(peg[i - 1]!);
          }
        }
      }
      const finalPegs = sim.steps[sim.steps.length - 1]!.pegs;
      expect(finalPegs[2]).toHaveLength(n);
    }
  });
});
