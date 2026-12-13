import type { NoteReading } from "../dsp/note";
import { tunings, type Tuning } from "../dsp/tunings";

export type Mode = "idle" | "requesting" | "listening" | "error";
export type Display =
  "Afine para cima" | "Afine para baixo" | "Na faixa · segurando" | "✓ Afinado";
export interface TrendPoint {
  at: number;
  cents: number;
  midi: number;
}

function element<E extends Element>(selector: string): E {
  const found = document.querySelector<E>(selector);
  if (!found) throw new Error("Elemento ausente: " + selector);
  return found;
}

const select = element<HTMLSelectElement>("#tuning");
const button = element<HTMLButtonElement>("#microphone");
const readingPanel = element(".reading");
const note = element("#note"),
  octave = element("#octave");
const cents = element("#cents"),
  status = element("#status"),
  string = element("#string");
const needle = element<HTMLElement>("#needle"),
  error = element<HTMLElement>("#error");
const line = element<SVGPathElement>("#trend");
const formatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});
const text = (target: Element, value: string) => {
  if (target.textContent !== value) target.textContent = value;
};

export function controls(
  onToggle: () => void,
  onTuning: (tuning: Tuning) => void,
) {
  for (const [id, tuning] of Object.entries(tunings)) {
    const option = new Option(tuning.name + " · " + tuning.shorthand, id);
    select.add(option);
  }
  select.addEventListener("change", () => {
    if (Object.hasOwn(tunings, select.value)) onTuning(select.value as Tuning);
  });
  button.addEventListener("click", onToggle);
}

export function render(
  mode: Mode,
  tuning: Tuning,
  value: NoteReading | null,
  display?: Display,
  message = "",
) {
  text(
    button,
    mode === "listening"
      ? "Desativar microfone"
      : mode === "requesting"
        ? "Cancelar ativação"
        : mode === "error"
          ? "Tentar de novo"
          : "Ativar microfone",
  );
  error.hidden = !message;
  text(error, message);
  text(note, value?.noteName ?? "—");
  text(octave, value ? String(value.octave) : "");
  text(cents, value ? formatter.format(value.cents) + " cents · " : "");
  const placeholder = {
    idle: "Microfone desativado",
    requesting: "Aguardando microfone…",
    listening: "Ouvindo…",
    error: "Microfone indisponível",
  };
  text(status, value && display ? display : placeholder[mode]);
  const target = tunings[tuning].strings[0]!;
  text(string, value?.nearestString ?? "6ª corda alvo · " + target.label);
  readingPanel.setAttribute(
    "data-state",
    display === "✓ Afinado" ? "tuned" : value ? "pitch" : mode,
  );
  needle.hidden = !value;
  if (value)
    needle.style.left = 50 + Math.max(-50, Math.min(50, value.cents)) + "%";
}

export function renderTrend(points: readonly TrendPoint[], now: number) {
  let previous: TrendPoint | undefined;
  const d: string[] = [];
  for (const point of points) {
    if (point.at < now - 5000) continue;
    const join =
      previous && point.at - previous.at <= 180 && point.midi === previous.midi;
    const x = Math.min(1000, Math.max(0, (point.at - now + 5000) / 5));
    const y = Math.max(1, Math.min(99, 50 - point.cents));
    d.push((join ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1));
    previous = point;
  }
  line.setAttribute("d", d.join(" "));
}
