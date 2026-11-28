"use client";
import Link from "next/link";
import { useDatos } from "@/lib/useDatos";
import { calcularStats } from "@/lib/stats";
import { diasHasta, fmtFecha, fmtNum, textoDias } from "@/lib/formato";
import { Cargando, ErrorCarga } from "./Estado";
import { IconoDoc } from "./Iconos";
import { facturacionPorMes, fmtBs, nombreMes, TARIFA_BS_POR_TONELADA } from "@/lib/tarifa";

export function Informes() {
  const { datos, error, cargando, recargar } = useDatos();
  if (cargando && !datos) return <Cargando />;
  if (error && !datos) return <ErrorCarga mensaje={error} reintentar={recargar} />;
  if (!datos) return null;
  const s = calcularStats(datos);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-black text-vino-900 md:text-3xl">Informes para la bodega</h1>
      <p className="mb-5 text-stone-600">
        Genera el respaldo para entregar junto con la uva: cosecha, entregas y pérdidas documentadas. Se imprime o se guarda como PDF.
      </p>
      {s.porBodega.length === 0 && (
        <div className="tarjeta text-center">
          <p className="font-bold">Todavía no agregaste bodegas.</p>
          <Link href="/finca" className="btn-primario mt-3">Agregar bodegas</Link>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {s.porBodega.map(({ bodega, comprometido, entregado }) => (
          <div key={bodega.id} className="tarjeta flex flex-col">
            <p className="text-xl font-black">{bodega.nombre}</p>
            <p className="text-stone-600">
              Entrega: <b>{fmtFecha(bodega.fecha_entrega_acordada)}</b> ({textoDias(diasHasta(bodega.fecha_entrega_acordada))})
            </p>
            <p className="text-stone-600">
              Entregado: <b>{fmtNum(Math.round(entregado))}</b> de {fmtNum(comprometido)} cajas
            </p>
            <Link href={`/informe/${bodega.id}`} className="btn-primario mt-4">
              <IconoDoc /> Generar informe
            </Link>
          </div>
        ))}
      </div>

      {s.porBodega.length > 0 && <Facturacion porBodega={s.porBodega} />}
    </div>
  );
}

/** Cuánto paga cada bodega por el servicio (15 Bs por tonelada recibida), agrupado por mes. */
function Facturacion({ porBodega }: { porBodega: ReturnType<typeof calcularStats>["porBodega"] }) {
  const filas = porBodega.flatMap(({ bodega, entregas }) =>
    facturacionPorMes(entregas).map((f) => ({ bodega: bodega.nombre, ...f }))
  );
  const total = filas.reduce((t, f) => t + f.bs, 0);
  const totalKg = filas.reduce((t, f) => t + f.kilos, 0);
  return (
    <section className="tarjeta mt-8">
      <h2 className="text-lg font-black text-vino-900">Tarifa del servicio Vendimia</h2>
      <p className="text-sm text-stone-600">
        La bodega paga <b>{TARIFA_BS_POR_TONELADA} Bs por tonelada</b> de uva recibida (0,015 Bs/kg). Se acumula durante el mes y se cobra en
        una factura consolidada, sin cobros por cada entrega.
      </p>
      {filas.length === 0 ? (
        <p className="mt-3 rounded-xl bg-stone-50 px-3 py-3 text-stone-500">Aún no hay entregas registradas.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-stone-200 text-left text-stone-500">
                <th className="py-2 pr-2">Mes</th>
                <th className="py-2 pr-2">Bodega</th>
                <th className="py-2 pr-2 text-right">Entregas</th>
                <th className="py-2 pr-2 text-right">Toneladas</th>
                <th className="py-2 text-right">A facturar</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.bodega + f.mes} className="border-b border-stone-100">
                  <td className="py-2 pr-2 capitalize">{nombreMes(f.mes)}</td>
                  <td className="py-2 pr-2 font-semibold">{f.bodega}</td>
                  <td className="py-2 pr-2 text-right">{f.entregas}</td>
                  <td className="py-2 pr-2 text-right">{fmtNum(Math.round(f.kilos / 100) / 10)}</td>
                  <td className="py-2 text-right font-bold">{fmtBs(f.bs)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-black">
                <td className="pt-2" colSpan={3}>Total</td>
                <td className="pt-2 text-right">{fmtNum(Math.round(totalKg / 100) / 10)}</td>
                <td className="pt-2 text-right text-vino-800">{fmtBs(total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
