import { expect, it } from "vitest";
import { PitchWindow } from "../src/audio/window";
import { tone } from "./fixtures/signals";
import type { PitchResult } from "../src/dsp/yin";

it("junta blocos como o AudioWorklet e publica apenas frequência e confiança", () => {
  const chunks = new PitchWindow(48000),
    out: Array<PitchResult | null> = [];
  const frame = tone(48000, 82.41, [0.3, 0.6, 0.18]);
  for (let i = 0; i < frame.length; i += 128)
    chunks.add(frame.subarray(i, i + 128), (x) => out.push(x));
  expect(out).toHaveLength(1);
  expect(Object.keys(out[0]!)).toEqual(["frequencyHz", "confidence"]);
  expect(out[0]?.frequencyHz).toBeCloseTo(82.41, 0);
  for (let i = 0; i < 44; i++)
    chunks.add(new Float32Array(128), (x) => out.push(x));
  expect(out.at(-1)).toBeNull();
});
