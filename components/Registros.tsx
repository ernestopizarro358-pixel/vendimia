"use client";
import { useState } from "react";
import { useDatos } from "@/lib/useDatos";
import { Cargando, ErrorCarga } from "./Estado";
import { ListaRegistros } from "./ListaRegistros";

export function Registros() {
  const { datos, error, cargando, recargar } = useDatos();
  const [reseteando, setReseteando] = useState(false);

  async function restablecer() {
    if (!confirm("¿Borrar TODOS los registros y volver a cargar los datos de ejemplo?")) return;
    setReseteando(true);
    try {
      const r = await fetch("/api/seed", { method: "POST" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) alert(j.error || "No se pudo restablecer.");
      recargar();
    } finally {
      setReseteando(false);
    }
  }

  if (cargando && !datos) return <Cargando />;
  if (error && !datos) return <ErrorCarga mensaje={error} reintentar={recargar} />;
  if (!datos) return null;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-black text-vino-900 md:text-3xl">Registros</h1>
      <p className="mb-4 text-stone-600">{datos.eventos.length} registros de campo. Puedes corregir o borrar cualquiera.</p>
      <ListaRegistros datos={datos} recargar={recargar} />
      <div className="mt-10 border-t border-stone-200 pt-4 text-center">
        <button onClick={restablecer} disabled={reseteando} className="text-sm font-semibold text-stone-500 underline">
          {reseteando ? "Restableciendo…" : "Restablecer datos de ejemplo (demo)"}
        </button>
      </div>
    </div>
  );
}
