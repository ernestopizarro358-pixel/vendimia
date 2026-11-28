"use client";
import { useCallback, useEffect, useState } from "react";
import { api, ErrorApi } from "./supabaseBrowser";
import type { Datos } from "./types";

const CACHE = "vendimia-datos";

/** Carga los datos de la finca. Sin señal, usa la última copia guardada en el teléfono. */
export function useDatos() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [copiaDel, setCopiaDel] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const d = await api<Datos>("/api/datos");
      setDatos(d);
      setCopiaDel(null);
      try {
        localStorage.setItem(CACHE, JSON.stringify({ guardado: new Date().toISOString(), datos: d }));
      } catch {}
    } catch (e) {
      let cache: { guardado: string; datos: Datos } | null = null;
      try {
        cache = JSON.parse(localStorage.getItem(CACHE) || "null");
      } catch {}
      if (cache && (e as ErrorApi).sinConexion) {
        setDatos(cache.datos);
        setCopiaDel(cache.guardado);
      } else setError((e as Error).message || "No se pudieron cargar los datos.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    // Carga inicial desde la API al montar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    recargar();
    window.addEventListener("online", recargar);
    return () => window.removeEventListener("online", recargar);
  }, [recargar]);

  return { datos, error, cargando, recargar, copiaDel };
}

export function AvisoCopia({ fecha }: { fecha: string | null }) {
  if (!fecha) return null;
  const f = new Date(fecha).toLocaleString("es-BO", { dateStyle: "medium", timeStyle: "short" });
  return (
    <p className="mb-4 rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900 print:hidden">
      Sin señal: mostrando los datos guardados el {f}.
    </p>
  );
}
