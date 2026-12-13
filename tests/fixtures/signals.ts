import { windowSizeFor } from "../../src/dsp/yin";

export function tone(
  sampleRate: number,
  frequency: number,
  harmonics = [0.5],
): Float32Array {
  return Float32Array.from({ length: windowSizeFor(sampleRate) }, (_, i) =>
    harmonics.reduce(
      (sample, amplitude, h) =>
        sample +
        amplitude *
          Math.sin((2 * Math.PI * frequency * (h + 1) * i) / sampleRate),
      0,
    ),
  );
}

export function noise(length: number): Float32Array {
  let seed = 17;
  return Float32Array.from({ length }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed / 2 ** 32 - 0.5) * 0.6;
  });
}
