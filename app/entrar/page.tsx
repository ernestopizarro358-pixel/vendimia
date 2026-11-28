"use client";
import { useState } from "react";
import Link from "next/link";
import { useSesion } from "@/components/Sesion";
import { IconoUva } from "@/components/Iconos";
import { APP_NAME } from "@/lib/config";

export default function Entrar() {
  const { entrarConGoogle } = useSesion();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function entrar() {
    setError(null);
    if (!navigator.onLine) {
      setError("Necesitas señal para entrar la primera vez. Después la app funciona sin internet.");
      return;
    }
    setCargando(true);
    try {
      await entrarConGoogle();
    } catch (e) {
      setCargando(false);
      setError("No se pudo abrir Google: " + ((e as Error).message || "inténtalo de nuevo."));
    }
  }

  return (
    <div className="flex flex-col items-center pt-8 text-center">
      <IconoUva className="h-24 w-24" />
      <h1 className="mt-2 text-5xl font-black text-vino-900">{APP_NAME}</h1>
      <p className="mt-3 text-lg text-stone-700">Registra la cosecha con tu voz. Llega a la bodega con respaldo.</p>

      <button onClick={entrar} disabled={cargando} className="mt-10 flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-stone-300 bg-white px-5 py-4 text-lg font-bold text-stone-800 shadow-sm transition active:scale-[0.98] disabled:opacity-60">
        <svg viewBox="0 0 48 48" className="h-7 w-7" aria-hidden>
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
          <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
        </svg>
        {cargando ? "Abriendo Google…" : "Entrar con Google"}
      </button>

      {error && <p role="alert" className="mt-4 w-full rounded-xl border-2 border-red-300 bg-red-50 px-4 py-3 text-left font-semibold text-red-800">{error}</p>}

      <p className="mt-8 text-sm text-stone-500">
        Después de entrar eliges si eres <b>dueño</b> (creas tu finca) o <b>campesino</b> (te unes con el código que te da el dueño).
      </p>

      <p className="mt-6 text-xs text-stone-400">
        Al entrar aceptas los{" "}
        <Link href="/terminos" className="underline">
          términos
        </Link>{" "}
        y la{" "}
        <Link href="/privacidad" className="underline">
          política de privacidad
        </Link>
        .
      </p>
    </div>
  );
}
