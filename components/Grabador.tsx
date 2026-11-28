"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { aWav16k, mensajeErrorMic, mimeSoportado } from "@/lib/audio";
import { fmtCajas, fmtFecha, hoyLocal } from "@/lib/formato";
import { TIPO_LABEL } from "@/lib/config";
import { api, ErrorApi } from "@/lib/supabaseBrowser";
import { alCambiarCola, encolar, listarPendientes, quitarPendiente, sincronizar, type Pendiente } from "@/lib/cola";
import type { Bodega, Evento, EventoBorrador, Parcela } from "@/lib/types";
import { IconoCheck, IconoMic, IconoStop } from "./Iconos";
import { COLOR_TIPO, TarjetaEvento } from "./TarjetaEvento";
import { useSesion } from "./Sesion";

type Estado = "listo" | "grabando" | "procesando" | "confirmar" | "guardando" | "guardado" | "en_telefono";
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

type Mensaje = { audio?: Blob; mimeType?: string; texto?: string };

export function Grabador() {
  const { esDueno } = useSesion();
  const [estado, setEstado] = useState<Estado>("listo");
  const [error, setError] = useState<string | null>(null);
  const [segundos, setSegundos] = useState(0);
  const [texto, setTexto] = useState("");
  const [transcripcion, setTranscripcion] = useState("");
  const [eventos, setEventos] = useState<EventoBorrador[]>([]);
  const [parcelas, setParcelas] = useState<Parcela[]>([]);
  const [bodegas, setBodegas] = useState<Bodega[]>([]);
  const [guardados, setGuardados] = useState<EventoBorrador[]>([]);
  const [recargaEnvios, setRecargaEnvios] = useState(0);

  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mensajeRef = useRef<Mensaje | null>(null); // el último audio/texto, por si hay que guardarlo sin señal
  const clientIdRef = useRef<string>("");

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
      prepararAudio(new Blob(trozos, { type: tipo }));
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

  async function prepararAudio(blob: Blob) {
    setEstado("procesando");
    if (blob.size < 2000) {
      setEstado("listo");
      setError("No se grabó nada. Graba unos segundos y habla cerca del teléfono.");
      return;
    }
    let msg: Mensaje;
    try {
      msg = { audio: await aWav16k(blob), mimeType: "audio/wav" };
    } catch {
      // Si el navegador no puede convertir, se envía el original (webm/mp4).
      msg = { audio: blob, mimeType: blob.type };
    }
    await procesar(msg);
  }

  async function enviarTexto() {
    if (!texto.trim()) {
      setError("Escribe qué pasó hoy, por ejemplo: «cosechamos 80 cajas en la parcela este».");
      return;
    }
    setError(null);
    setEstado("procesando");
    await procesar({ texto: texto.trim() });
  }

  /** Guarda el mensaje en el teléfono para enviarlo cuando vuelva la señal. */
  async function guardarEnTelefono(msg: Mensaje) {
    try {
      await encolar(msg);
      setEstado("en_telefono");
      setTexto("");
    } catch {
      setEstado("listo");
      setError("No hay señal y no se pudo guardar en el teléfono. Inténtalo de nuevo.");
    }
  }

  async function procesar(msg: Mensaje) {
    mensajeRef.current = msg;
    clientIdRef.current = crypto.randomUUID();
    if (!navigator.onLine) return guardarEnTelefono(msg);
    const fd = new FormData();
    if (msg.audio) {
      fd.append("audio", msg.audio, msg.mimeType?.includes("wav") ? "audio.wav" : "audio.webm");
      fd.append("mimeType", msg.mimeType ?? msg.audio.type);
    } else fd.append("texto", msg.texto ?? "");
    fd.append("hoy", hoyLocal());
    try {
      const j = await api<{ transcripcion: string; eventos: EventoBorrador[]; parcelas: Parcela[]; bodegas: Bodega[] }>("/api/procesar", {
        method: "POST",
        body: fd,
      });
      setTranscripcion(j.transcripcion ?? "");
      setEventos(j.eventos ?? []);
      setParcelas(j.parcelas ?? []);
      setBodegas(j.bodegas ?? []);
      setEstado("confirmar");
    } catch (e) {
      if ((e as ErrorApi).sinConexion) return guardarEnTelefono(msg);
      setEstado("listo");
      setError((e as Error).message);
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
      await api("/api/eventos", {
        method: "POST",
        body: JSON.stringify({
          eventos: validos,
          transcripcion,
          client_id: clientIdRef.current,
          origen: mensajeRef.current?.audio ? "audio" : "texto",
        }),
      });
      setGuardados(validos);
      setEstado("guardado");
      setTexto("");
      setRecargaEnvios((n) => n + 1);
    } catch (e) {
      // Se cortó la señal justo al guardar: el mensaje original se guarda en el teléfono.
      if ((e as ErrorApi).sinConexion && mensajeRef.current) return guardarEnTelefono(mensajeRef.current);
      setEstado("confirmar");
      setError((e as Error).message);
    }
  }

  function reiniciar() {
    setEstado("listo");
    setEventos([]);
    setTranscripcion("");
    setError(null);
  }

  // ---------- Pantalla: guardado en el teléfono (sin señal) ----------
  if (estado === "en_telefono") {
    return (
      <div className="text-center">
        <div className="mx-auto mt-6 flex h-28 w-28 items-center justify-center rounded-full bg-amber-500 text-white shadow-lg">
          <IconoCheck className="h-16 w-16" />
        </div>
        <h1 className="mt-5 text-3xl font-black text-amber-800">Guardado en el teléfono</h1>
        <p className="mt-2 text-lg text-stone-700">
          No hay señal ahora. Tu mensaje está a salvo y <b>se enviará solo</b> cuando vuelva la señal. No hace falta hacer nada más.
        </p>
        <button onClick={reiniciar} className="btn-primario mt-6 w-full py-4 text-lg">
          <IconoMic /> Grabar otro
        </button>
        <MisEnvios recarga={recargaEnvios} />
      </div>
    );
  }

  // ---------- Pantalla: guardado ----------
  if (estado === "guardado") {
    return (
      <div className="text-center">
        <div className="mx-auto mt-6 flex h-28 w-28 items-center justify-center rounded-full bg-hoja-600 text-white shadow-lg">
          <IconoCheck className="h-16 w-16" />
        </div>
        <h1 className="mt-5 text-3xl font-black text-hoja-800">¡Guardado!</h1>
        <p className="mt-1 text-lg text-stone-700">
          {guardados.length === 1 ? "Se registró 1 evento." : `Se registraron ${guardados.length} eventos.`}
          {!esDueno && " El dueño ya lo puede ver."}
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
      <p className="mt-1 text-stone-600">Toca el botón y cuéntalo con tu voz. Funciona aunque no haya señal.</p>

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
        <span className="mt-2 text-lg font-bold">{procesando ? "Entendiendo…" : grabando ? "Toca para terminar" : "Toca para grabar"}</span>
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
          Enviar texto
        </button>
      </div>

      <MisEnvios recarga={recargaEnvios} />
    </div>
  );
}

/** Lo que el usuario mandó: pendientes en el teléfono + últimos registros guardados. */
function MisEnvios({ recarga }: { recarga: number }) {
  const [pendientes, setPendientes] = useState<Pendiente[]>([]);
  const [recientes, setRecientes] = useState<Evento[] | null>(null);
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(async () => {
    setPendientes(await listarPendientes());
    try {
      const j = await api<{ eventos: Evento[] }>("/api/eventos");
      setRecientes(j.eventos.slice(0, 8));
    } catch {}
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargar();
    return alCambiarCola(cargar);
  }, [cargar, recarga]);

  async function enviarAhora() {
    setEnviando(true);
    await sincronizar().catch(() => {});
    await cargar();
    setEnviando(false);
  }

  if (pendientes.length === 0 && !recientes?.length) return null;
  return (
    <section className="mt-8 w-full text-left">
      <h2 className="text-lg font-black text-vino-900">Mis envíos</h2>
      {pendientes.length > 0 && (
        <div className="tarjeta mt-2 border-amber-300 bg-amber-50">
          <p className="font-bold text-amber-900">
            {pendientes.length} {pendientes.length === 1 ? "mensaje guardado" : "mensajes guardados"} en el teléfono
          </p>
          <ul className="mt-2 space-y-1 text-sm text-amber-900">
            {pendientes.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2">
                <span>
                  {p.audio ? "🎤 Audio" : `✍️ “${(p.texto ?? "").slice(0, 40)}”`} · {fmtFecha(p.fecha)}
                  {p.ultimoError && <span className="block text-xs text-red-700">{p.ultimoError}</span>}
                </span>
                {p.intentos > 2 && (
                  <button
                    className="text-xs font-bold text-red-700 underline"
                    onClick={() => confirm("¿Borrar este mensaje sin enviarlo?") && quitarPendiente(p.id)}
                  >
                    Borrar
                  </button>
                )}
              </li>
            ))}
          </ul>
          <button onClick={enviarAhora} disabled={enviando} className="btn-borde mt-3 w-full py-2 text-sm">
            {enviando ? "Enviando…" : "Enviar ahora"}
          </button>
        </div>
      )}
      {recientes && recientes.length > 0 && (
        <ul className="mt-2 space-y-2">
          {recientes.map((e) => (
            <li key={e.id} className={`tarjeta border-l-8 py-3 ${COLOR_TIPO[e.tipo].borde}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{e.resumen || TIPO_LABEL[e.tipo]}</span>
                <span className="shrink-0 text-sm text-stone-500">{fmtFecha(e.fecha)}</span>
              </div>
              {e.estado === "por_revisar" && <span className="text-xs font-bold text-amber-700">Enviado sin señal · el dueño lo revisará</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AvisoError({ mensaje }: { mensaje: string }) {
  return (
    <div role="alert" className="mt-4 w-full rounded-xl border-2 border-red-300 bg-red-50 px-4 py-3 text-left font-semibold text-red-800">
      {mensaje}
    </div>
  );
}
