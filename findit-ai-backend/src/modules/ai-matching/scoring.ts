/**
 * Pure factor-scoring functions for the matching engine.
 *
 * Every factor returns a value in [0, 1]. The weighted composite is renormalised
 * so that missing factors do not penalise the overall score.
 */

export interface FactorScores {
  semantic?: number;
  image?: number;
  category?: number;
  location?: number;
  time?: number;
  attributes?: number;
}

export interface Weights {
  semantic: number;
  image: number;
  category: number;
  location: number;
  time: number;
  attributes: number;
}

export interface ComputedScore {
  /** 0 – 100 */
  score: number;
  /** All factor values that were defined (0 – 1). Scaled values live in `factorScaled`. */
  factors: Required<FactorScores> | Partial<FactorScores>;
  /** Factor * normalised-weight for each available factor (also 0 – 1). */
  factorScaled: Partial<FactorScores>;
  /** Weights that were actually used after renormalisation. */
  weightsUsed: Partial<Weights>;
}

export function composite(factors: FactorScores, weights: Weights): ComputedScore {
  const available: Partial<Weights> = {};
  let totalW = 0;
  (Object.keys(weights) as (keyof Weights)[]).forEach((k) => {
    const v = factors[k];
    if (v != null && !Number.isNaN(v)) {
      available[k] = weights[k];
      totalW += weights[k];
    }
  });
  if (totalW === 0) return { score: 0, factors, factorScaled: {}, weightsUsed: {} };

  const weightsUsed: Partial<Weights> = {};
  (Object.keys(available) as (keyof Weights)[]).forEach((k) => {
    weightsUsed[k] = (available[k] as number) / totalW;
  });

  let sum = 0;
  const factorScaled: Partial<FactorScores> = {};
  (Object.keys(weightsUsed) as (keyof Weights)[]).forEach((k) => {
    const w = weightsUsed[k] as number;
    const f = factors[k] as number;
    const scaled = f * w;
    factorScaled[k] = scaled;
    sum += scaled;
  });

  return {
    score: Math.round(Math.max(0, Math.min(1, sum)) * 10000) / 100, // 0..100 with 2 decimals
    factors,
    factorScaled,
    weightsUsed,
  };
}

/** Category similarity:
 *   exact → 1
 *   same parent (sibling) → 0.6
 *   candidate is ancestor of other (or vice versa) → 0.8
 *   same root (same tree) → 0.3
 *   otherwise → 0 */
export function categorySimilarity(
  a: { id: string | null; parentId: string | null } | null,
  b: { id: string | null; parentId: string | null } | null,
): number | undefined {
  if (!a?.id && !b?.id) return undefined;
  if (!a?.id || !b?.id) return 0.1;
  if (a.id === b.id) return 1;
  if (a.parentId && a.parentId === b.id) return 0.8;
  if (b.parentId && b.parentId === a.id) return 0.8;
  if (a.parentId && a.parentId === b.parentId) return 0.6;
  return 0;
}

/** Location proximity by distance in metres.
 *   0 m    → 1
 *   50 m   → ~0.95
 *   200 m  → ~0.8
 *   500 m  → 0.5
 *   1000 m → ~0.3
 *   5000 m → ~0
 */
export function locationProximityFromMeters(distanceMeters: number | null | undefined): number | undefined {
  if (distanceMeters == null) return undefined;
  if (distanceMeters < 0) return undefined;
  const d = distanceMeters;
  // logistic-like decay; 500 m is the 0.5 midpoint
  return Math.max(0, Math.min(1, 1 / (1 + d / 500)));
}

/** Time proximity. 0-day Δ → 1, 30 days → ~0.1, 90 days → ~0 */
export function timeProximity(lostAt: Date, foundAt: Date): number {
  const diffDays = Math.abs(lostAt.getTime() - foundAt.getTime()) / (1000 * 60 * 60 * 24);
  // Half-life around 10 days.
  return Math.max(0, Math.exp(-diffDays / 10));
}

/** Simple attribute Jaccard-ish over brand, model, color. */
export function attributeOverlap(
  a: { brand: string | null; model: string | null; color: string | null },
  b: { brand: string | null; model: string | null; color: string | null },
): number | undefined {
  const norm = (s: string | null) => (s ? s.trim().toLowerCase() : null);
  const aa = { brand: norm(a.brand), model: norm(a.model), color: norm(a.color) };
  const bb = { brand: norm(b.brand), model: norm(b.model), color: norm(b.color) };
  const present = [['brand', aa.brand, bb.brand], ['model', aa.model, bb.model], ['color', aa.color, bb.color]]
    .filter(([, x, y]) => !!x || !!y);
  if (present.length === 0) return undefined;
  let hits = 0;
  for (const [, x, y] of present) {
    if (x && y && x === y) hits += 1;
    else if (x && y && (x as string).includes(y as string)) hits += 0.5;
    else if (x && y && (y as string).includes(x as string)) hits += 0.5;
  }
  return hits / present.length;
}
