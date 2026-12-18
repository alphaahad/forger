/**
 * Cold-Start Percentile Engine
 * Seeded 200-score realistic log-normal bell curve ($20 to $4,500,000)
 * merged with local session scores to compute accurate globalPercentile.
 */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateSeededBellCurve(count = 200): number[] {
  const rng = mulberry32(20261219);
  const scores: number[] = [];

  // Log-normal parameters: median around ~$45,000, spanning $20 to $4,500,000
  const mu = Math.log(48_000);
  const sigma = 1.65;

  for (let i = 0; i < count; i++) {
    // Box-Muller transform for normal variate
    const u1 = Math.max(1e-6, rng());
    const u2 = rng();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const raw = Math.exp(mu + sigma * z);
    const clamped = Math.max(20, Math.min(4_500_000, Math.round(raw)));
    scores.push(clamped);
  }

  scores.sort((a, b) => a - b);
  return scores;
}

export const SEEDED_DAILY_SCORES: number[] = generateSeededBellCurve(200);

export interface PercentileResult {
  /** 1..99 where 99 = beat 99% of forgers */
  globalPercentile: number;
  /** 1..99 where 1 = Top 1% */
  topPercent: number;
  label: string;
}

export function computeGlobalPercentile(
  scoreUsd: number,
  localSessionScores: number[] = []
): PercentileResult {
  const combined = [...SEEDED_DAILY_SCORES, ...localSessionScores].filter(
    (n) => Number.isFinite(n) && n >= 0
  );

  if (combined.length === 0) {
    return {
      globalPercentile: 50,
      topPercent: 50,
      label: "Top 50% of today's forgers",
    };
  }

  if (scoreUsd <= 0) {
    return {
      globalPercentile: 1,
      topPercent: 99,
      label: "Bottom 1% of today's forgers",
    };
  }

  let beaten = 0;
  for (const s of combined) {
    if (s <= scoreUsd) beaten++;
  }

  const globalPercentile = Math.max(
    1,
    Math.min(99, Math.round((beaten / combined.length) * 100))
  );
  const topPercent = Math.max(1, 100 - globalPercentile);

  return {
    globalPercentile,
    topPercent,
    label: `Top ${topPercent}% of today's forgers`,
  };
}
