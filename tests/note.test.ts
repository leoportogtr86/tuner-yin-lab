import { expect, it } from "vitest";
import { readNote } from "../src/dsp/note";
import { frequencyAt, type Tuning } from "../src/dsp/tunings";

it("usa Lá4=440 Hz e lê Mi2 sem desvio", () => {
  expect(frequencyAt(69)).toBe(440);
  expect(readNote(frequencyAt(40), "standard")).toMatchObject({
    noteName: "E",
    octave: 2,
    cents: 0,
  });
});
it("cai próximo de 50 cents na fronteira do semitom", () => {
  expect(Math.abs(readNote(frequencyAt(40.5), "standard")!.cents)).toBeCloseTo(
    50,
  );
});
it.each<[Tuning, number, string]>([
  ["standard", 40, "6ª corda · E2"],
  ["dropD", 38, "6ª corda · D2"],
  ["halfDown", 39, "6ª corda · E♭2"],
  ["dadgad", 62, "1ª corda · D4"],
])("identifica a corda-alvo em %s", (tuning, midi, nearestString) => {
  expect(readNote(frequencyAt(midi), tuning)?.nearestString).toBe(
    nearestString,
  );
});
it("rejeita frequências inválidas", () =>
  expect(readNote(0, "standard")).toBeNull());
