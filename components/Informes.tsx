"use client";
import Link from "next/link";
import { useDatos } from "@/lib/useDatos";
import { calcularStats } from "@/lib/stats";
import { diasHasta, fmtFecha, fmtNum, textoDias } from "@/lib/formato";
import { Cargando, ErrorCarga } from "./Estado";
import { IconoDoc } from "./Iconos";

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
    </div>
  );
}
