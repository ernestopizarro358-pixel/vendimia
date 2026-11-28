"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, ErrorApi, supabaseAuth } from "@/lib/supabaseBrowser";
import type { Yo } from "@/lib/types";

export type EstadoSesion = "cargando" | "anonimo" | "sin_finca" | "listo";
const CACHE = "vendimia-yo";

interface Ctx {
  estado: EstadoSesion;
  yo: Yo | null;
  esDueno: boolean;
  recargar: () => Promise<void>;
  entrarConGoogle: () => Promise<void>;
  salir: () => Promise<void>;
}
const SesionCtx = createContext<Ctx>({
  estado: "cargando", yo: null, esDueno: false,
  recargar: async () => {}, entrarConGoogle: async () => {}, salir: async () => {},
});

const leerCache = (): Yo | null => {
  try {
    const t = localStorage.getItem(CACHE);
    return t ? (JSON.parse(t) as Yo) : null;
  } catch {
    return null;
  }
};
const guardarCache = (yo: Yo | null) => {
  try {
    if (yo) localStorage.setItem(CACHE, JSON.stringify(yo));
    else localStorage.removeItem(CACHE);
  } catch {}
};
const estadoDe = (yo: Yo | null): EstadoSesion => (!yo ? "anonimo" : yo.miembro && yo.finca ? "listo" : "sin_finca");

export function SesionProvider({ children }: { children: React.ReactNode }) {
  const [estado, setEstado] = useState<EstadoSesion>("cargando");
  const [yo, setYo] = useState<Yo | null>(null);

  const aplicar = useCallback((nuevo: Yo | null) => {
    setYo(nuevo);
    setEstado(estadoDe(nuevo));
    guardarCache(nuevo);
  }, []);

  const recargar = useCallback(async () => {
    let session = null;
    try {
      session = (await supabaseAuth().auth.getSession()).data.session;
    } catch {}
    const cache = leerCache();
    if (!session) {
      // Sin sesión: si estamos sin señal y había datos guardados, seguimos trabajando con ellos.
      if (cache && !navigator.onLine) {
        setYo(cache);
        setEstado(estadoDe(cache));
      } else aplicar(null);
      return;
    }
    try {
      aplicar(await api<Yo>("/api/yo"));
    } catch (e) {
      if (e instanceof ErrorApi && e.sinConexion && cache) {
        setYo(cache);
        setEstado(estadoDe(cache));
      } else if (e instanceof ErrorApi && e.status === 401) {
        aplicar(null);
      } else if (cache) {
        setYo(cache);
        setEstado(estadoDe(cache));
      } else aplicar(null);
    }
  }, [aplicar]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    // Arranque instantáneo con lo guardado en el teléfono (funciona sin señal).
    const cache = leerCache();
    if (cache) {
      setYo(cache);
      setEstado(estadoDe(cache));
    }
    recargar();
    let sb;
    try {
      sb = supabaseAuth();
    } catch {
      setEstado("anonimo");
      return;
    }
    const { data } = sb.auth.onAuthStateChange((evento) => {
      if (evento === "SIGNED_IN") recargar();
      if (evento === "SIGNED_OUT") aplicar(null);
    });
    return () => data.subscription.unsubscribe();
  }, [recargar, aplicar]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const entrarConGoogle = useCallback(async () => {
    const { error } = await supabaseAuth().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/entrar`, queryParams: { prompt: "select_account" } },
    });
    if (error) throw error;
  }, []);

  const salir = useCallback(async () => {
    try {
      await supabaseAuth().auth.signOut();
    } catch {}
    aplicar(null);
  }, [aplicar]);

  return (
    <SesionCtx.Provider value={{ estado, yo, esDueno: yo?.miembro?.rol === "dueno", recargar, entrarConGoogle, salir }}>
      {children}
    </SesionCtx.Provider>
  );
}

export const useSesion = () => useContext(SesionCtx);
export const inicioDe = (esDueno: boolean) => (esDueno ? "/dashboard" : "/grabar");
