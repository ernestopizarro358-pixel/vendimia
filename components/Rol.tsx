"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ROL_STORAGE_KEY, type Rol } from "@/lib/config";

export const inicioDe = (rol: Rol) => (rol === "Dueño" ? "/dashboard" : "/grabar");

interface Ctx {
  rol: Rol | null;
  listo: boolean;
  elegirRol: (r: Rol) => void;
}
const RolCtx = createContext<Ctx>({ rol: null, listo: false, elegirRol: () => {} });

export function RolProvider({ children }: { children: React.ReactNode }) {
  const [rol, setRol] = useState<Rol | null>(null);
  const [listo, setListo] = useState(false);
  const router = useRouter();

  // Lee el rol guardado al montar (localStorage no existe en el servidor).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const r = localStorage.getItem(ROL_STORAGE_KEY);
      if (r === "Campesino" || r === "Dueño") setRol(r);
    } catch {}
    setListo(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const elegirRol = useCallback(
    (r: Rol) => {
      setRol(r);
      try {
        localStorage.setItem(ROL_STORAGE_KEY, r);
      } catch {}
      router.push(inicioDe(r));
    },
    [router]
  );

  return <RolCtx.Provider value={{ rol, listo, elegirRol }}>{children}</RolCtx.Provider>;
}

export const useRol = () => useContext(RolCtx);

export function SelectorRol({ compacto = false }: { compacto?: boolean }) {
  const { rol, elegirRol } = useRol();
  return (
    <div className={`flex rounded-xl bg-stone-100 p-1 ${compacto ? "text-sm" : "text-base"}`} role="group" aria-label="Elegir vista">
      {(["Campesino", "Dueño"] as Rol[]).map((r) => (
        <button
          key={r}
          onClick={() => elegirRol(r)}
          className={`flex-1 rounded-lg px-3 py-1.5 font-bold transition ${
            rol === r ? "bg-vino-700 text-white shadow" : "text-stone-600 hover:text-stone-900"
          }`}
          aria-pressed={rol === r}
        >
          {r}
        </button>
      ))}
    </div>
  );
}
