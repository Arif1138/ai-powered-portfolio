/**
 * Exact numerical port of Arif1138/Differential_Equations_Homework_1 (RK4.py & main.py).
 * Default parameters match the original system:
 *   dx/dt = alpha * x - beta * x * y   (default alpha=1, beta=1 -> x - x*y)
 *   dy/dt = delta * x * y - gamma * y  (default delta=1, gamma=1 -> x*y - y)
 *   x0 = 4.0, y0 = 0.2, h = 0.01, t in [0, 40]
 */

export interface LotkaVolterraParams {
  alpha: number;
  beta: number;
  delta: number;
  gamma: number;
  x0: number;
  y0: number;
  stepH: number;
  tMax: number;
}

export const LOTKA_VOLTERRA_DEFAULT_PARAMS: LotkaVolterraParams = {
  alpha: 1.0,
  beta: 1.0,
  delta: 1.0,
  gamma: 1.0,
  x0: 4.0,
  y0: 0.2,
  stepH: 0.01,
  tMax: 40,
};

export const LOTKA_VOLTERRA_README_PRESETS = [
  { label: "(1.1, 1.0)", x0: 1.1, y0: 1.0 },
  { label: "(2.0, 1.0)", x0: 2.0, y0: 1.0 },
  { label: "(4.0, 1.0)", x0: 4.0, y0: 1.0 },
  { label: "(4.0, 0.2)", x0: 4.0, y0: 0.2 },
] as const;

export interface TrajectoryPoint {
  t: number;
  x: number;
  y: number;
}

export interface LotkaVolterraResult {
  rk4: TrajectoryPoint[];
  euler: TrajectoryPoint[];
  equilibrium: { x: number; y: number };
  maxPopulation: number;
}

export function simulateLotkaVolterra(
  params: LotkaVolterraParams
): LotkaVolterraResult {
  const { alpha, beta, delta, gamma, x0, y0 } = params;
  const h = Math.max(0.005, Math.min(0.1, params.stepH));
  const tMax = Math.max(5, Math.min(60, params.tMax));
  const totalSteps = Math.round(tMax / h);
  const sampleStride = Math.max(1, Math.floor(totalSteps / 260));

  const fx = (x: number, y: number) => alpha * x - beta * x * y;
  const fy = (x: number, y: number) => delta * x * y - gamma * y;

  let rx = x0;
  let ry = y0;
  let ex = x0;
  let ey = y0;

  const rk4: TrajectoryPoint[] = [{ t: 0, x: rx, y: ry }];
  const euler: TrajectoryPoint[] = [{ t: 0, x: ex, y: ey }];
  let maxPop = Math.max(x0, y0, gamma / delta, alpha / beta, 1);

  for (let i = 1; i <= totalSteps; i += 1) {
    const t = i * h;

    // 4th-order Runge-Kutta (matching RK4.py)
    const k1 = fx(rx, ry);
    const l1 = fy(rx, ry);
    const k2 = fx(rx + (k1 * h) / 2, ry + (l1 * h) / 2);
    const l2 = fy(rx + (k1 * h) / 2, ry + (l1 * h) / 2);
    const k3 = fx(rx + (k2 * h) / 2, ry + (l2 * h) / 2);
    const l3 = fy(rx + (k2 * h) / 2, ry + (l2 * h) / 2);
    const k4 = fx(rx + h * k3, ry + h * l3);
    const l4 = fy(rx + h * k3, ry + h * l3);

    rx = Math.max(0, Math.min(50, rx + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4)));
    ry = Math.max(0, Math.min(50, ry + (h / 6) * (l1 + 2 * l2 + 2 * l3 + l4)));

    // Forward Euler (matching main.py)
    const nextEx = ex + h * fx(ex, ey);
    const nextEy = ey + h * fy(ex, ey);
    ex = Math.max(0, Math.min(20, nextEx));
    ey = Math.max(0, Math.min(20, nextEy));

    if (i % sampleStride === 0 || i === totalSteps) {
      rk4.push({ t, x: rx, y: ry });
      euler.push({ t, x: ex, y: ey });
      maxPop = Math.max(maxPop, rx, ry);
    }
  }

  return {
    rk4,
    euler,
    equilibrium: {
      x: gamma / Math.max(0.01, delta),
      y: alpha / Math.max(0.01, beta),
    },
    maxPopulation: Math.min(25, maxPop * 1.12),
  };
}
