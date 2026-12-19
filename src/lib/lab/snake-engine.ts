/**
 * Exact browser adaptation of Arif1138/SnakeGameOnC/c_snake_game.c.
 * - BOARD_SIZE = 10, MAX_SNAKE_LEN = 100
 * - Circular FIFO SnakeQueue { cell[100], front, rear }
 * - Synchronized occupied[10][10] matrix for O(1) self-collision checks
 */

export const SNAKE_BOARD_SIZE = 10;
export const SNAKE_MAX_LEN = SNAKE_BOARD_SIZE * SNAKE_BOARD_SIZE;

export interface Position {
  row: number;
  col: number;
}

export type SnakeDirection = "UP" | "DOWN" | "LEFT" | "RIGHT";

export interface SnakeQueue {
  cell: (Position | null)[];
  front: number;
  rear: number;
  length: number;
}

export interface SnakeGameState {
  queue: SnakeQueue;
  occupied: boolean[][];
  food: Position;
  score: number;
  direction: SnakeDirection;
  gameOver: boolean;
  collisionReason: "none" | "wall" | "self" | "full";
  ticks: number;
}

export function createEmptyGrid(): boolean[][] {
  return Array.from({ length: SNAKE_BOARD_SIZE }, () =>
    Array.from({ length: SNAKE_BOARD_SIZE }, () => false)
  );
}

export function enqueueSnake(q: SnakeQueue, newHead: Position): SnakeQueue {
  const nextCell = q.cell.slice();
  nextCell[q.rear] = { ...newHead };
  return {
    cell: nextCell,
    front: q.front,
    rear: (q.rear + 1) % SNAKE_MAX_LEN,
    length: Math.min(SNAKE_MAX_LEN, q.length + 1),
  };
}

export function dequeueSnake(q: SnakeQueue): { tail: Position; queue: SnakeQueue } {
  const tail = q.cell[q.front];
  if (!tail) {
    throw new Error("Attempted to dequeue from empty SnakeQueue");
  }
  const nextCell = q.cell.slice();
  nextCell[q.front] = null;
  return {
    tail,
    queue: {
      cell: nextCell,
      front: (q.front + 1) % SNAKE_MAX_LEN,
      rear: q.rear,
      length: Math.max(0, q.length - 1),
    },
  };
}

export function getSnakeHeadIndex(q: SnakeQueue): number {
  return (q.rear - 1 + SNAKE_MAX_LEN) % SNAKE_MAX_LEN;
}

export function getSnakeHead(q: SnakeQueue): Position {
  const idx = getSnakeHeadIndex(q);
  const head = q.cell[idx];
  if (!head) {
    throw new Error("SnakeQueue has no valid head cell");
  }
  return head;
}

export function getSnakeBodyOrdered(q: SnakeQueue): Position[] {
  const body: Position[] = [];
  for (let i = 0; i < q.length; i += 1) {
    const idx = (q.front + i) % SNAKE_MAX_LEN;
    const pos = q.cell[idx];
    if (pos) body.push(pos);
  }
  return body;
}

export function spawnSnakeFood(
  occupied: boolean[][],
  rng: () => number = Math.random
): Position {
  const open: Position[] = [];
  for (let r = 0; r < SNAKE_BOARD_SIZE; r += 1) {
    for (let c = 0; c < SNAKE_BOARD_SIZE; c += 1) {
      if (!occupied[r]?.[c]) {
        open.push({ row: r, col: c });
      }
    }
  }
  if (open.length === 0) return { row: -1, col: -1 };
  const idx = Math.floor(rng() * open.length) % open.length;
  return open[idx]!;
}

export function createInitialSnakeState(
  rng: () => number = Math.random
): SnakeGameState {
  let queue: SnakeQueue = {
    cell: Array.from({ length: SNAKE_MAX_LEN }, () => null),
    front: 0,
    rear: 0,
    length: 0,
  };
  const occupied = createEmptyGrid();

  const startCells: Position[] = [
    { row: 5, col: 2 },
    { row: 5, col: 3 },
    { row: 5, col: 4 },
  ];
  for (const pos of startCells) {
    queue = enqueueSnake(queue, pos);
    occupied[pos.row]![pos.col] = true;
  }

  return {
    queue,
    occupied,
    food: spawnSnakeFood(occupied, rng),
    score: 0,
    direction: "RIGHT",
    gameOver: false,
    collisionReason: "none",
    ticks: 0,
  };
}

export function isOppositeDirection(
  a: SnakeDirection,
  b: SnakeDirection
): boolean {
  return (
    (a === "UP" && b === "DOWN") ||
    (a === "DOWN" && b === "UP") ||
    (a === "LEFT" && b === "RIGHT") ||
    (a === "RIGHT" && b === "LEFT")
  );
}

/**
 * Mirrors move_snake() from c_snake_game.c:
 * 1) Wall bounds check
 * 2) If food eaten: increment score, defer food spawn until after enqueueing new head
 *    Otherwise: dequeue tail & clear occupied[tail] FIRST (departing-tail edge case!)
 * 3) O(1) occupied[newHead] self-collision check
 * 4) Enqueue newHead & mark occupied[newHead] = true
 */
export function stepSnakeGame(
  state: SnakeGameState,
  requestedDir?: SnakeDirection,
  rng: () => number = Math.random
): SnakeGameState {
  if (state.gameOver) return state;

  let dir = state.direction;
  if (
    requestedDir &&
    !(state.queue.length > 1 && isOppositeDirection(dir, requestedDir))
  ) {
    dir = requestedDir;
  }

  const head = getSnakeHead(state.queue);
  const newHead: Position = { row: head.row, col: head.col };
  switch (dir) {
    case "UP":
      newHead.row -= 1;
      break;
    case "DOWN":
      newHead.row += 1;
      break;
    case "LEFT":
      newHead.col -= 1;
      break;
    case "RIGHT":
      newHead.col += 1;
      break;
  }

  if (
    newHead.row < 0 ||
    newHead.row >= SNAKE_BOARD_SIZE ||
    newHead.col < 0 ||
    newHead.col >= SNAKE_BOARD_SIZE
  ) {
    return {
      ...state,
      direction: dir,
      gameOver: true,
      collisionReason: "wall",
    };
  }

  const nextOccupied = state.occupied.map((row) => row.slice());
  let nextQueue = state.queue;
  let nextScore = state.score;
  let ateFood = false;

  if (newHead.row === state.food.row && newHead.col === state.food.col) {
    ateFood = true;
    nextScore += 1;
  } else {
    const dq = dequeueSnake(nextQueue);
    nextQueue = dq.queue;
    nextOccupied[dq.tail.row]![dq.tail.col] = false;
  }

  if (nextOccupied[newHead.row]![newHead.col]) {
    return {
      ...state,
      direction: dir,
      gameOver: true,
      collisionReason: "self",
    };
  }

  nextQueue = enqueueSnake(nextQueue, newHead);
  nextOccupied[newHead.row]![newHead.col] = true;

  if (nextQueue.length >= SNAKE_MAX_LEN) {
    return {
      queue: nextQueue,
      occupied: nextOccupied,
      food: { row: -1, col: -1 },
      score: nextScore,
      direction: dir,
      gameOver: true,
      collisionReason: "full",
      ticks: state.ticks + 1,
    };
  }

  return {
    queue: nextQueue,
    occupied: nextOccupied,
    food: ateFood ? spawnSnakeFood(nextOccupied, rng) : state.food,
    score: nextScore,
    direction: dir,
    gameOver: false,
    collisionReason: "none",
    ticks: state.ticks + 1,
  };
}
