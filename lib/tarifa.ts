import { KG_POR_CAJA } from "./config";
import type { Evento } from "./types";

/** Modelo de negocio: la bodega paga 15 Bs por tonelada de uva recibida (0,015 Bs/kg). */
export const TARIFA_BS_POR_TONELADA = 15;

export const kilosDe = (e: Pick<Evento, "kilos" | "cajas">) =>
  e.kilos != null ? Number(e.kilos) : e.cajas != null ? Number(e.cajas) * KG_POR_CAJA : 0;

export const costoBs = (kilos: number) => (kilos / 1000) * TARIFA_BS_POR_TONELADA;

export const fmtBs = (n: number) =>
  new Intl.NumberFormat("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) + " Bs";

const NOMBRE_MES = new Intl.DateTimeFormat("es-BO", { month: "long", year: "numeric", timeZone: "UTC" });
export const nombreMes = (ym: string) => NOMBRE_MES.format(new Date(ym + "-15T12:00:00Z"));

/** Agrupa entregas por mes (YYYY-MM): kilos y monto a facturar. Más reciente primero. */
export function facturacionPorMes(entregas: Evento[]) {
  const m = new Map<string, { kilos: number; entregas: number }>();
  for (const e of entregas) {
    const k = e.fecha.slice(0, 7);
    const a = m.get(k) ?? { kilos: 0, entregas: 0 };
    a.kilos += kilosDe(e);
    a.entregas++;
    m.set(k, a);
  }
  return [...m.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([mes, v]) => ({ mes, ...v, bs: costoBs(v.kilos) }));
}
