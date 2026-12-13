import { frequencyAt, tunings, type Tuning } from "./tunings";

const noteNames = [
  "C",
  "C♯",
  "D",
  "D♯",
  "E",
  "F",
  "F♯",
  "G",
  "G♯",
  "A",
  "A♯",
  "B",
] as const;

export interface NoteReading {
  midi: number;
  noteName: string;
  octave: number;
  cents: number;
  nearestString: string;
}

export function centsFrom(frequency: number, target: number): number {
  return 1200 * Math.log2(frequency / target);
}

export function readNote(
  frequency: number,
  tuning: Tuning,
): NoteReading | null {
  if (!Number.isFinite(frequency) || frequency <= 0) return null;
  const midi = Math.round(69 + centsFrom(frequency, 440) / 100);
  const spelling =
    tuning === "halfDown"
      ? ({ 1: "D♭", 3: "E♭", 6: "G♭", 8: "A♭", 10: "B♭" } as Record<
          number,
          string
        >)
      : {};
  const pitchClass = ((midi % 12) + 12) % 12;
  const nearest = tunings[tuning].strings.reduce((best, string) =>
    Math.abs(centsFrom(frequency, string.frequencyHz)) <
    Math.abs(centsFrom(frequency, best.frequencyHz))
      ? string
      : best,
  );
  return {
    midi,
    noteName: spelling[pitchClass] ?? noteNames[pitchClass] ?? "?",
    octave: Math.floor(midi / 12) - 1,
    cents: centsFrom(frequency, frequencyAt(midi)),
    nearestString: `${nearest.number}ª corda · ${nearest.label}`,
  };
}
