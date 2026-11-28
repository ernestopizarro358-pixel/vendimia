"use client";
import { AvisoCopia, useDatos } from "@/lib/useDatos";
import { Cargando, ErrorCarga } from "./Estado";
import { ListaRegistros } from "./ListaRegistros";

export function Registros() {
  const { datos, error, cargando, recargar, copiaDel } = useDatos();
  if (cargando && !datos) return <Cargando />;
  if (error && !datos) return <ErrorCarga mensaje={error} reintentar={recargar} />;
  if (!datos) return null;
  const porRevisar = datos.eventos.filter((e) => e.estado === "por_revisar").length;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-black text-vino-900 md:text-3xl">Registros</h1>
      <p className="mb-4 text-stone-600">
        {datos.eventos.length} registros de campo. Puedes corregir, aprobar o borrar cualquiera.
        {porRevisar > 0 && <b className="text-amber-800"> {porRevisar} por revisar.</b>}
      </p>
      <AvisoCopia fecha={copiaDel} />
      <ListaRegistros datos={datos} recargar={recargar} />
    </div>
  );
}
