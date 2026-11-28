import { KG_POR_CAJA, CAUSAS, TIPOS } from "./config";
import type { Bodega, Causa, EventoBorrador, Parcela, TipoEvento } from "./types";

export const redondear1 = (n: number) => Math.round(n * 10) / 10;

export function aNumero(x: unknown): number | null {
  if (x === null || x === undefined || x === "") return null;
  const n = typeof x === "number" ? x : Number(String(x).replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export const cajasAKilos = (cajas: number) => Math.round(cajas * KG_POR_CAJA);
export const kilosACajas = (kilos: number) => redondear1(kilos / KG_POR_CAJA);
export const cajasAToneladas = (cajas: number) => redondear1((cajas * KG_POR_CAJA) / 1000);

/** Cajas de un evento: usa cajas, o las calcula desde kilos. */
export function cajasDe(e: { cajas: number | null; kilos: number | null }): number {
  if (e.cajas != null) return Number(e.cajas);
  if (e.kilos != null) return Number(e.kilos) / KG_POR_CAJA;
  return 0;
}

function normalizar(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\b(parcela|bodega|la|el|los|las|vitivinicola|de)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buscarPorNombre<T extends { id: string; nombre: string }>(lista: T[], nombre: unknown): T | null {
  if (typeof nombre !== "string" || !nombre.trim()) return null;
  const n = normalizar(nombre);
  if (!n) return null;
  return (
    lista.find((x) => normalizar(x.nombre) === n) ??
    lista.find((x) => normalizar(x.nombre).includes(n) || n.includes(normalizar(x.nombre))) ??
    null
  );
}

export function hoyLaPaz(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/La_Paz" }).format(new Date());
}

/**
 * Limpia lo que devuelve la IA: valida tipos, hace match de parcela/bodega por nombre,
 * completa cajas <-> kilos y calcula pérdidas por porcentaje. Nunca inventa números.
 */
export function normalizarEventos(
  raw: unknown,
  parcelas: Parcela[],
  bodegas: Bodega[],
  hoy: string
): EventoBorrador[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((r: Record<string, unknown>) => {
    const tipo = (TIPOS as readonly string[]).includes(String(r.tipo)) ? (r.tipo as TipoEvento) : "nota";
    const parcela = buscarPorNombre(parcelas, r.parcela);
    const bodega = buscarPorNombre(bodegas, r.bodega);
    let cajas = aNumero(r.cajas);
    let kilos = aNumero(r.kilos);
    const pct = aNumero(r.porcentaje_perdida);
    const causaRaw = typeof r.causa === "string" ? r.causa.toLowerCase() : null;
    const causa = tipo === "perdida" && causaRaw && (CAUSAS as readonly string[]).includes(causaRaw) ? (causaRaw as Causa) : null;

    if (tipo === "perdida" && cajas == null && kilos == null && pct != null && parcela) {
      cajas = Math.round((Number(parcela.cajas_estimadas) * pct) / 100);
    }
    if (cajas != null && kilos == null) kilos = cajasAKilos(cajas);
    if (kilos != null && cajas == null) cajas = kilosACajas(kilos);

    const fecha = typeof r.fecha === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.fecha) ? r.fecha : hoy;
    const resumen = typeof r.resumen === "string" && r.resumen.trim() ? r.resumen.trim() : null;

    return {
      tipo,
      fecha,
      parcela_id: parcela?.id ?? null,
      bodega_id: bodega?.id ?? null,
      cajas,
      kilos,
      causa,
      porcentaje_perdida: tipo === "perdida" ? pct : null,
      resumen,
    };
  });
}
