export const frequencyAt = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export interface GuitarString {
  number: number;
  label: string;
  midi: number;
  frequencyHz: number;
}

function strings(notes: Array<[string, number]>): GuitarString[] {
  return notes.map(([label, midi], index) => ({
    number: 6 - index,
    label,
    midi,
    frequencyHz: frequencyAt(midi),
  }));
}

export const tunings = {
  standard: {
    name: "Padrão",
    shorthand: "E A D G B E",
    strings: strings([
      ["E2", 40],
      ["A2", 45],
      ["D3", 50],
      ["G3", 55],
      ["B3", 59],
      ["E4", 64],
    ]),
  },
  dropD: {
    name: "Drop D",
    shorthand: "D A D G B E",
    strings: strings([
      ["D2", 38],
      ["A2", 45],
      ["D3", 50],
      ["G3", 55],
      ["B3", 59],
      ["E4", 64],
    ]),
  },
  halfDown: {
    name: "Meio tom abaixo",
    shorthand: "E♭ A♭ D♭ G♭ B♭ E♭",
    strings: strings([
      ["E♭2", 39],
      ["A♭2", 44],
      ["D♭3", 49],
      ["G♭3", 54],
      ["B♭3", 58],
      ["E♭4", 63],
    ]),
  },
  dadgad: {
    name: "DADGAD",
    shorthand: "D A D G A D",
    strings: strings([
      ["D2", 38],
      ["A2", 45],
      ["D3", 50],
      ["G3", 55],
      ["A3", 57],
      ["D4", 62],
    ]),
  },
} as const;
export type Tuning = keyof typeof tunings;
