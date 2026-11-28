"use client";
import { useState } from "react";
import { CAUSA_LABEL, TIPO_LABEL } from "@/lib/config";
import { fmtCajas, fmtFecha, fmtKg } from "@/lib/formato";
import type { Datos, Evento, EventoBorrador } from "@/lib/types";
import { COLOR_TIPO, TarjetaEvento } from "./TarjetaEvento";

const FILTROS = [
  { v: "todos", l: "Todos" },
  { v: "cosecha", l: "Cosechas" },
  { v: "entrega", l: "Entregas" },
  { v: "perdida", l: "Pérdidas" },
  { v: "nota", l: "Notas" },
];

export function ListaRegistros({ datos, recargar, limite }: { datos: Datos; recargar: () => void; limite?: number }) {
  const [filtro, setFiltro] = useState("todos");
  const [editando, setEditando] = useState<string | null>(null);
  const [borrador, setBorrador] = useState<EventoBorrador | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lista = datos.eventos.filter((e) => filtro === "todos" || e.tipo === filtro);
  const visibles = limite ? lista.slice(0, limite) : lista;
  const nombreP = (id: string | null) => datos.parcelas.find((p) => p.id === id)?.nombre;
  const nombreB = (id: string | null) => datos.bodegas.find((b) => b.id === id)?.nombre;

  function editar(e: Evento) {
    setEditando(e.id);
    setError(null);
    setBorrador({
      tipo: e.tipo, fecha: e.fecha, parcela_id: e.parcela_id, bodega_id: e.bodega_id, cajas: e.cajas, kilos: e.kilos,
      causa: e.causa, porcentaje_perdida: e.porcentaje_perdida, resumen: e.resumen,
    });
  }

  async function guardar(id: string) {
    if (!borrador) return;
    setOcupado(true);
    setError(null);
    try {
      const r = await fetch(`/api/eventos/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(borrador) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "No se pudo guardar el cambio.");
      setEditando(null);
      recargar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  async function borrar(e: Evento) {
    if (!confirm(`¿Borrar este registro?\n\n${e.resumen ?? TIPO_LABEL[e.tipo]} (${fmtFecha(e.fecha)})`)) return;
    setOcupado(true);
    setError(null);
    try {
      const r = await fetch(`/api/eventos/${e.id}`, { method: "DELETE" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "No se pudo borrar.");
      recargar();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div>
      <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTROS.map((f) => (
          <button
            key={f.v}
            onClick={() => setFiltro(f.v)}
            className={`shrink-0 rounded-full border-2 px-4 py-1.5 text-sm font-bold transition ${
              filtro === f.v ? "border-vino-700 bg-vino-700 text-white" : "border-stone-300 bg-white text-stone-700"
            }`}
          >
            {f.l}
          </button>
        ))}
      </div>

      {error && <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 font-semibold text-red-800">{error}</p>}
      {visibles.length === 0 && <p className="tarjeta text-stone-500">No hay registros de este tipo todavía.</p>}

      <ul className="space-y-3">
        {visibles.map((e) =>
          editando === e.id && borrador ? (
            <li key={e.id} className="space-y-2">
              <TarjetaEvento evento={borrador} onChange={setBorrador} parcelas={datos.parcelas} bodegas={datos.bodegas} />
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-borde" onClick={() => setEditando(null)} disabled={ocupado}>
                  Cancelar
                </button>
                <button className="btn-verde" onClick={() => guardar(e.id)} disabled={ocupado}>
                  {ocupado ? "Guardando…" : "Guardar cambios"}
                </button>
              </div>
            </li>
          ) : (
            <li key={e.id} className={`tarjeta border-l-8 ${COLOR_TIPO[e.tipo].borde}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${COLOR_TIPO[e.tipo].chip}`}>{TIPO_LABEL[e.tipo]}</span>
                {e.causa && <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700">{CAUSA_LABEL[e.causa]}</span>}
                <span className="text-sm font-semibold text-stone-500">{fmtFecha(e.fecha)}</span>
                <span className="text-sm text-stone-500">
                  {[nombreP(e.parcela_id) && `Parcela ${nombreP(e.parcela_id)}`, nombreB(e.bodega_id)].filter(Boolean).join(" · ")}
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-3">
                <p className="font-bold text-stone-900">{e.resumen || TIPO_LABEL[e.tipo]}</p>
                {e.tipo !== "nota" && (
                  <p className="shrink-0 text-right">
                    <span className="font-black">{fmtCajas(e.cajas)}</span>
                    <span className="block text-xs text-stone-500">{fmtKg(e.kilos)}</span>
                  </p>
                )}
              </div>
              {e.transcripcion && <p className="mt-1 line-clamp-2 text-sm italic text-stone-600">“{e.transcripcion}”</p>}
              <div className="mt-2 flex gap-2">
                <button className="rounded-lg px-3 py-1.5 text-sm font-bold text-vino-700 hover:bg-vino-50" onClick={() => editar(e)} disabled={ocupado}>
                  Editar
                </button>
                <button className="rounded-lg px-3 py-1.5 text-sm font-bold text-red-700 hover:bg-red-50" onClick={() => borrar(e)} disabled={ocupado}>
                  Borrar
                </button>
              </div>
            </li>
          )
        )}
      </ul>
      {limite && lista.length > limite && (
        <p className="mt-3 text-center text-sm text-stone-500">
          Mostrando {limite} de {lista.length}. Ve a <a href="/registros" className="font-bold text-vino-700 underline">Registros</a> para ver todo.
        </p>
      )}
    </div>
  );
}
