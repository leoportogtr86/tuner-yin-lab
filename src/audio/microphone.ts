import type { PitchResult } from "../dsp/yin";
import processorUrl from "./worklet-processor.ts?worker&url";

export function microphoneError(error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError")
    return "Microfone não permitido. Libere o microfone nas permissões deste site e tente de novo.";
  if (name === "NotFoundError" || name === "DevicesNotFoundError")
    return "Nenhum microfone foi encontrado. Conecte um microfone e tente de novo.";
  if (name === "NotReadableError" || name === "TrackStartError")
    return "Não consegui abrir o microfone. Feche outros apps que possam estar usando-o e tente de novo.";
  if (name === "TunerUnsupported")
    return error instanceof Error ? error.message : "Navegador sem suporte.";
  return "O áudio parou de funcionar. Tente de novo.";
}

function unsupported(message: string): Error {
  const error = new Error(message);
  error.name = "TunerUnsupported";
  return error;
}

export interface AudioSession {
  readonly ready: Promise<void>;
  stop(): void;
}

export function startMicrophone(
  onPitch: (result: PitchResult | null) => void,
  onFailure: (error: unknown) => void,
): AudioSession {
  if (!window.isSecureContext)
    throw unsupported("Abra por HTTPS (ou localhost) para usar o microfone.");
  if (
    !navigator.mediaDevices?.getUserMedia ||
    typeof AudioContext === "undefined" ||
    typeof AudioWorkletNode === "undefined" ||
    !("audioWorklet" in AudioContext.prototype)
  ) {
    throw unsupported(
      "Este navegador não oferece microfone com AudioWorklet. Abra em um navegador compatível.",
    );
  }

  const context = new AudioContext();
  let stream: MediaStream | undefined,
    source: MediaStreamAudioSourceNode | undefined;
  let detector: AudioWorkletNode | undefined, muted: GainNode | undefined;
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (detector) {
      detector.port.onmessage = null;
      detector.port.close();
      detector.onprocessorerror = null;
      detector.disconnect();
    }
    source?.disconnect();
    muted?.disconnect();
    stream?.getTracks().forEach((track) => track.stop());
    if (context.state !== "closed") void context.close().catch(console.warn);
  };
  const resumed = context.resume();
  // Iniciar o resume e o pedido de permissão ainda no clique, inclusive no Safari.
  const granted = navigator.mediaDevices
    .getUserMedia({
      video: false,
      audio: {
        channelCount: 1,
        autoGainControl: false,
        noiseSuppression: false,
        echoCancellation: false,
      },
    })
    .then((media) => {
      if (stopped) media.getTracks().forEach((track) => track.stop());
      else stream = media;
      return media;
    });
  const ready = Promise.all([granted, resumed])
    .then(async ([media]) => {
      if (stopped) return;
      await context.audioWorklet.addModule(processorUrl);
      if (stopped) return;
      source = context.createMediaStreamSource(media);
      detector = new AudioWorkletNode(context, "yin-pitch", {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [1],
      });
      muted = context.createGain();
      muted.gain.value = 0;
      detector.port.onmessage = (message: MessageEvent<PitchResult | null>) => {
        if (!stopped) onPitch(message.data);
      };
      const reportFailure = (message: string) => {
        if (!stopped) onFailure(new Error(message));
      };
      detector.onprocessorerror = () =>
        reportFailure("Erro no processador de pitch.");
      media
        .getAudioTracks()
        .forEach((track) =>
          track.addEventListener(
            "ended",
            () => reportFailure("Trilha do microfone encerrada."),
            { once: true },
          ),
        );
      source.connect(detector).connect(muted).connect(context.destination);
    })
    .catch((error: unknown) => {
      stop();
      throw error;
    });
  return { ready, stop };
}
