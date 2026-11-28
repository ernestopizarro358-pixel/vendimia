"use client";
import Link from "next/link";
import { AvisoCopia, useDatos } from "@/lib/useDatos";
import { calcularStats } from "@/lib/stats";
import { CAUSA_LABEL } from "@/lib/config";
import { diasHasta, fmtCajas, fmtFecha, fmtKg, fmtNum, fmtPct, fmtT, textoDias } from "@/lib/formato";
import { Cargando, ErrorCarga } from "./Estado";
import { ListaRegistros } from "./ListaRegistros";
import { IconoDoc, IconoMic } from "./Iconos";

function Kpi({ titulo, cajas, color, extra }: { titulo: string; cajas: number; color: string; extra?: string }) {
  return (
    <div className={`tarjeta border-t-8 ${color}`}>
      <p className="text-sm font-bold uppercase tracking-wide text-stone-500">{titulo}</p>
      <p className="mt-1 text-3xl font-black tabular-nums text-stone-900">{fmtNum(Math.round(cajas))}</p>
      <p className="text-sm font-semibold text-stone-600">
        cajas · {fmtT(cajas)}
        {extra && <span className="ml-1 font-bold text-red-700">{extra}</span>}
      </p>
    </div>
  );
}

function Seccion({ titulo, children, accion }: { titulo: string; children: React.ReactNode; accion?: React.ReactNode }) {
  return (
    <section className="tarjeta">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-lg font-black text-vino-900">{titulo}</h2>
        {accion}
      </div>
      {children}
    </section>
  );
}

export function Dashboard() {
  const { datos, error, cargando, recargar, copiaDel } = useDatos();
  if (cargando && !datos) return <Cargando />;
  if (error && !datos) return <ErrorCarga mensaje={error} reintentar={recargar} />;
  if (!datos) return null;
  const s = calcularStats(datos);
  const porRevisar = datos.eventos.filter((e) => e.estado === "por_revisar").length;

  if (datos.parcelas.length === 0 && datos.bodegas.length === 0 && datos.eventos.length === 0) {
    return (
      <div className="mx-auto max-w-xl space-y-4 text-center">
        <h1 className="text-3xl font-black text-vino-900">¡Bienvenido a {datos.finca?.nombre}!</h1>
        <p className="text-lg text-stone-700">Para empezar, en 3 pasos:</p>
        <ol className="space-y-3 text-left">
          <li className="tarjeta"><b>1.</b> Agrega tus <b>parcelas</b> y las <b>bodegas</b> con las que trabajas.</li>
          <li className="tarjeta"><b>2.</b> Comparte el <b>código {datos.finca?.codigo}</b> y la clave con tus campesinos.</li>
          <li className="tarjeta"><b>3.</b> Ellos graban lo que pasa cada día y aquí ves todo, listo para el informe.</li>
        </ol>
        <Link href="/finca" className="btn-primario w-full py-4 text-lg">Configurar mi finca</Link>
        <p className="text-sm text-stone-500">¿Solo quieres probar? En «Mi finca» puedes cargar datos de ejemplo.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <AvisoCopia fecha={copiaDel} />
      {porRevisar > 0 && (
        <Link href="/registros" className="block rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 font-semibold text-amber-900">
          {porRevisar === 1 ? "1 registro llegó" : `${porRevisar} registros llegaron`} sin señal y {porRevisar === 1 ? "espera" : "esperan"} tu revisión →
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-vino-900 md:text-3xl">Temporada de vendimia</h1>
          <p className="text-stone-600">
            {datos.finca?.nombre} · Productor: {datos.finca?.productor}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={recargar} className="btn-borde py-2 text-sm" disabled={cargando}>
            {cargando ? "Actualizando…" : "↻ Actualizar"}
          </button>
          <Link href="/grabar" className="btn-primario py-2 text-sm">
            <IconoMic className="h-5 w-5" /> Grabar
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Kpi titulo="Estimado" cajas={s.estimado} color="border-t-stone-400" />
        <Kpi titulo="Cosechado" cajas={s.cosechado} color="border-t-hoja-600" />
        <Kpi titulo="Entregado" cajas={s.entregado} color="border-t-vino-700" />
        <Kpi titulo="Perdido" cajas={s.perdido} color="border-t-red-600" extra={`(${fmtPct(s.pctPerdido)} del estimado)`} />
        <Kpi titulo="En finca" cajas={s.enFinca} color="border-t-amber-500" />
        <Kpi titulo="Por cosechar" cajas={s.porCosechar} color="border-t-sky-600" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Parcelas */}
        <Seccion titulo="Por parcela">
          <div className="space-y-4">
            {s.porParcela.map(({ parcela, estimado, cosechado, perdido }) => {
              const base = Math.max(estimado, cosechado + perdido, 1);
              const pend = Math.max(0, estimado - cosechado - perdido);
              return (
                <div key={parcela.id}>
                  <div className="flex items-baseline justify-between">
                    <p className="font-bold">Parcela {parcela.nombre}</p>
                    <p className="text-sm text-stone-500">estimado {fmtCajas(estimado)}</p>
                  </div>
                  <div className="mt-1 flex h-7 overflow-hidden rounded-lg bg-stone-100" role="img"
                    aria-label={`Cosechado ${cosechado}, perdido ${perdido}, pendiente ${pend} cajas`}>
                    <div className="bg-hoja-600" style={{ width: `${(cosechado / base) * 100}%` }} />
                    <div className="bg-red-600" style={{ width: `${(perdido / base) * 100}%` }} />
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 text-sm">
                    <span className="font-semibold text-hoja-700">■ Cosechado {fmtNum(Math.round(cosechado))}</span>
                    <span className="font-semibold text-red-700">■ Perdido {fmtNum(Math.round(perdido))}</span>
                    <span className="font-semibold text-stone-500">■ Pendiente {fmtNum(Math.round(pend))}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Seccion>

        {/* Bodegas */}
        <Seccion titulo="Entregas por bodega" accion={<Link href="/informes" className="text-sm font-bold text-vino-700 underline">Informes</Link>}>
          <div className="space-y-4">
            {s.porBodega.map(({ bodega, comprometido, entregado }) => {
              const d = diasHasta(bodega.fecha_entrega_acordada);
              const pct = comprometido > 0 ? Math.min(100, (entregado / comprometido) * 100) : 0;
              return (
                <div key={bodega.id} className="rounded-xl border border-stone-200 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold">{bodega.nombre}</p>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${d != null && d <= 3 ? "bg-amber-100 text-amber-900" : "bg-stone-100 text-stone-700"}`}>
                      Entrega {fmtFecha(bodega.fecha_entrega_acordada)} · {textoDias(d)}
                    </span>
                  </div>
                  <div className="mt-2 h-4 overflow-hidden rounded-full bg-stone-100">
                    <div className="h-full rounded-full bg-vino-700" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-sm">
                    <span>
                      <b>{fmtNum(Math.round(entregado))}</b> de {fmtNum(comprometido)} cajas ({fmtPct(pct)})
                    </span>
                    <Link href={`/informe/${bodega.id}`} className="inline-flex items-center gap-1 font-bold text-vino-700">
                      <IconoDoc className="h-4 w-4" /> Informe
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </Seccion>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Incidentes */}
        <Seccion titulo="Incidentes (pérdidas)">
          {s.incidentes.length === 0 ? (
            <p className="text-stone-500">Sin pérdidas registradas. ¡Buena temporada!</p>
          ) : (
            <ol className="relative ml-2 space-y-4 border-l-4 border-red-200 pl-5">
              {s.incidentes.map((e) => {
                const parcela = datos.parcelas.find((p) => p.id === e.parcela_id)?.nombre;
                return (
                  <li key={e.id} className="relative">
                    <span className="absolute -left-[31px] top-1 h-4 w-4 rounded-full border-4 border-white bg-red-600" />
                    <p className="text-sm font-semibold text-stone-500">{fmtFecha(e.fecha, true)}</p>
                    <p className="font-bold">
                      {e.causa ? CAUSA_LABEL[e.causa] : "Pérdida"}
                      {parcela && ` · Parcela ${parcela}`}
                      {e.porcentaje_perdida != null && ` · ${fmtPct(Number(e.porcentaje_perdida))}`}
                    </p>
                    <p className="text-sm font-semibold text-red-700">
                      {fmtCajas(e.cajas)} · {fmtKg(e.kilos)}
                    </p>
                    {e.transcripcion && <p className="mt-1 text-sm italic text-stone-600">“{e.transcripcion}”</p>}
                  </li>
                );
              })}
            </ol>
          )}
        </Seccion>

        {/* Recientes */}
        <Seccion titulo="Registros recientes" accion={<Link href="/registros" className="text-sm font-bold text-vino-700 underline">Ver todos</Link>}>
          <ListaRegistros datos={datos} recargar={recargar} limite={6} />
        </Seccion>
      </div>
    </div>
  );
}
