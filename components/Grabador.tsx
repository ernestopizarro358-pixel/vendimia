"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { aWav16k, mensajeErrorMic, mimeSoportado } from "@/lib/audio";
import { fmtCajas, hoyLocal } from "@/lib/formato";
import { TIPO_LABEL } from "@/lib/config";
import type { Bodega, EventoBorrador, Parcela } from "@/lib/types";
import { IconoCheck, IconoMic, IconoStop } from "./Iconos";
import { COLOR_TIPO, TarjetaEvento } from "./TarjetaEvento";
import { useRol } from "./Rol";

type Estado = "listo" | "grabando" | "procesando" | "confirmar" | "guardando" | "guardado";
const MAX_SEG = 90;

const EJEMPLOS = [
  "Hoy cosechamos 120 cajas en la parcela norte",
  "Cayó granizo y se perdió la mitad de la parcela sur",
  "Llevamos 300 cajas a la Bodega El Valle",
];

const nuevoEvento = (): EventoBorrador => ({
  tipo: "cosecha",
  fecha: hoyLocal(),
  parcela_id: null,
  bodega_id: null,
  cajas: null,
  kilos: null,
  causa: null,
  porcentaje_perdida: null,
  resumen: "",
});

export function Grabador() {
  const { rol } = useRol();
  const [estado, setEstado] = useState<Estado>("listo");
  const [error, setError] = useState<string | null>(null);
  const [segundos, setSegundos] = useState(0);
  const [texto, setTexto] = useState("");
  const [transcripcion, setTranscripcion] = useState("");
  const [eventos, setEventos] = useState<EventoBorrador[]>([]);
  const [parcelas, setParcelas] = useState<Parcela[]>([]);
  const [bodegas, setBodegas] = useState<Bodega[]>([]);
  const [guardados, setGuardados] = useState<EventoBorrador[]>([]);

  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => limpiar(), []);

  function limpiar() {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  async function empezar() {
    setError(null);
    if (!window.isSecureContext) {
      setError("El micrófono solo funciona en una conexión segura (HTTPS). Abre la app desde su dirección https:// o escribe lo que pasó abajo.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Este navegador no permite grabar audio. Escribe lo que pasó abajo.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
    } catch (e) {
      setError(mensajeErrorMic(e));
      return;
    }
    streamRef.current = stream;
    const mime = mimeSoportado();
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    } catch {
      rec = new MediaRecorder(stream);
    }
    const trozos: Blob[] = [];
    rec.ondataavailable = (ev) => ev.data.size > 0 && trozos.push(ev.data);
    rec.onstop = () => {
      limpiar();
      const tipo = rec.mimeType || mime || "audio/webm";
      enviarAudio(new Blob(trozos, { type: tipo }));
    };
    rec.start(250);
    recRef.current = rec;
    setSegundos(0);
    setEstado("grabando");
    const inicio = Date.now();
    timerRef.current = setInterval(() => {
      const s = Math.floor((Date.now() - inicio) / 1000);
      setSegundos(s);
      if (s >= MAX_SEG) detener();
    }, 250);
  }

  function detener() {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    const rec = recRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
    recRef.current = null;
  }

  async function enviarAudio(blob: Blob) {
    setEstado("procesando");
    if (blob.size < 2000) {
      setEstado("listo");
      setError("No se grabó nada. Graba unos segundos y habla cerca del teléfono.");
      return;
    }
    const fd = new FormData();
    try {
      const wav = await aWav16k(blob);
      fd.append("audio", wav, "audio.wav");
      fd.append("mimeType", "audio/wav");
    } catch {
      // Si el navegador no puede convertir, se envía el original (webm/mp4).
      fd.append("audio", blob, blob.type.includes("mp4") ? "audio.m4a" : "audio.webm");
      fd.append("mimeType", blob.type);
    }
    await procesar(fd);
  }

  async function enviarTexto() {
    if (!texto.trim()) {
      setError("Escribe qué pasó hoy, por ejemplo: «cosechamos 80 cajas en la parcela este».");
      return;
    }
    setError(null);
    setEstado("procesando");
    const fd = new FormData();
    fd.append("texto", texto.trim());
    await procesar(fd);
  }

  async function procesar(fd: FormData) {
    if (!navigator.onLine) {
      setEstado("listo");
      setError("Sin conexión a internet. Conéctate e inténtalo de nuevo.");
      return;
    }
    try {
      const r = await fetch("/api/procesar", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "La IA no pudo procesar el mensaje.");
      setTranscripcion(j.transcripcion ?? "");
      setEventos(j.eventos ?? []);
      setParcelas(j.parcelas ?? []);
      setBodegas(j.bodegas ?? []);
      setEstado("confirmar");
    } catch (e) {
      setEstado("listo");
      const msg = (e as Error).message;
      setError(msg === "Failed to fetch" ? "No se pudo conectar con el servidor. Revisa tu conexión." : msg);
    }
  }

  async function guardar() {
    const validos = eventos.filter((e) => e.tipo === "nota" || e.cajas != null || e.kilos != null);
    if (validos.length === 0) {
      setError("Falta la cantidad de cajas o kilos. Complétala o descarta el registro.");
      return;
    }
    setError(null);
    setEstado("guardando");
    try {
      const r = await fetch("/api/eventos", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ eventos: validos, transcripcion, registrado_por: rol ?? "Campesino" }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "No se pudo guardar.");
      setGuardados(validos);
      setEstado("guardado");
      setTexto("");
    } catch (e) {
      setEstado("confirmar");
      const msg = (e as Error).message;
      setError(msg === "Failed to fetch" ? "Sin conexión: no se pudo guardar. Inténtalo de nuevo." : msg);
    }
  }

  function reiniciar() {
    setEstado("listo");
    setEventos([]);
    setTranscripcion("");
    setError(null);
  }

  // ---------- Pantalla: guardado ----------
  if (estado === "guardado") {
    return (
      <div className="mx-auto max-w-xl text-center">
        <div className="mx-auto mt-6 flex h-28 w-28 items-center justify-center rounded-full bg-hoja-600 text-white shadow-lg">
          <IconoCheck className="h-16 w-16" />
        </div>
        <h1 className="mt-5 text-3xl font-black text-hoja-800">¡Guardado!</h1>
        <p className="mt-1 text-lg text-stone-700">
          {guardados.length === 1 ? "Se registró 1 evento." : `Se registraron ${guardados.length} eventos.`}
        </p>
        <ul className="mt-5 space-y-2 text-left">
          {guardados.map((e, i) => (
            <li key={i} className="tarjeta flex items-center gap-3 py-3">
              <span className={`rounded-full px-3 py-1 text-sm font-bold ${COLOR_TIPO[e.tipo].chip}`}>{TIPO_LABEL[e.tipo]}</span>
              <span className="font-semibold">{e.resumen || fmtCajas(e.cajas)}</span>
            </li>
          ))}
        </ul>
        <button onClick={reiniciar} className="btn-primario mt-6 w-full py-4 text-lg">
          <IconoMic /> Grabar otro
        </button>
        <Link href="/dashboard" className="btn-borde mt-3 w-full">
          Ver dashboard
        </Link>
      </div>
    );
  }

  // ---------- Pantalla: confirmación ----------
  if (estado === "confirmar" || estado === "guardando") {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-black text-vino-900">Revisa y confirma</h1>
        <p className="text-stone-600">Corrige lo que haga falta antes de guardar.</p>

        <div className="tarjeta mt-4 bg-vino-50">
          <p className="text-xs font-bold uppercase tracking-wide text-vino-700">Lo que entendí</p>
          <p className="mt-1 text-lg italic text-stone-800">“{transcripcion || "(sin transcripción)"}”</p>
        </div>

        {eventos.length === 0 && (
          <div className="tarjeta mt-4 border-amber-400 bg-amber-50 text-amber-900">
            <p className="font-bold">La IA no encontró cosechas, entregas ni pérdidas en el mensaje.</p>
            <p className="text-sm">Vuelve a grabar diciendo cantidad y parcela, o agrega el registro a mano.</p>
          </div>
        )}

        <div className="mt-4 space-y-4">
          {eventos.map((ev, i) => (
            <TarjetaEvento
              key={i}
              evento={ev}
              parcelas={parcelas}
              bodegas={bodegas}
              onChange={(nuevo) => setEventos((l) => l.map((x, j) => (j === i ? nuevo : x)))}
              onQuitar={() => setEventos((l) => l.filter((_, j) => j !== i))}
            />
          ))}
        </div>

        <button onClick={() => setEventos((l) => [...l, nuevoEvento()])} className="btn-borde mt-4 w-full border-dashed">
          + Agregar otro registro
        </button>

        {error && <AvisoError mensaje={error} />}

        <div className="sticky bottom-20 z-10 mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-crema/95 py-2 md:bottom-4">
          <button onClick={reiniciar} className="btn-borde py-4 text-lg" disabled={estado === "guardando"}>
            Descartar
          </button>
          <button onClick={guardar} className="btn-verde py-4 text-lg" disabled={estado === "guardando" || eventos.length === 0}>
            {estado === "guardando" ? "Guardando…" : "Confirmar y guardar"}
          </button>
        </div>
      </div>
    );
  }

  // ---------- Pantalla: grabar ----------
  const grabando = estado === "grabando";
  const procesando = estado === "procesando";
  const mmss = `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center text-center">
      <h1 className="text-2xl font-black text-vino-900 md:text-3xl">¿Qué pasó hoy en la finca?</h1>
      <p className="mt-1 text-stone-600">Toca el botón y cuéntalo con tu voz.</p>

      <button
        onClick={grabando ? detener : empezar}
        disabled={procesando}
        aria-label={grabando ? "Detener grabación" : "Empezar a grabar"}
        className={`mt-8 flex h-56 w-56 flex-col items-center justify-center rounded-full text-white shadow-xl transition active:scale-95 disabled:opacity-80 ${
          grabando ? "grabando bg-red-600" : procesando ? "bg-stone-500" : "bg-vino-700 hover:bg-vino-800"
        }`}
      >
        {procesando ? (
          <span className="h-16 w-16 animate-spin rounded-full border-8 border-white/40 border-t-white" />
        ) : grabando ? (
          <IconoStop className="h-20 w-20" />
        ) : (
          <IconoMic className="h-24 w-24" />
        )}
        <span className="mt-2 text-lg font-bold">
          {procesando ? "Entendiendo…" : grabando ? "Toca para terminar" : "Toca para grabar"}
        </span>
      </button>

      <div className="mt-5 h-14" aria-live="polite">
        {grabando && (
          <p className="text-3xl font-black tabular-nums text-red-700">
            ● {mmss} <span className="text-base font-semibold text-stone-500">/ 1:30</span>
          </p>
        )}
        {procesando && <p className="text-lg font-semibold text-stone-700">Escuchando y anotando los datos…</p>}
      </div>

      {error && <AvisoError mensaje={error} />}

      {!grabando && !procesando && (
        <div className="mt-2 w-full text-left">
          <p className="text-sm font-semibold text-stone-500">Por ejemplo:</p>
          <ul className="mt-1 space-y-1 text-stone-700">
            {EJEMPLOS.map((e) => (
              <li key={e} className="italic">“{e}”</li>
            ))}
          </ul>
        </div>
      )}

      <div className="tarjeta mt-6 w-full text-left">
        <label htmlFor="texto" className="etiqueta">
          o escríbelo aquí
        </label>
        <textarea
          id="texto"
          rows={3}
          className="campo resize-none"
          placeholder="Ej.: hoy cosechamos 120 cajas en la parcela norte"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          disabled={grabando || procesando}
        />
        <button onClick={enviarTexto} disabled={grabando || procesando} className="btn-primario mt-3 w-full">
          Procesar texto
        </button>
      </div>
    </div>
  );
}

export function AvisoError({ mensaje }: { mensaje: string }) {
  return (
    <div role="alert" className="mt-4 w-full rounded-xl border-2 border-red-300 bg-red-50 px-4 py-3 text-left font-semibold text-red-800">
      {mensaje}
    </div>
  );
}
