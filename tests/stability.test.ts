import { expect, it } from "vitest";
import { Stability } from "../src/dsp/stability";
import { frequencyAt } from "../src/dsp/tunings";

const e = (cents = 0) => ({
  frequencyHz: frequencyAt(40 + cents / 100),
  confidence: 0.97,
});
it("aguarda 300 ms de leituras antes de mostrar afinado", () => {
  const state = new Stability();
  for (let at = 0; at < 300; at += 50) state.add(e(5), at);
  expect(state.snapshot(299, "standard").tuned).toBe(false);
  state.add(e(5), 300);
  expect(state.snapshot(300, "standard").tuned).toBe(true);
  expect(state.snapshot(1300, "standard").reading).toBeNull();
});
it("a mediana rejeita uma oscilação e a série guarda só cinco segundos", () => {
  const state = new Stability();
  [0, 1, 2, -2, 22].forEach((value, i) => state.add(e(value), i * 50));
  expect(state.snapshot(200, "standard").reading?.cents).toBeCloseTo(1);
  for (let at = 250; at <= 6200; at += 50) state.add(e(), at);
  const { history, reading } = state.snapshot(6200, "standard");
  expect(history[0]?.at).toBe(1200);
  expect(reading?.noteName).toBe("E");
});
it("não consolida baixa confiança, mudança de nota ou pausa longa", () => {
  const state = new Stability();
  state.add(e(), 0);
  state.add({ ...e(), confidence: 0.7 }, 100);
  state.add(null, 250);
  expect(state.snapshot(999, "standard").tuned).toBe(false);
  state.add({ ...e(), frequencyHz: 110 }, 1100);
  expect(state.snapshot(1100, "standard").reading?.noteName).toBe("A");
  expect(state.snapshot(1100, "standard").tuned).toBe(false);
});
