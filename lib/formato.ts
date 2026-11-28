import { KG_POR_CAJA } from "./config";

const nf0 = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 1 });

export const fmtNum = (n: number | null | undefined) => (n == null ? "—" : Number.isInteger(n) ? nf0.format(n) : nf1.format(n));
export const fmtCajas = (n: number | null | undefined) => (n == null ? "—" : `${fmtNum(Math.round(n * 10) / 10)} cajas`);
export const fmtKg = (n: number | null | undefined) => (n == null ? "—" : `${nf0.format(n)} kg`);
export const toneladas = (cajas: number) => (cajas * KG_POR_CAJA) / 1000;
export const fmtT = (cajas: number) => `${nf1.format(toneladas(cajas))} t`;
export const fmtPct = (n: number) => `${nf0.format(n)}%`;

export function fmtFecha(iso: string | null | undefined, largo = false) {
  if (!iso) return "—";
  const d = new Date(iso.slice(0, 10) + "T12:00:00Z");
  return new Intl.DateTimeFormat("es-BO", {
    day: "numeric",
    month: largo ? "long" : "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function hoyLocal(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/La_Paz" }).format(new Date());
}

export function diasHasta(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const a = Date.parse(hoyLocal() + "T00:00:00Z");
  const b = Date.parse(iso.slice(0, 10) + "T00:00:00Z");
  return Math.round((b - a) / 86400000);
}

export function textoDias(d: number | null) {
  if (d == null) return "sin fecha";
  if (d === 0) return "¡hoy!";
  if (d === 1) return "mañana";
  if (d > 0) return `en ${d} días`;
  return d === -1 ? "fue ayer" : `hace ${-d} días`;
}
