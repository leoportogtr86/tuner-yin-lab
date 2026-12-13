export interface PitchResult {
  frequencyHz: number;
  confidence: number;
}

export const YIN = {
  minHz: 60,
  maxHz: 1200,
  threshold: 0.1,
  minRms: 0.006,
  hopSeconds: 0.05,
} as const;

export interface YinOptions {
  minHz: number;
  maxHz: number;
  threshold: number;
  minRms: number;
}

export function windowSizeFor(sampleRate: number, minHz = YIN.minHz): number {
  return 2 ** Math.ceil(Math.log2(Math.ceil((2.3 * sampleRate) / minHz)));
}

function rmsAC(samples: Float32Array): number {
  let sum = 0,
    squares = 0;
  for (const sample of samples) {
    sum += sample;
    squares += sample * sample;
  }
  return Math.sqrt(
    Math.max(0, squares / samples.length - (sum / samples.length) ** 2),
  );
}

function normalizedDifference(
  samples: Float32Array,
  work: Float64Array,
  limit: number,
  width: number,
): void {
  // Primeiro calculamos a diferença; a soma acumulada produz a CMNDF no mesmo buffer.
  work[0] = 1;
  let running = 0;
  for (let lag = 1; lag <= limit; lag++) {
    let sum = 0;
    for (let i = 0; i < width; i++) {
      const difference = samples[i]! - samples[i + lag]!;
      sum += difference * difference;
    }
    running += sum;
    work[lag] = running > 0 ? (sum * lag) / running : 1;
  }
}

function trough(
  work: Float64Array,
  limit: number,
  threshold: number,
): number | null {
  // Procurar também abaixo do atraso mínimo permitido evita chamar uma senóide
  // aguda fora da faixa de sua meia frequência.
  for (let i = 2; i < limit; i++) {
    if (
      work[i]! < threshold &&
      work[i]! <= work[i - 1]! &&
      work[i]! <= work[i + 1]!
    )
      return i;
  }
  return null;
}

function refine(work: Float64Array, lag: number): number {
  const [a, b, c] = [work[lag - 1]!, work[lag]!, work[lag + 1]!];
  const curvature = 2 * (a - 2 * b + c);
  return (
    lag +
    (curvature > 0 ? Math.min(0.5, Math.max(-0.5, (a - c) / curvature)) : 0)
  );
}

function preferFundamental(
  work: Float64Array,
  lag: number,
  limit: number,
  sampleRate: number,
  minHz: number,
): number {
  const doubled = 2 * lag;
  if (doubled + 2 >= limit) return lag;
  let best = doubled;
  for (let i = doubled - 2; i <= doubled + 2; i++) {
    if (work[i]! < work[best]!) best = i;
  }
  // Só trocar se o vale da oitava inferior for materialmente mais periódico.
  return work[lag]! - work[best]! > 0.025 &&
    work[best]! < 0.6 * work[lag]! &&
    sampleRate / refine(work, best) >= minHz
    ? best
    : lag;
}

export function createYin(
  sampleRate: number,
  options: Partial<YinOptions> = {},
) {
  const config = { ...YIN, ...options };
  const limit = Math.ceil(sampleRate / config.minHz) + 2;
  const work = new Float64Array(limit + 1);
  return (samples: Float32Array): PitchResult | null => {
    const width = samples.length - limit;
    if (width < limit || !(rmsAC(samples) >= config.minRms)) return null;
    normalizedDifference(samples, work, limit, width);
    const lag = trough(work, limit, config.threshold);
    if (lag === null) return null;
    const first = sampleRate / refine(work, lag);
    if (first < config.minHz * 0.999 || first > config.maxHz * 1.001)
      return null;
    const chosen = preferFundamental(
      work,
      lag,
      limit,
      sampleRate,
      config.minHz,
    );
    const frequencyHz = Math.min(
      config.maxHz,
      Math.max(config.minHz, sampleRate / refine(work, chosen)),
    );
    return {
      frequencyHz,
      confidence: Math.min(1, Math.max(0, 1 - work[chosen]!)),
    };
  };
}

export function detectPitch(
  samples: Float32Array,
  sampleRate: number,
  options?: Partial<YinOptions>,
): PitchResult | null {
  return createYin(sampleRate, options)(samples);
}
