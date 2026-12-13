import {
  microphoneError,
  startMicrophone,
  type AudioSession,
} from "../audio/microphone";
import { Stability } from "../dsp/stability";
import type { Tuning } from "../dsp/tunings";
import {
  controls,
  render,
  renderTrend,
  type Display,
  type Mode,
} from "./render";
import "../style.css";

const stability = new Stability();
let session: AudioSession | undefined;
let timer: number | undefined;
let mode: Mode = "idle";
let tuning: Tuning = "standard";
let failure = "";

function paint() {
  const now = performance.now();
  const { reading, tuned, history } = stability.snapshot(now, tuning);
  let display: Display | undefined;
  if (reading)
    display = tuned
      ? "✓ Afinado"
      : reading.cents < -5 - 1e-9
        ? "Abaixo · suba a afinação"
        : reading.cents > 5 + 1e-9
          ? "Acima · baixe a afinação"
          : "Na faixa · segurando";
  render(mode, tuning, reading, display, failure);
  renderTrend(history, now);
}

function stop() {
  session?.stop();
  session = undefined;
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
  mode = "idle";
  failure = "";
  stability.reset();
  paint();
}
function fail(error: unknown) {
  stop();
  mode = "error";
  failure = microphoneError(error);
  console.warn("Tuner YIN Lab: falha na captura ou no AudioWorklet.", error);
  paint();
}
function toggle() {
  if (session) {
    stop();
    return;
  }
  mode = "requesting";
  failure = "";
  paint();
  try {
    const started = startMicrophone((pitch) => {
      if (session !== started || mode !== "listening") return;
      stability.add(pitch, performance.now());
      paint();
    }, fail);
    session = started;
    void started.ready
      .then(() => {
        if (session !== started) return;
        mode = "listening";
        timer = window.setInterval(paint, 100);
        paint();
      })
      .catch((error: unknown) => {
        if (session === started) fail(error);
      });
  } catch (error) {
    fail(error);
  }
}

controls(toggle, (selection) => {
  tuning = selection;
  paint();
});
window.addEventListener("pagehide", stop);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && session) stop();
});
paint();
