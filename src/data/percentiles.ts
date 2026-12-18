/**
 * Cold-Start Percentile Engine (Recalibrated Harsher Curve)
 * Seeded 200-score realistic distribution:
 * - Median ~$180
 * - Top 10% ~$15,000+
 * - Top 1% ~$150,000+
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
  const rng = mulberry32(20261220);
  const scores: number[] = [];

  for (let i = 0; i < count; i++) {
    const p = (i + 0.5) / count;
    const jitter = 0.85 + rng() * 0.3;

    let val: number;
    if (p < 0.70) {
      // Bottom 70%: rough/chaotic finger drawings ($12 - $480, median ~$180)
      const t = p / 0.7;
      val = (12 + Math.pow(t, 1.35) * 468) * jitter;
    } else if (p < 0.90) {
      // 70% - 90%: decent recognizable attempts ($500 - $15,000)
      const t = (p - 0.7) / 0.2;
      val = (500 + Math.pow(t, 2.0) * 14_500) * jitter;
    } else if (p < 0.99) {
      // Top 10% - Top 1%: $15,000 - $150,000
      const t = (p - 0.9) / 0.09;
      val = (15_000 + Math.pow(t, 1.8) * 135_000) * jitter;
    } else {
      // Top 1%: $150,000 - $450,000+
      const t = (p - 0.99) / 0.01;
      val = (150_000 + t * 300_000) * jitter;
    }

    scores.push(Math.max(12, Math.round(val)));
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
