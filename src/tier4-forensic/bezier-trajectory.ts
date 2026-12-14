/**
 * Bezier trajectory residual - candidate C-BEZ01 (ADVISORY,
 * 2026-12-04; REGISTRATION-C-BEZ01-2026-12-04.md in the research
 * tree). Advisory only.
 *
 * THE IDEA. A scripted driver moves the pointer along a curve it
 * computed - very often an exact low-degree Bezier. A human hand
 * rides a similar spine but adds tremor (sub-pixel to ~2px Gaussian
 * noise per axis) and mid-course corrections. Fit the observed
 * trajectory with least-squares Bezier curves of degree 2 and 3
 * (Bernstein basis over normalized time) and take the RMS Euclidean
 * residual of the better fit: a pure-Bezier path fits almost
 * exactly; a hand path does not.
 *
 * WHAT THE LAB MEASURED (synthetic population only): arm A = 120
 * pure Bezier trajectories (degree 2 / 3, sampled every 8 ms),
 * arm C = 120 Bezier spines + tremor + 1-2 mid-course corrections.
 * Threshold = p95 of arm A residuals (0.107 px in lab units): arm A
 * below-threshold rate 0.95, arm C below rate 0.0, FP (arm C read as
 * driver) 0.0. Arm B - REAL human trajectories - was NOT MEASURED:
 * the farm corpus has no mouse-coordinate field (measured and
 * closed 2026-12-05, C1415: 22 farm files, 511,484 events, no such
 * field). Every claim for this module is bounded by that sentence:
 * it separates SIMULATED driver paths from SIMULATED hand paths;
 * nothing here is evidence about real human hands, and a driver
 * that adds tremor and corrections leaves this statistic's reach.
 *
 * Client-collected trajectories are untrusted input; the host
 * should treat a "driver-like" verdict as one weak signal among
 * many, never as a sole gate. The threshold is the host's to fit on
 * its own calibration set (the lab's 0.107 is in lab pixel units at
 * lab sampling and does not transfer).
 */

export interface TrajectoryPoint {
  x: number;
  y: number;
  /** Timestamp (any unit; only relative spacing is used). Optional:
   *  when absent, points are treated as uniformly spaced. */
  t?: number;
}

function bernstein(j: number, d: number, u: number): number {
  // Binomial coefficient C(d, j) for d in {2, 3}.
  const c = d === 2 ? [1, 2, 1][j] as number : [1, 3, 3, 1][j] as number;
  return c * Math.pow(u, j) * Math.pow(1 - u, d - j);
}

/** Least-squares fit of one coordinate against the Bernstein basis;
 *  returns fitted values at the sample times. Small dense solve via
 *  normal equations + Gaussian elimination (degree <= 3). */
function fitCoordinate(ts: readonly number[], vs: readonly number[], degree: number): number[] {
  const m = degree + 1;
  const ata: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const atb: number[] = new Array<number>(m).fill(0);
  const cell = (i: number, j: number): number => (ata[i] as number[])[j] as number;
  const setCell = (i: number, j: number, v: number): void => {
    (ata[i] as number[])[j] = v;
  };
  for (let i = 0; i < ts.length; i++) {
    const basis: number[] = [];
    for (let j = 0; j < m; j++) basis.push(bernstein(j, degree, ts[i] as number));
    for (let a = 0; a < m; a++) {
      for (let b = 0; b < m; b++) setCell(a, b, cell(a, b) + (basis[a] as number) * (basis[b] as number));
      atb[a] = (atb[a] as number) + (basis[a] as number) * (vs[i] as number);
    }
  }
  // Gaussian elimination with partial pivoting.
  for (let col = 0; col < m; col++) {
    let pivot = col;
    for (let r = col + 1; r < m; r++) {
      if (Math.abs(cell(r, col)) > Math.abs(cell(pivot, col))) pivot = r;
    }
    if (pivot !== col) {
      const tmpRow = ata[pivot] as number[];
      ata[pivot] = ata[col] as number[];
      ata[col] = tmpRow;
      const tmpB = atb[pivot] as number;
      atb[pivot] = atb[col] as number;
      atb[col] = tmpB;
    }
    const diag = cell(col, col);
    if (Math.abs(diag) < 1e-12) continue;
    for (let r = 0; r < m; r++) {
      if (r === col) continue;
      const factor = cell(r, col) / diag;
      if (factor === 0) continue;
      for (let c = col; c < m; c++) setCell(r, c, cell(r, c) - factor * cell(col, c));
      atb[r] = (atb[r] as number) - factor * (atb[col] as number);
    }
  }
  const coef: number[] = new Array<number>(m).fill(0);
  for (let j = 0; j < m; j++) {
    const diag = cell(j, j);
    coef[j] = Math.abs(diag) < 1e-12 ? 0 : (atb[j] as number) / diag;
  }
  return ts.map((u) => {
    let v = 0;
    for (let j = 0; j < m; j++) v += (coef[j] as number) * bernstein(j, degree, u);
    return v;
  });
}

/** RMS Euclidean residual of the better of the degree-2 / degree-3
 *  least-squares Bezier fits, in the points' own coordinate units. */
export function bezierTrajectoryResidual(points: readonly TrajectoryPoint[]): number {
  if (points.length < 4) return NaN;
  const t0 = points[0]?.t ?? 0;
  const t1 = points[points.length - 1]?.t ?? points.length - 1;
  const span = t1 - t0;
  const ts = points.map((p, i) => (span > 0 ? ((p.t ?? i) - t0) / span : i / (points.length - 1)));
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  let best = Infinity;
  for (const degree of [2, 3]) {
    const fx = fitCoordinate(ts, xs, degree);
    const fy = fitCoordinate(ts, ys, degree);
    let sum = 0;
    for (let i = 0; i < points.length; i++) {
      const dx = (fx[i] as number) - (xs[i] as number);
      const dy = (fy[i] as number) - (ys[i] as number);
      sum += dx * dx + dy * dy;
    }
    best = Math.min(best, Math.sqrt(sum / points.length));
  }
  return best;
}

export interface BezierTrajectoryScorer {
  /** residual <= threshold reads "driver-like" (a pure-Bezier path).
   *  The threshold MUST be fitted on the host's own calibration
   *  trajectories (lab rule: p95 of known driver residuals). */
  score(points: readonly TrajectoryPoint[]): { residual: number; driverLike: boolean; enforcement: "none" };
}

export function createBezierTrajectoryScorer(options: { threshold: number }): BezierTrajectoryScorer {
  return {
    score(points) {
      const residual = bezierTrajectoryResidual(points);
      return { residual, driverLike: Number.isFinite(residual) && residual <= options.threshold, enforcement: "none" };
    },
  };
}
