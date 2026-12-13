import { readNote, type NoteReading } from "./note";
import type { Tuning } from "./tunings";
import type { PitchResult } from "./yin";

export interface TrendPoint {
  at: number;
  cents: number;
  midi: number;
}
export const stabilization = {
  threshold: 0.9,
  historyMs: 5000,
  holdMs: 300,
  listenAfterMs: 1000,
  windowReads: 5,
  continuityMs: 180,
  tunedCents: 5,
} as const;

export class Stability {
  private recent: number[] = [];
  private samples: TrendPoint[] = [];
  private lastAt = -Infinity;
  private centerAt: number | undefined;
  private key: number | undefined;
  private smoothed: number | undefined;

  reset() {
    this.recent = [];
    this.samples = [];
    this.lastAt = -Infinity;
    this.centerAt = undefined;
    this.key = undefined;
    this.smoothed = undefined;
  }

  add(pitch: PitchResult | null, now: number): void {
    if (
      !pitch ||
      !Number.isFinite(pitch.frequencyHz) ||
      pitch.frequencyHz <= 0 ||
      !(pitch.confidence >= stabilization.threshold)
    ) {
      if (now - this.lastAt >= stabilization.continuityMs) {
        this.centerAt = undefined;
        this.recent = [];
      }
      return;
    }
    const reading = readNote(pitch.frequencyHz, "standard")!;
    if (
      reading.midi !== this.key ||
      now - this.lastAt > stabilization.continuityMs
    ) {
      this.recent = [];
      this.centerAt = undefined;
      this.key = reading.midi;
    }
    this.recent.push(pitch.frequencyHz);
    if (this.recent.length > stabilization.windowReads) this.recent.shift();
    const sorted = [...this.recent].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    this.smoothed =
      sorted.length % 2
        ? sorted[mid]!
        : Math.sqrt(sorted[mid - 1]! * sorted[mid]!);
    const smooth = readNote(this.smoothed, "standard")!;
    this.lastAt = now;
    const inside = Math.abs(smooth.cents) <= stabilization.tunedCents + 1e-9;
    this.centerAt = inside ? (this.centerAt ?? now) : undefined;
    this.samples.push({ at: now, cents: smooth.cents, midi: smooth.midi });
    this.prune(now);
  }

  private prune(now: number): void {
    const first = this.samples.findIndex(
      (point) => now - point.at <= stabilization.historyMs,
    );
    this.samples = first === -1 ? [] : this.samples.slice(first);
  }

  snapshot(
    now: number,
    tuning: Tuning,
  ): {
    reading: NoteReading | null;
    tuned: boolean;
    history: ReadonlyArray<TrendPoint>;
  } {
    this.prune(now);
    const reading =
      this.smoothed !== undefined &&
      now - this.lastAt < stabilization.listenAfterMs
        ? readNote(this.smoothed, tuning)
        : null;
    const tuned =
      !!reading &&
      this.centerAt !== undefined &&
      this.lastAt - this.centerAt >= stabilization.holdMs &&
      now - this.lastAt <= stabilization.continuityMs;
    return { reading, tuned, history: this.samples };
  }
}
