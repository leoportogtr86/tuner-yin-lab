import { createYin, windowSizeFor, YIN, type PitchResult } from "../dsp/yin";

export class PitchWindow {
  private readonly ring: Float32Array;
  private readonly window: Float32Array;
  private readonly detect: (samples: Float32Array) => PitchResult | null;
  private readonly hop: number;
  private cursor = 0;
  private filled = 0;
  private untilAnalysis: number;

  constructor(sampleRate: number) {
    const size = windowSizeFor(sampleRate);
    this.ring = new Float32Array(size);
    this.window = new Float32Array(size);
    this.detect = createYin(sampleRate);
    this.hop = Math.round(sampleRate * YIN.hopSeconds);
    this.untilAnalysis = size;
  }

  add(
    samples: Float32Array,
    publish: (result: PitchResult | null) => void,
  ): void {
    const size = this.ring.length;
    for (const sample of samples) {
      this.ring[this.cursor] = sample;
      this.cursor = (this.cursor + 1) % size;
      this.filled = Math.min(size, this.filled + 1);
      this.untilAnalysis--;
      if (!this.untilAnalysis && this.filled === size) {
        this.window.set(this.ring.subarray(this.cursor));
        this.window.set(this.ring.subarray(0, this.cursor), size - this.cursor);
        publish(this.detect(this.window));
        this.untilAnalysis = this.hop;
      }
    }
  }
}
