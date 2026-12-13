import { expect, it } from "vitest";
import { createYin, detectPitch, windowSizeFor } from "../src/dsp/yin";
import { tone, noise } from "./fixtures/signals";

it.each([60, 73.42, 82.41, 110, 146.83, 196, 246.94, 329.63, 1200])(
  "acha %s Hz com erro inferior a 4 cents",
  (hz) => {
    for (const rate of [44100, 48000]) {
      const pitch = detectPitch(tone(rate, hz), rate);
      expect(pitch).not.toBeNull();
      expect(Math.abs(1200 * Math.log2(pitch!.frequencyHz / hz))).toBeLessThan(
        4,
      );
    }
  },
);
it.each([
  [0.32, 0.52, 0.18],
  [0.12, 0.63, 0.11],
  [0.1, 0.7, 0.025],
])("preserva a fundamental com harmônicos %j", (...amplitudes) => {
  const rate = 48000,
    hz = 82.41;
  expect(
    detectPitch(tone(rate, hz, amplitudes), rate)?.frequencyHz,
  ).toBeCloseTo(hz, 0);
});
it("recusa silêncio, DC e ruído branco", () => {
  const rate = 48000,
    n = windowSizeFor(rate),
    yin = createYin(rate);
  expect(yin(new Float32Array(n))).toBeNull();
  expect(yin(new Float32Array(n).fill(0.2))).toBeNull();
  expect(yin(noise(n))).toBeNull();
});
it.each([49, 55, 1280, 1500, 2500])(
  "recusa %s Hz fora da faixa sem reportar sub-harmônica",
  (hz) => {
    expect(detectPitch(tone(48000, hz), 48000)).toBeNull();
  },
);
it("mede mediana abaixo de metade da janela de 42,7 ms a 48 kHz", () => {
  const yin = createYin(48000),
    input = tone(48000, 82.41, [0.3, 0.4, 0.15]),
    budget = input.length / 48 / 2;
  for (let i = 0; i < 10; i++) yin(input);
  const times = Array.from({ length: 40 }, () => {
    const a = performance.now();
    yin(input);
    return performance.now() - a;
  }).sort((a, b) => a - b);
  const median = (times[19]! + times[20]!) / 2;
  const p95 = times[37]!;
  console.info(
    `YIN 48 kHz: mediana ${median.toFixed(2)} ms, p95 ${p95.toFixed(2)} ms (orçamento ${budget.toFixed(2)} ms)`,
  );
  expect(median).toBeLessThan(budget);
});
