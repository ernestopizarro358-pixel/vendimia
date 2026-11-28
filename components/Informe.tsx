"use client";
import Link from "next/link";
import { useDatos } from "@/lib/useDatos";
import { calcularStats } from "@/lib/stats";
import { cajasDe } from "@/lib/cantidades";
import { APP_NAME, CAUSA_LABEL, FINCA, KG_POR_CAJA, PRODUCTOR } from "@/lib/config";
import { fmtFecha, fmtNum, fmtPct, hoyLocal } from "@/lib/formato";
import { Cargando, ErrorCarga } from "./Estado";
import { IconoImprimir } from "./Iconos";

const kg = (cajas: number) => Math.round(cajas * KG_POR_CAJA);

function Fila({ l, v, sub }: { l: string; v: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-stone-300 p-2.5">
      <p className="text-[11px] font-bold uppercase tracking-wide text-stone-500">{l}</p>
      <p className="text-lg font-black">{v}</p>
      {sub && <p className="text-xs text-stone-600">{sub}</p>}
    </div>
  );
}

export function Informe({ bodegaId }: { bodegaId: string }) {
  const { datos, error, cargando, recargar } = useDatos();
  if (cargando && !datos) return <Cargando texto="Preparando informe…" />;
  if (error && !datos) return <ErrorCarga mensaje={error} reintentar={recargar} />;
  if (!datos) return null;

  const bodega = datos.bodegas.find((b) => b.id === bodegaId);
  if (!bodega) {
    return (
      <div className="tarjeta mx-auto mt-8 max-w-lg text-center">
        <p className="text-lg font-bold">No se encontró la bodega.</p>
        <Link href="/informes" className="btn-primario mt-4">
          Volver a informes
        </Link>
      </div>
    );
  }

  const s = calcularStats(datos);
  const sb = s.porBodega.find((x) => x.bodega.id === bodega.id)!;
  const nombreP = (id: string | null) => datos.parcelas.find((p) => p.id === id)?.nombre ?? "—";
  const perdidas = [...s.incidentes].sort((a, z) => a.fecha.localeCompare(z.fecha));
  const pctEntregado = sb.comprometido > 0 ? (sb.entregado / sb.comprometido) * 100 : 0;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/informes" className="font-bold text-vino-700">
          ← Informes
        </Link>
        <button onClick={() => window.print()} className="btn-primario">
          <IconoImprimir /> Imprimir / Guardar PDF
        </button>
      </div>

      <article className="hoja-a4 mx-auto max-w-[210mm] bg-white p-6 text-[13px] leading-snug text-stone-900 shadow-lg ring-1 ring-stone-200 md:p-10">
        {/* Encabezado */}
        <header className="flex items-start justify-between gap-4 border-b-4 border-vino-700 pb-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-vino-700">Informe de entrega de uva</p>
            <h1 className="text-2xl font-black text-vino-900">{bodega.nombre}</h1>
            <p className="mt-1">
              <b>Productor:</b> {PRODUCTOR} · <b>Finca:</b> {FINCA}
            </p>
          </div>
          <div className="text-right text-xs">
            <p>
              <b>Fecha del informe:</b> {fmtFecha(hoyLocal(), true)}
            </p>
            <p>
              <b>Entrega acordada:</b> {fmtFecha(bodega.fecha_entrega_acordada, true)}
            </p>
            <p>
              <b>Comprometido:</b> {fmtNum(sb.comprometido)} cajas
            </p>
          </div>
        </header>

        {/* Resumen */}
        <section className="evitar-corte mt-5">
          <h2 className="mb-2 text-sm font-black uppercase tracking-wide text-vino-800">Resumen de la temporada</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Fila l="Estimado" v={`${fmtNum(Math.round(s.estimado))} cajas`} sub={`${fmtNum(kg(s.estimado))} kg`} />
            <Fila l="Cosechado" v={`${fmtNum(Math.round(s.cosechado))} cajas`} sub={`${fmtNum(kg(s.cosechado))} kg`} />
            <Fila l="Perdido" v={`${fmtNum(Math.round(s.perdido))} cajas`} sub={`${fmtPct(s.pctPerdido)} del estimado · ${fmtNum(kg(s.perdido))} kg`} />
            <Fila
              l="Entregado a esta bodega"
              v={`${fmtNum(Math.round(sb.entregado))} / ${fmtNum(sb.comprometido)}`}
              sub={`${fmtPct(pctEntregado)} de lo comprometido`}
            />
          </div>
        </section>

        {/* Entregas */}
        <section className="evitar-corte mt-5">
          <h2 className="mb-2 text-sm font-black uppercase tracking-wide text-vino-800">Detalle de entregas a {bodega.nombre}</h2>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-vino-50 text-left">
                <th className="border border-stone-300 px-2 py-1.5">Fecha</th>
                <th className="border border-stone-300 px-2 py-1.5 text-right">Cajas</th>
                <th className="border border-stone-300 px-2 py-1.5 text-right">Kg</th>
                <th className="border border-stone-300 px-2 py-1.5">Detalle</th>
              </tr>
            </thead>
            <tbody>
              {sb.entregas.length === 0 && (
                <tr>
                  <td colSpan={4} className="border border-stone-300 px-2 py-2 text-center text-stone-500">
                    Sin entregas registradas todavía.
                  </td>
                </tr>
              )}
              {sb.entregas.map((e) => (
                <tr key={e.id}>
                  <td className="border border-stone-300 px-2 py-1.5">{fmtFecha(e.fecha)}</td>
                  <td className="border border-stone-300 px-2 py-1.5 text-right font-semibold">{fmtNum(cajasDe(e))}</td>
                  <td className="border border-stone-300 px-2 py-1.5 text-right">{fmtNum(e.kilos ?? kg(cajasDe(e)))}</td>
                  <td className="border border-stone-300 px-2 py-1.5">{e.resumen}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-stone-100 font-black">
                <td className="border border-stone-300 px-2 py-1.5">Total</td>
                <td className="border border-stone-300 px-2 py-1.5 text-right">{fmtNum(Math.round(sb.entregado))}</td>
                <td className="border border-stone-300 px-2 py-1.5 text-right">
                  {fmtNum(sb.entregas.reduce((t, e) => t + Number(e.kilos ?? kg(cajasDe(e))), 0))}
                </td>
                <td className="border border-stone-300 px-2 py-1.5 font-semibold">
                  Pendiente: {fmtNum(Math.max(0, sb.comprometido - Math.round(sb.entregado)))} cajas
                </td>
              </tr>
            </tfoot>
          </table>
        </section>

        {/* Pérdidas */}
        <section className="mt-5">
          <h2 className="mb-2 text-sm font-black uppercase tracking-wide text-vino-800">Pérdidas documentadas en la finca</h2>
          {perdidas.length === 0 ? (
            <p className="text-stone-500">No se registraron pérdidas en la temporada.</p>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-red-50 text-left">
                  <th className="border border-stone-300 px-2 py-1.5">Fecha</th>
                  <th className="border border-stone-300 px-2 py-1.5">Parcela</th>
                  <th className="border border-stone-300 px-2 py-1.5">Causa</th>
                  <th className="border border-stone-300 px-2 py-1.5 text-right">Cajas / kg</th>
                  <th className="border border-stone-300 px-2 py-1.5">Registro de campo (textual)</th>
                </tr>
              </thead>
              <tbody>
                {perdidas.map((e) => (
                  <tr key={e.id} className="evitar-corte align-top">
                    <td className="border border-stone-300 px-2 py-1.5 whitespace-nowrap">{fmtFecha(e.fecha)}</td>
                    <td className="border border-stone-300 px-2 py-1.5">{nombreP(e.parcela_id)}</td>
                    <td className="border border-stone-300 px-2 py-1.5">
                      {e.causa ? CAUSA_LABEL[e.causa] : "—"}
                      {e.porcentaje_perdida != null && ` (${fmtPct(Number(e.porcentaje_perdida))})`}
                    </td>
                    <td className="border border-stone-300 px-2 py-1.5 text-right whitespace-nowrap">
                      {fmtNum(cajasDe(e))} / {fmtNum(e.kilos ?? kg(cajasDe(e)))}
                    </td>
                    <td className="border border-stone-300 px-2 py-1.5 italic">“{e.transcripcion || e.resumen}”</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <p className="mt-5 text-xs text-stone-600">
          Registros generados a partir de reportes diarios de campo. Conversión usada: 1 caja = {KG_POR_CAJA} kg. Generado con {APP_NAME}.
        </p>

        {/* Firmas */}
        <div className="evitar-corte mt-16 grid grid-cols-2 gap-12">
          <div className="border-t-2 border-stone-800 pt-1 text-center">
            <p className="font-bold">{PRODUCTOR}</p>
            <p className="text-xs text-stone-600">Firma del productor</p>
          </div>
          <div className="border-t-2 border-stone-800 pt-1 text-center">
            <p className="font-bold">Recepción {bodega.nombre}</p>
            <p className="text-xs text-stone-600">Nombre, firma y fecha</p>
          </div>
        </div>
      </article>
    </div>
  );
}
