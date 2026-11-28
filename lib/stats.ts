import { cajasDe } from "./cantidades";
import type { Bodega, Datos, Evento, Parcela } from "./types";

export interface StatsParcela {
  parcela: Parcela;
  estimado: number;
  cosechado: number;
  perdido: number;
}

export interface StatsBodega {
  bodega: Bodega;
  comprometido: number;
  entregado: number;
  entregas: Evento[];
}

export function calcularStats({ parcelas, bodegas, eventos }: Datos) {
  const suma = (tipo: string, f?: (e: Evento) => boolean) =>
    eventos.filter((e) => e.tipo === tipo && (!f || f(e))).reduce((s, e) => s + cajasDe(e), 0);

  const estimado = parcelas.reduce((s, p) => s + Number(p.cajas_estimadas || 0), 0);
  const cosechado = suma("cosecha");
  const perdido = suma("perdida");
  const entregado = suma("entrega");
  const enFinca = Math.max(0, cosechado - entregado);
  const porCosechar = Math.max(0, estimado - cosechado - perdido);
  const pctPerdido = estimado > 0 ? (perdido / estimado) * 100 : 0;

  const porParcela: StatsParcela[] = parcelas.map((p) => ({
    parcela: p,
    estimado: Number(p.cajas_estimadas || 0),
    cosechado: suma("cosecha", (e) => e.parcela_id === p.id),
    perdido: suma("perdida", (e) => e.parcela_id === p.id),
  }));

  const porBodega: StatsBodega[] = bodegas.map((b) => ({
    bodega: b,
    comprometido: Number(b.cajas_comprometidas || 0),
    entregado: suma("entrega", (e) => e.bodega_id === b.id),
    entregas: eventos.filter((e) => e.tipo === "entrega" && e.bodega_id === b.id).sort((a, z) => a.fecha.localeCompare(z.fecha)),
  }));

  const incidentes = eventos.filter((e) => e.tipo === "perdida").sort((a, z) => z.fecha.localeCompare(a.fecha));

  return { estimado, cosechado, perdido, entregado, enFinca, porCosechar, pctPerdido, porParcela, porBodega, incidentes };
}

export type Stats = ReturnType<typeof calcularStats>;
