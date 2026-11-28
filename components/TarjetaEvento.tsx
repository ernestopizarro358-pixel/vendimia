"use client";
import { CAUSA_LABEL, CAUSAS, KG_POR_CAJA, TIPO_LABEL, TIPOS } from "@/lib/config";
import type { Bodega, EventoBorrador, Parcela, TipoEvento } from "@/lib/types";
import { IconoX } from "./Iconos";

export const COLOR_TIPO: Record<string, { chip: string; borde: string; activo: string }> = {
  cosecha: { chip: "bg-hoja-100 text-hoja-800", borde: "border-l-hoja-600", activo: "bg-hoja-700 text-white" },
  entrega: { chip: "bg-vino-100 text-vino-800", borde: "border-l-vino-600", activo: "bg-vino-700 text-white" },
  perdida: { chip: "bg-red-100 text-red-800", borde: "border-l-red-600", activo: "bg-red-700 text-white" },
  nota: { chip: "bg-stone-200 text-stone-800", borde: "border-l-stone-500", activo: "bg-stone-700 text-white" },
};

const num = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));
const r1 = (n: number) => Math.round(n * 10) / 10;

export function TarjetaEvento({
  evento,
  onChange,
  onQuitar,
  parcelas,
  bodegas,
}: {
  evento: EventoBorrador;
  onChange: (e: EventoBorrador) => void;
  onQuitar?: () => void;
  parcelas: Parcela[];
  bodegas: Bodega[];
}) {
  const set = (cambios: Partial<EventoBorrador>) => onChange({ ...evento, ...cambios });
  const parcela = parcelas.find((p) => p.id === evento.parcela_id);

  const setCajas = (v: string) => {
    const c = num(v);
    set({ cajas: c, kilos: c == null || Number.isNaN(c) ? null : Math.round(c * KG_POR_CAJA) });
  };
  const setKilos = (v: string) => {
    const k = num(v);
    set({ kilos: k, cajas: k == null || Number.isNaN(k) ? null : r1(k / KG_POR_CAJA) });
  };
  const setPct = (v: string) => {
    const p = num(v);
    if (p != null && parcela) {
      const c = Math.round((Number(parcela.cajas_estimadas) * p) / 100);
      set({ porcentaje_perdida: p, cajas: c, kilos: c * KG_POR_CAJA });
    } else set({ porcentaje_perdida: p });
  };
  const setTipo = (t: TipoEvento) =>
    set({ tipo: t, causa: t === "perdida" ? evento.causa : null, porcentaje_perdida: t === "perdida" ? evento.porcentaje_perdida : null });

  const verParcela = evento.tipo !== "entrega";
  const verBodega = evento.tipo === "entrega";
  const verCantidad = evento.tipo !== "nota";

  return (
    <div className={`tarjeta border-l-8 ${COLOR_TIPO[evento.tipo].borde}`}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="grid flex-1 grid-cols-4 gap-1 rounded-xl bg-stone-100 p-1">
          {TIPOS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTipo(t)}
              className={`rounded-lg px-1 py-2 text-sm font-bold transition ${
                evento.tipo === t ? COLOR_TIPO[t].activo : "text-stone-600"
              }`}
            >
              {TIPO_LABEL[t]}
            </button>
          ))}
        </div>
        {onQuitar && (
          <button type="button" onClick={onQuitar} className="rounded-lg p-2 text-stone-500 hover:bg-stone-100" aria-label="Quitar este registro">
            <IconoX />
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="col-span-2 sm:col-span-1">
          <span className="etiqueta">Fecha</span>
          <input type="date" className="campo" value={evento.fecha} onChange={(e) => set({ fecha: e.target.value })} />
        </label>

        {verParcela && (
          <label className="col-span-2 sm:col-span-1">
            <span className="etiqueta">Parcela</span>
            <select className="campo" value={evento.parcela_id ?? ""} onChange={(e) => set({ parcela_id: e.target.value || null })}>
              <option value="">— Sin parcela —</option>
              {parcelas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </label>
        )}

        {verBodega && (
          <label className="col-span-2 sm:col-span-1">
            <span className="etiqueta">Bodega</span>
            <select
              className={`campo ${!evento.bodega_id ? "border-amber-500" : ""}`}
              value={evento.bodega_id ?? ""}
              onChange={(e) => set({ bodega_id: e.target.value || null })}
            >
              <option value="">— Elegir bodega —</option>
              {bodegas.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nombre}
                </option>
              ))}
            </select>
          </label>
        )}

        {verCantidad && (
          <>
            <label>
              <span className="etiqueta">Cajas</span>
              <input
                inputMode="decimal"
                className={`campo text-lg font-bold ${evento.cajas == null ? "border-amber-500" : ""}`}
                value={evento.cajas ?? ""}
                placeholder="¿Cuántas?"
                onChange={(e) => setCajas(e.target.value)}
              />
            </label>
            <label>
              <span className="etiqueta">Kilos</span>
              <input
                inputMode="decimal"
                className="campo text-lg font-bold"
                value={evento.kilos ?? ""}
                placeholder={`cajas × ${KG_POR_CAJA}`}
                onChange={(e) => setKilos(e.target.value)}
              />
            </label>
          </>
        )}

        {evento.tipo === "perdida" && (
          <>
            <label>
              <span className="etiqueta">Causa</span>
              <select className="campo" value={evento.causa ?? ""} onChange={(e) => set({ causa: (e.target.value || null) as EventoBorrador["causa"] })}>
                <option value="">— ¿Por qué? —</option>
                {CAUSAS.map((c) => (
                  <option key={c} value={c}>
                    {CAUSA_LABEL[c]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="etiqueta">% de la parcela</span>
              <input
                inputMode="decimal"
                className="campo"
                value={evento.porcentaje_perdida ?? ""}
                placeholder="ej. 50"
                onChange={(e) => setPct(e.target.value)}
              />
            </label>
          </>
        )}

        <label className="col-span-2">
          <span className="etiqueta">Resumen</span>
          <input className="campo" value={evento.resumen ?? ""} onChange={(e) => set({ resumen: e.target.value })} />
        </label>
      </div>
    </div>
  );
}
