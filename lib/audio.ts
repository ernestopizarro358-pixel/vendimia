"use client";

/** Primer mimeType que soporta el MediaRecorder de este navegador (webm en Chrome/Android, mp4 en Safari/iOS). */
export function mimeSoportado(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidatos = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/aac", "audio/ogg;codecs=opus"];
  return candidatos.find((m) => MediaRecorder.isTypeSupported?.(m)) ?? "";
}

/** Convierte cualquier audio grabado a WAV mono 16 kHz (formato que Gemini acepta siempre). */
export async function aWav16k(blob: Blob): Promise<Blob> {
  const AC: typeof AudioContext =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  try {
    const buf = await blob.arrayBuffer();
    const audio: AudioBuffer = await new Promise((res, rej) => {
      const p = ctx.decodeAudioData(buf, res, rej);
      if (p && typeof p.then === "function") p.then(res, rej);
    });
    const rate = 16000;
    const largo = Math.max(1, Math.ceil(audio.duration * rate));
    const off = new OfflineAudioContext(1, largo, rate);
    const src = off.createBufferSource();
    src.buffer = audio;
    src.connect(off.destination);
    src.start();
    const render = await off.startRendering();
    return codificarWav(render.getChannelData(0), rate);
  } finally {
    ctx.close().catch(() => {});
  }
}

function codificarWav(muestras: Float32Array, rate: number): Blob {
  const buffer = new ArrayBuffer(44 + muestras.length * 2);
  const v = new DataView(buffer);
  const txt = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  txt(0, "RIFF");
  v.setUint32(4, 36 + muestras.length * 2, true);
  txt(8, "WAVE");
  txt(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  txt(36, "data");
  v.setUint32(40, muestras.length * 2, true);
  let o = 44;
  for (let i = 0; i < muestras.length; i++, o += 2) {
    const s = Math.max(-1, Math.min(1, muestras[i]));
    v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

/** Mensaje claro en español para errores del micrófono. */
export function mensajeErrorMic(e: unknown): string {
  const n = (e as { name?: string })?.name ?? "";
  if (n === "NotAllowedError" || n === "SecurityError" || n === "PermissionDeniedError")
    return "Permiso de micrófono denegado. Toca el candado junto a la dirección web y permite el micrófono, o escribe lo que pasó abajo.";
  if (n === "NotFoundError" || n === "DevicesNotFoundError") return "No se encontró ningún micrófono en este equipo. Escribe lo que pasó abajo.";
  if (n === "NotReadableError" || n === "TrackStartError") return "El micrófono está ocupado por otra aplicación. Ciérrala e inténtalo otra vez.";
  return "No se pudo usar el micrófono. Puedes escribir lo que pasó abajo.";
}
