import { CAUSAS, TIPOS } from "./config";
import { aNumero, hoyLaPaz } from "./cantidades";

const esUuid = (x: unknown) => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x);

/** Deja solo campos válidos de un evento enviado por el cliente. */
export function limpiarEvento(e: Record<string, unknown>) {
  const tipo = (TIPOS as readonly string[]).includes(String(e.tipo)) ? String(e.tipo) : "nota";
  const causa = typeof e.causa === "string" && (CAUSAS as readonly string[]).includes(e.causa) ? e.causa : null;
  return {
    tipo,
    fecha: typeof e.fecha === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.fecha) ? e.fecha : hoyLaPaz(),
    parcela_id: esUuid(e.parcela_id) ? (e.parcela_id as string) : null,
    bodega_id: esUuid(e.bodega_id) ? (e.bodega_id as string) : null,
    cajas: aNumero(e.cajas),
    kilos: aNumero(e.kilos),
    causa: tipo === "perdida" ? causa : null,
    porcentaje_perdida: tipo === "perdida" ? aNumero(e.porcentaje_perdida) : null,
    resumen: typeof e.resumen === "string" ? e.resumen.slice(0, 500) : null,
  };
}
