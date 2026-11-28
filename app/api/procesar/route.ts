import { db, cargarCatalogos } from "@/lib/supabase";
import { extraerConGemini } from "@/lib/gemini";
import { hoyLaPaz, normalizarEventos } from "@/lib/cantidades";
import { errorJson, mensajeDb } from "@/lib/api";
import { requerir } from "@/lib/auth";
import { esFecha, limpiarEvento } from "@/lib/validar";

const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // límite de cuerpo en Vercel ≈ 4,5 MB

// Formatos que acepta Gemini: wav, mp3, aiff, aac, ogg, flac, mpeg, m4a, opus, webm...
function normalizarMime(tipo: string): string {
  const base = (tipo || "").split(";")[0].trim().toLowerCase();
  const mapa: Record<string, string> = {
    "audio/x-wav": "audio/wav",
    "audio/wave": "audio/wav",
    "audio/mp4": "audio/m4a",
    "audio/x-m4a": "audio/m4a",
    "video/webm": "audio/webm",
    "video/mp4": "audio/m4a",
  };
  return mapa[base] ?? (base || "audio/wav");
}

/** Fecha de referencia: la del día en que se grabó (audios guardados sin señal), con límites razonables. */
function fechaReferencia(x: unknown): string {
  const hoy = hoyLaPaz();
  if (!esFecha(x)) return hoy;
  const dias = (Date.parse(hoy) - Date.parse(x)) / 86400000;
  return dias >= 0 && dias <= 60 ? x : hoy;
}

/**
 * POST /api/procesar (FormData: audio | texto, opcional: hoy, guardar=1, client_id)
 * - Normal: devuelve los eventos para que el usuario los confirme.
 * - guardar=1 (audios grabados sin señal): los guarda directamente como "por revisar".
 */
export async function POST(req: Request) {
  const c = await requerir(req);
  if (c instanceof Response) return c;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return errorJson("No se pudo leer el mensaje enviado. Si el audio es muy largo, graba uno más corto.", 400);
  }

  const texto = String(form.get("texto") ?? "").trim();
  const audio = form.get("audio");
  const hayAudio = audio instanceof Blob && audio.size > 0;
  if (!texto && !hayAudio) return errorJson("Envía un audio o escribe lo que pasó.", 400);
  const guardar = form.get("guardar") === "1";
  const clientId = String(form.get("client_id") ?? "").slice(0, 80) || null;

  let catalogos;
  try {
    catalogos = await cargarCatalogos(c.finca.id);
  } catch (e) {
    return errorJson(mensajeDb(e), 500, e);
  }

  let audioPayload: { base64: string; mimeType: string } | undefined;
  if (hayAudio) {
    const blob = audio as Blob;
    if (blob.size < 2000) return errorJson("El audio está vacío o es demasiado corto. Mantén la grabación unos segundos.", 400);
    if (blob.size > MAX_AUDIO_BYTES) return errorJson("El audio es demasiado largo. Graba mensajes de menos de 1 minuto.", 413);
    const mimeType = normalizarMime(String(form.get("mimeType") ?? "") || blob.type);
    audioPayload = { base64: Buffer.from(await blob.arrayBuffer()).toString("base64"), mimeType };
  }

  const hoy = fechaReferencia(form.get("hoy"));
  let r;
  try {
    r = await extraerConGemini({
      audio: audioPayload,
      texto: audioPayload ? undefined : texto,
      parcelas: catalogos.parcelas,
      bodegas: catalogos.bodegas,
      hoy,
    });
  } catch (e) {
    const status = (e as { status?: number })?.status;
    if (status === 429) return errorJson("La IA está saturada en este momento. Espera unos segundos e inténtalo de nuevo.", 503, e);
    return errorJson("La IA no pudo procesar el mensaje. Inténtalo de nuevo o escríbelo en el campo de texto.", 502, e);
  }
  const eventos = normalizarEventos(r.eventos, catalogos.parcelas, catalogos.bodegas, hoy);
  const transcripcion = r.transcripcion || texto;

  if (!guardar) {
    return Response.json({ transcripcion, eventos, modelo: r.modelo, hoy, parcelas: catalogos.parcelas, bodegas: catalogos.bodegas });
  }

  // Guardado directo (sincronización sin conexión): nunca se pierde el mensaje.
  const lista = eventos.length > 0 ? eventos : [{ ...limpiarEvento({ tipo: "nota", fecha: hoy }), resumen: "Mensaje de campo (revisar)" }];
  const filas = lista.map((e, i) => ({
    ...limpiarEvento(e as unknown as Record<string, unknown>),
    finca_id: c.finca.id,
    user_id: c.userId,
    registrado_por: c.miembro.nombre ?? c.nombre,
    transcripcion,
    estado: "por_revisar",
    origen: hayAudio ? "audio-sin-señal" : "texto-sin-señal",
    client_id: clientId ? `${clientId}:${i}` : null,
  }));
  const { data, error } = clientId
    ? await db().from("eventos").upsert(filas, { onConflict: "client_id", ignoreDuplicates: true }).select("*")
    : await db().from("eventos").insert(filas).select("*");
  if (error) return errorJson(mensajeDb(error), 500, error);
  return Response.json({ transcripcion, eventos: data, guardado: true }, { status: 201 });
}
