"use client";
import Link from "next/link";
import { AvisoCopia, useDatos } from "@/lib/useDatos";
import { calcularStats } from "@/lib/stats";
import { cajasDe } from "@/lib/cantidades";
import { APP_NAME, CAUSA_LABEL, KG_POR_CAJA } from "@/lib/config";
import { fmtFecha, fmtNum, fmtPct, hoyLocal } from "@/lib/formato";
import { Cargando, ErrorCarga } from "./Estado";
import { IconoImprimir } from "./Iconos";
import { costoBs, fmtBs, kilosDe, TARIFA_BS_POR_TONELADA } from "@/lib/tarifa";

const kg = (cajas: number) => Math.round(cajas * KG_POR_CAJA);
const th = "border border-stone-300 px-2 py-1.5";
const td = "border border-stone-300 px-2 py-1.5";

function Fila({ l, v, sub }: { l: string; v: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-stone-300 p-2.5">
      <p className="text-[11px] font-bold uppercase tracking-wide text-stone-500">{l}</p>
      <p className="text-lg font-black">{v}</p>
      {sub && <p className="text-xs text-stone-600">{sub}</p>}
    </div>
  );
}

function Titulo({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2 text-sm font-black uppercase tracking-wide text-vino-800">{children}</h2>;
}

export function Informe({ bodegaId }: { bodegaId: string }) {
  const { datos, error, cargando, recargar, copiaDel } = useDatos();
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

  const finca = datos.finca;
  const s = calcularStats(datos);
  const sb = s.porBodega.find((x) => x.bodega.id === bodega.id)!;
  const otras = s.entregado - sb.entregado;
  const nombreP = (id: string | null) => datos.parcelas.find((p) => p.id === id)?.nombre ?? "—";
  const perdidas = [...s.incidentes].sort((a, z) => a.fecha.localeCompare(z.fecha));
  const cosechas = datos.eventos.filter((e) => e.tipo === "cosecha").sort((a, z) => a.fecha.localeCompare(z.fecha));
  const pctEntregado = sb.comprometido > 0 ? (sb.entregado / sb.comprometido) * 100 : 0;
  const porRevisar = datos.eventos.filter((e) => e.estado === "por_revisar").length;
  const fechas = datos.eventos.map((e) => e.fecha).sort();
  const kgEntregados = sb.entregas.reduce((t, e) => t + kilosDe(e), 0);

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
      <div className="print:hidden">
        <AvisoCopia fecha={copiaDel} />
        {porRevisar > 0 && (
          <p className="mb-4 rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900">
            Hay {porRevisar} registros sin revisar (llegaron sin señal). Están incluidos; revísalos en{" "}
            <Link href="/registros" className="underline">Registros</Link> antes de entregar.
          </p>
        )}
      </div>

      <article className="hoja-a4 mx-auto max-w-[210mm] bg-white p-6 text-[12.5px] leading-snug text-stone-900 shadow-lg ring-1 ring-stone-200 md:p-10">
        <header className="flex items-start justify-between gap-4 border-b-4 border-vino-700 pb-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-vino-700">Informe de entrega de uva</p>
            <h1 className="text-2xl font-black text-vino-900">{bodega.nombre}</h1>
            <p className="mt-1">
              <b>Productor:</b> {finca?.productor} · <b>Finca:</b> {finca?.nombre}
            </p>
            {fechas.length > 0 && (
              <p className="text-xs text-stone-600">
                Periodo registrado: {fmtFecha(fechas[0])} al {fmtFecha(fechas[fechas.length - 1])}
              </p>
            )}
          </div>
          <div className="text-right text-xs">
            <p><b>Fecha del informe:</b> {fmtFecha(hoyLocal(), true)}</p>
            <p><b>Entrega acordada:</b> {fmtFecha(bodega.fecha_entrega_acordada, true)}</p>
            <p><b>Comprometido:</b> {fmtNum(sb.comprometido)} cajas ({fmtNum(kg(sb.comprometido))} kg)</p>
          </div>
        </header>

        <section className="evitar-corte mt-5">
          <Titulo>Resumen de la temporada</Titulo>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Fila l="Estimado" v={`${fmtNum(Math.round(s.estimado))} cajas`} sub={`${fmtNum(kg(s.estimado))} kg`} />
            <Fila l="Cosechado" v={`${fmtNum(Math.round(s.cosechado))} cajas`} sub={`${fmtNum(kg(s.cosechado))} kg`} />
            <Fila l="Perdido" v={`${fmtNum(Math.round(s.perdido))} cajas`} sub={`${fmtPct(s.pctPerdido)} del estimado · ${fmtNum(kg(s.perdido))} kg`} />
            <Fila l="Entregado a esta bodega" v={`${fmtNum(Math.round(sb.entregado))} / ${fmtNum(sb.comprometido)}`} sub={`${fmtPct(pctEntregado)} de lo comprometido`} />
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <Fila l="Entregado a otras bodegas" v={`${fmtNum(Math.round(otras))} cajas`} />
            <Fila l="Disponible en finca" v={`${fmtNum(Math.round(s.enFinca))} cajas`} sub={`${fmtNum(kg(s.enFinca))} kg`} />
            <Fila l="Por cosechar (estimado)" v={`${fmtNum(Math.round(s.porCosechar))} cajas`} />
          </div>
        </section>

        <section className="evitar-corte mt-5">
          <Titulo>Cosecha por parcela</Titulo>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-hoja-50 text-left">
                <th className={th}>Parcela</th>
                <th className={`${th} text-right`}>Estimado</th>
                <th className={`${th} text-right`}>Cosechado</th>
                <th className={`${th} text-right`}>Perdido</th>
                <th className={`${th} text-right`}>% perdido</th>
              </tr>
            </thead>
            <tbody>
              {s.porParcela.map((p) => (
                <tr key={p.parcela.id}>
                  <td className={td}>{p.parcela.nombre}</td>
                  <td className={`${td} text-right`}>{fmtNum(p.estimado)}</td>
                  <td className={`${td} text-right font-semibold`}>{fmtNum(Math.round(p.cosechado))}</td>
                  <td className={`${td} text-right`}>{fmtNum(Math.round(p.perdido))}</td>
                  <td className={`${td} text-right`}>{p.estimado > 0 ? fmtPct((p.perdido / p.estimado) * 100) : "—"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-stone-100 font-black">
                <td className={td}>Total (cajas)</td>
                <td className={`${td} text-right`}>{fmtNum(Math.round(s.estimado))}</td>
                <td className={`${td} text-right`}>{fmtNum(Math.round(s.cosechado))}</td>
                <td className={`${td} text-right`}>{fmtNum(Math.round(s.perdido))}</td>
                <td className={`${td} text-right`}>{fmtPct(s.pctPerdido)}</td>
              </tr>
            </tfoot>
          </table>
        </section>

        <section className="evitar-corte mt-5">
          <Titulo>Entregas a {bodega.nombre}</Titulo>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-vino-50 text-left">
                <th className={th}>Fecha</th>
                <th className={`${th} text-right`}>Cajas</th>
                <th className={`${th} text-right`}>Kg</th>
                <th className={th}>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {sb.entregas.length === 0 && (
                <tr>
                  <td colSpan={4} className={`${td} text-center text-stone-500`}>Sin entregas registradas todavía.</td>
                </tr>
              )}
              {sb.entregas.map((e) => (
                <tr key={e.id}>
                  <td className={td}>{fmtFecha(e.fecha)}</td>
                  <td className={`${td} text-right font-semibold`}>{fmtNum(cajasDe(e))}</td>
                  <td className={`${td} text-right`}>{fmtNum(e.kilos ?? kg(cajasDe(e)))}</td>
                  <td className={td}>{e.resumen}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-stone-100 font-black">
                <td className={td}>Total</td>
                <td className={`${td} text-right`}>{fmtNum(Math.round(sb.entregado))}</td>
                <td className={`${td} text-right`}>{fmtNum(sb.entregas.reduce((t, e) => t + Number(e.kilos ?? kg(cajasDe(e))), 0))}</td>
                <td className={`${td} font-semibold`}>Pendiente: {fmtNum(Math.max(0, sb.comprometido - Math.round(sb.entregado)))} cajas</td>
              </tr>
            </tfoot>
          </table>
        </section>

        <section className="mt-5">
          <Titulo>Pérdidas por eventos climáticos y otras causas</Titulo>
          {perdidas.length === 0 ? (
            <p className="text-stone-500">No se registraron pérdidas en la temporada.</p>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-red-50 text-left">
                  <th className={th}>Fecha</th>
                  <th className={th}>Parcela</th>
                  <th className={th}>Causa</th>
                  <th className={`${th} text-right`}>Cajas / kg</th>
                  <th className={th}>Registro de campo (textual)</th>
                </tr>
              </thead>
              <tbody>
                {perdidas.map((e) => (
                  <tr key={e.id} className="evitar-corte align-top">
                    <td className={`${td} whitespace-nowrap`}>{fmtFecha(e.fecha)}</td>
                    <td className={td}>{nombreP(e.parcela_id)}</td>
                    <td className={td}>
                      {e.causa ? CAUSA_LABEL[e.causa] : "—"}
                      {e.porcentaje_perdida != null && ` (${fmtPct(Number(e.porcentaje_perdida))})`}
                    </td>
                    <td className={`${td} whitespace-nowrap text-right`}>{fmtNum(cajasDe(e))} / {fmtNum(e.kilos ?? kg(cajasDe(e)))}</td>
                    <td className={`${td} italic`}>
                      “{e.transcripcion || e.resumen}”
                      {e.registrado_por && <span className="block not-italic text-[11px] text-stone-500">— {e.registrado_por}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="mt-5">
          <Titulo>Registro de cosechas</Titulo>
          {cosechas.length === 0 ? (
            <p className="text-stone-500">Sin cosechas registradas.</p>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-hoja-50 text-left">
                  <th className={th}>Fecha</th>
                  <th className={th}>Parcela</th>
                  <th className={`${th} text-right`}>Cajas</th>
                  <th className={`${th} text-right`}>Kg</th>
                  <th className={th}>Registrado por</th>
                </tr>
              </thead>
              <tbody>
                {cosechas.map((e) => (
                  <tr key={e.id} className="evitar-corte">
                    <td className={td}>{fmtFecha(e.fecha)}</td>
                    <td className={td}>{nombreP(e.parcela_id)}</td>
                    <td className={`${td} text-right font-semibold`}>{fmtNum(cajasDe(e))}</td>
                    <td className={`${td} text-right`}>{fmtNum(e.kilos ?? kg(cajasDe(e)))}</td>
                    <td className={td}>{e.registrado_por ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="evitar-corte mt-5 rounded-lg border border-stone-300 p-3">
          <Titulo>Servicio de registro Vendimia</Titulo>
          <p>
            Uva entregada a {bodega.nombre}: <b>{fmtNum(Math.round(kgEntregados))} kg</b> ({fmtNum(Math.round(kgEntregados / 100) / 10)} t) ×{" "}
            {TARIFA_BS_POR_TONELADA} Bs/t = <b>{fmtBs(costoBs(kgEntregados))}</b>. Se incluye en la factura mensual consolidada a la bodega.
          </p>
        </section>

        <p className="mt-5 text-xs text-stone-600">
          Registros generados a partir de reportes diarios de campo, grabados por voz en la finca el mismo día de cada evento. Conversión usada: 1 caja = {KG_POR_CAJA} kg.
          Generado con {APP_NAME}.
        </p>

        <div className="evitar-corte mt-14 grid grid-cols-2 gap-12">
          <div className="border-t-2 border-stone-800 pt-1 text-center">
            <p className="font-bold">{finca?.productor}</p>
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
