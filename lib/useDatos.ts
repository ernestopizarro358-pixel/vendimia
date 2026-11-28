"use client";
import { useCallback, useEffect, useState } from "react";
import type { Datos } from "./types";

/** Carga parcelas, bodegas y eventos desde /api/datos. */
export function useDatos() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      if (typeof navigator !== "undefined" && !navigator.onLine) throw new Error("Sin conexión a internet.");
      const r = await fetch("/api/datos", { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "No se pudieron cargar los datos.");
      setDatos(j as Datos);
    } catch (e) {
      setError((e as Error).message || "No se pudieron cargar los datos.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    // Carga inicial desde la API al montar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    recargar();
  }, [recargar]);

  return { datos, error, cargando, recargar };
}
