import {
  microphoneError,
  startMicrophone,
  type AudioSession,
} from "../audio/microphone";
import { readNote, type NoteReading } from "../dsp/note";
import type { Tuning } from "../dsp/tunings";
import { controls, render, type Display, type Mode } from "./render";
import "../style.css";

let session: AudioSession | undefined;
let mode: Mode = "idle";
let tuning: Tuning = "standard";
let last: NoteReading | null = null;

function stop() {
  session?.stop();
  session = undefined;
  mode = "idle";
  last = null;
  render(mode, tuning, last);
}
function fail(error: unknown) {
  stop();
  mode = "error";
  console.warn("Tuner YIN Lab: falha na captura ou no AudioWorklet.", error);
  render(mode, tuning, null, undefined, microphoneError(error));
}
function toggle() {
  if (session) {
    stop();
    return;
  }
  mode = "requesting";
  render(mode, tuning, null);
  try {
    const started = startMicrophone((pitch) => {
      last =
        pitch && pitch.confidence >= 0.9
          ? readNote(pitch.frequencyHz, tuning)
          : null;
      const display: Display | undefined = last
        ? last.cents < -5
          ? "Afine para cima"
          : last.cents > 5
            ? "Afine para baixo"
            : "✓ Afinado"
        : undefined;
      render(mode, tuning, last, display);
    }, fail);
    session = started;
    void started.ready
      .then(() => {
        if (session !== started) return;
        mode = "listening";
        render(mode, tuning, null);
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
  last = null;
  render(mode, tuning, null);
});
window.addEventListener("pagehide", stop);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && session) stop();
});
render(mode, tuning, null);
