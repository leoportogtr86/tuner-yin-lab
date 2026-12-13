import { PitchWindow } from "./window";
import type { PitchResult } from "../dsp/yin";

// Declarações mínimas do escopo separado do AudioWorklet.
declare const sampleRate: number;
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}
declare function registerProcessor(
  name: string,
  processor: typeof AudioWorkletProcessor,
): void;

class YinProcessor extends AudioWorkletProcessor {
  private readonly window = new PitchWindow(sampleRate);
  private readonly publish = (pitch: PitchResult | null) =>
    this.port.postMessage(pitch);

  process(inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    for (const output of outputs) for (const channel of output) channel.fill(0);
    const channel = inputs[0]?.[0];
    if (channel?.length) this.window.add(channel, this.publish);
    return true;
  }
}
registerProcessor("yin-pitch", YinProcessor);
