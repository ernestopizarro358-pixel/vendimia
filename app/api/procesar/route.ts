import { cargarCatalogos } from "@/lib/supabase";
import { extraerConGemini } from "@/lib/gemini";
import { hoyLaPaz, normalizarEventos } from "@/lib/cantidades";
import { errorJson, mensajeDb } from "@/lib/api";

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

export async function POST(req: Request) {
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

  let catalogos;
  try {
    catalogos = await cargarCatalogos();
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

  const hoy = hoyLaPaz();
  try {
    const r = await extraerConGemini({
      audio: audioPayload,
      texto: audioPayload ? undefined : texto,
      parcelas: catalogos.parcelas,
      bodegas: catalogos.bodegas,
      hoy,
    });
    const eventos = normalizarEventos(r.eventos, catalogos.parcelas, catalogos.bodegas, hoy);
    return Response.json({
      transcripcion: r.transcripcion || texto,
      eventos,
      modelo: r.modelo,
      hoy,
      parcelas: catalogos.parcelas,
      bodegas: catalogos.bodegas,
    });
  } catch (e) {
    const status = (e as { status?: number })?.status;
    if (status === 429) return errorJson("La IA está saturada en este momento. Espera unos segundos e inténtalo de nuevo.", 503, e);
    return errorJson("La IA no pudo procesar el mensaje. Inténtalo de nuevo o escríbelo en el campo de texto.", 502, e);
  }
}
