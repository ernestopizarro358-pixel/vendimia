import { GoogleGenAI, ThinkingLevel, Type, type Schema } from "@google/genai";
import { KG_POR_CAJA } from "./config";
import { env } from "./env";
import type { Bodega, Parcela } from "./types";

const SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    transcripcion: { type: Type.STRING, description: "Transcripción fiel en español de lo que dijo/escribió el productor." },
    eventos: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          tipo: { type: Type.STRING, enum: ["cosecha", "entrega", "perdida", "nota"] },
          fecha: { type: Type.STRING, nullable: true, description: "YYYY-MM-DD" },
          parcela: { type: Type.STRING, nullable: true, description: "Nombre exacto de una parcela existente o null" },
          bodega: { type: Type.STRING, nullable: true, description: "Nombre exacto de una bodega existente o null" },
          cajas: { type: Type.NUMBER, nullable: true },
          kilos: { type: Type.NUMBER, nullable: true },
          causa: { type: Type.STRING, nullable: true, enum: ["granizo", "helada", "lluvia", "plaga", "otro"] },
          porcentaje_perdida: { type: Type.NUMBER, nullable: true },
          resumen: { type: Type.STRING, description: "Frase corta en español que describe el evento" },
        },
        required: ["tipo", "fecha", "parcela", "bodega", "cajas", "kilos", "causa", "porcentaje_perdida", "resumen"],
        propertyOrdering: ["tipo", "fecha", "parcela", "bodega", "cajas", "kilos", "causa", "porcentaje_perdida", "resumen"],
      },
    },
  },
  required: ["transcripcion", "eventos"],
  propertyOrdering: ["transcripcion", "eventos"],
};

function construirPrompt(opts: { esAudio: boolean; parcelas: Parcela[]; bodegas: Bodega[]; hoy: string; texto?: string }) {
  const dia = new Intl.DateTimeFormat("es-BO", { weekday: "long", timeZone: "UTC" }).format(new Date(opts.hoy + "T12:00:00Z"));
  const parcelas = opts.parcelas.map((p) => `"${p.nombre}" (estimado ${p.cajas_estimadas} cajas)`).join(", ") || "(ninguna)";
  const bodegas = opts.bodegas.map((b) => `"${b.nombre}"`).join(", ") || "(ninguna)";
  return `Eres el asistente de registro de una finca de uva en Tarija, Bolivia. El productor cuenta lo que pasó hoy en el campo.
${opts.esAudio ? "Recibes un AUDIO en español. Transcríbelo fielmente en \"transcripcion\"." : "Recibes un TEXTO escrito. Cópialo tal cual en \"transcripcion\"."}
Luego extrae TODOS los eventos mencionados en una lista (un mismo mensaje puede traer varios, por ejemplo una cosecha y una pérdida).

Fecha de hoy: ${opts.hoy} (${dia}). Si dicen "ayer", "anteayer" o un día de la semana, calcula la fecha YYYY-MM-DD. Si no mencionan fecha, usa hoy.

Parcelas existentes (en "parcela" usa EXACTAMENTE uno de estos nombres, o null): ${parcelas}
Bodegas existentes (en "bodega" usa EXACTAMENTE uno de estos nombres, o null): ${bodegas}
Ejemplo: "la norte" o "parcela de arriba al norte" → "Norte"; "El Valle" → "Bodega El Valle".

Tipos:
- "cosecha": uva cosechada, sacada o recogida en una parcela.
- "entrega": cajas llevadas, entregadas o vendidas a una bodega.
- "perdida": uva perdida o dañada por granizo, helada, lluvia, plaga u otra causa.
- "nota": otra observación sin cantidades (riego, fumigación, visita, etc.).

Reglas de cantidades:
- 1 caja = ${KG_POR_CAJA} kg; 1 tonelada = 1000 kg.
- Si dicen cajas, pon "cajas" y deja "kilos" en null. Si dicen kilos o toneladas, pon "kilos" (toneladas × 1000) y deja "cajas" en null.
- Si dicen un porcentaje o fracción de pérdida de una parcela ("la mitad" = 50, "un cuarto" = 25), pon "porcentaje_perdida" y deja cajas y kilos en null, salvo que también digan la cantidad exacta.
- Convierte números dichos en palabras a dígitos ("ciento veinte" → 120).
- "causa" solo en pérdidas: granizo, helada, lluvia, plaga u otro.
- NUNCA inventes números ni nombres. Si una cantidad, parcela, bodega o causa no está clara, usa null.
- "resumen": frase corta en español, ej. "Cosecha de 120 cajas en parcela Norte".
Si no hay ningún evento útil (o el audio no se entiende), devuelve "eventos": [].${opts.texto ? `\n\nTEXTO DEL PRODUCTOR:\n"""${opts.texto}"""` : ""}`;
}

export interface ResultadoIA {
  transcripcion: string;
  eventos: unknown[];
  modelo: string;
}

// Modelos que fallaron o fueron lentos hace poco: se prueban al final durante un rato.
const enfriamiento = new Map<string, number>();
const ENFRIAMIENTO_MS = 120_000;

function modelos(): string[] {
  const principal = env("GEMINI_MODEL") || "gemini-3.8-flash";
  const respaldo = (env("GEMINI_FALLBACK_MODELS") || "gemini-3.6-flash,gemini-3.5-flash-lite")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const todos = [...new Set([principal, ...respaldo])];
  const ahora = Date.now();
  const frio = (m: string) => (enfriamiento.get(m) ?? 0) > ahora;
  return [...todos.filter((m) => !frio(m)), ...todos.filter(frio)];
}

export async function extraerConGemini(opts: {
  audio?: { base64: string; mimeType: string };
  texto?: string;
  parcelas: Parcela[];
  bodegas: Bodega[];
  hoy: string;
}): Promise<ResultadoIA> {
  const apiKey = env("GEMINI_API_KEY");
  if (!apiKey) throw new Error("Falta GEMINI_API_KEY en el servidor.");
  const ai = new GoogleGenAI({ apiKey });
  const prompt = construirPrompt({ esAudio: !!opts.audio, parcelas: opts.parcelas, bodegas: opts.bodegas, hoy: opts.hoy, texto: opts.texto });
  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  if (opts.audio) parts.push({ inlineData: { mimeType: opts.audio.mimeType, data: opts.audio.base64 } });

  const llamar = async (model: string, signal: AbortSignal): Promise<ResultadoIA> => {
    for (const conThinking of [true, false]) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents: [{ role: "user", parts }],
          config: {
            responseMimeType: "application/json",
            responseSchema: SCHEMA,
            temperature: 0.1,
            ...(conThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
            abortSignal: signal,
          },
        });
        const json = JSON.parse(res.text ?? "");
        return {
          transcripcion: typeof json.transcripcion === "string" ? json.transcripcion : (opts.texto ?? ""),
          eventos: Array.isArray(json.eventos) ? json.eventos : [],
          modelo: model,
        };
      } catch (err) {
        const status = (err as { status?: number })?.status;
        // Un 400 puede ser porque el modelo no acepta thinkingLevel: reintenta sin él.
        if (status === 400 && conThinking && !signal.aborted) continue;
        throw err;
      }
    }
    throw new Error("sin respuesta");
  };

  // Peticiones escalonadas: si el modelo principal no responde en HEDGE_MS (o falla),
  // se lanza el siguiente en paralelo. Gana la primera respuesta válida.
  const lista = modelos();
  const HEDGE_MS = 7000;
  const TOTAL_MS = 45000;
  return new Promise<ResultadoIA>((resolve, reject) => {
    const controles: AbortController[] = [];
    const timers: ReturnType<typeof setTimeout>[] = [];
    let terminado = false;
    let siguiente = 0;
    let pendientes = 0;
    let ultimoError: unknown = new Error("La IA no respondió.");

    const fin = (accion: () => void) => {
      if (terminado) return;
      terminado = true;
      timers.forEach(clearTimeout);
      controles.forEach((c) => c.abort());
      accion();
    };

    const lanzar = () => {
      if (terminado || siguiente >= lista.length) return;
      const model = lista[siguiente++];
      const ctrl = new AbortController();
      controles.push(ctrl);
      pendientes++;
      const t0 = Date.now();
      llamar(model, ctrl.signal).then(
        (r) => {
          console.log(`[gemini] ${model} respondió en ${Date.now() - t0} ms`);
          // Los modelos lanzados antes que este fueron más lentos: enfriarlos.
          if (!terminado) lista.slice(0, lista.indexOf(model)).forEach((m) => enfriamiento.set(m, Date.now() + ENFRIAMIENTO_MS));
          enfriamiento.delete(model);
          fin(() => resolve(r));
        },
        (err) => {
          pendientes--;
          if (terminado) return;
          ultimoError = err;
          enfriamiento.set(model, Date.now() + ENFRIAMIENTO_MS);
          console.error(`[gemini] ${model} falló:`, (err as { status?: number })?.status, (err as Error)?.message?.slice(0, 200));
          if (siguiente < lista.length) lanzar();
          else if (pendientes === 0) fin(() => reject(ultimoError));
        }
      );
      timers.push(setTimeout(lanzar, HEDGE_MS));
    };

    lanzar();
    timers.push(setTimeout(() => fin(() => reject(Object.assign(new Error("La IA tardó demasiado."), { status: 504 }))), TOTAL_MS));
  });
}
