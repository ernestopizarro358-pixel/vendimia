"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { inicioDe, useSesion } from "./Sesion";
import { IconoDoc, IconoGrafico, IconoLista, IconoMic, IconoUva } from "./Iconos";
import { Cargando } from "./Estado";
import { APP_NAME } from "@/lib/config";
import { alCambiarCola, listarPendientes, sincronizar } from "@/lib/cola";

const IconoFinca = ({ className = "h-6 w-6" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
  </svg>
);

const ITEMS_DUENO = [
  { href: "/dashboard", label: "Dashboard", Icono: IconoGrafico },
  { href: "/grabar", label: "Grabar", Icono: IconoMic },
  { href: "/informes", label: "Informes", Icono: IconoDoc, extra: ["/informe/"] },
  { href: "/registros", label: "Registros", Icono: IconoLista },
  { href: "/finca", label: "Mi finca", Icono: IconoFinca },
];
const SOLO_DUENO = ["/dashboard", "/informes", "/informe/", "/registros", "/finca"];
const PUBLICAS = ["/entrar"];
/** Páginas legales: visibles siempre, con o sin sesión. Google las exige para publicar la app. */
const LEGALES = ["/privacidad", "/terminos"];

const activo = (p: string, it: (typeof ITEMS_DUENO)[number]) =>
  p === it.href || p.startsWith(it.href + "/") || (it.extra ?? []).some((x) => p.startsWith(x));

function useEnLinea() {
  const [enLinea, setEnLinea] = useState(true);
  useEffect(() => {
    const act = () => setEnLinea(navigator.onLine);
    act();
    window.addEventListener("online", act);
    window.addEventListener("offline", act);
    return () => {
      window.removeEventListener("online", act);
      window.removeEventListener("offline", act);
    };
  }, []);
  return enLinea;
}

/** Envía la cola de audios guardados sin señal: al abrir, al volver la señal y cada 30 s. */
function useSincronizacion(activa: boolean) {
  const [pendientes, setPendientes] = useState(0);
  useEffect(() => {
    if (!activa) return;
    const contar = () => listarPendientes().then((l) => setPendientes(l.length));
    const sync = () => sincronizar().then(contar).catch(() => {});
    contar();
    sync();
    const quitar = alCambiarCola(contar);
    window.addEventListener("online", sync);
    const t = setInterval(sync, 30000);
    return () => {
      quitar();
      window.removeEventListener("online", sync);
      clearInterval(t);
    };
  }, [activa]);
  return pendientes;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { estado, yo, esDueno, salir } = useSesion();
  const enLinea = useEnLinea();
  const pendientes = useSincronizacion(estado === "listo");

  // Service worker (modo sin conexión)
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  // A dónde debe ir cada usuario según su estado y rol
  const esLegal = LEGALES.includes(pathname);
  let destino: string | null = null;
  if (esLegal) destino = null;
  else if (estado === "anonimo" && !PUBLICAS.includes(pathname)) destino = "/entrar";
  else if (estado === "sin_finca" && pathname !== "/bienvenida") destino = "/bienvenida";
  else if (estado === "listo") {
    if (pathname === "/" || pathname === "/entrar" || pathname === "/bienvenida") destino = inicioDe(esDueno);
    else if (!esDueno && SOLO_DUENO.some((r) => pathname === r || pathname.startsWith(r.endsWith("/") ? r : r + "/")))
      destino = "/grabar";
  }
  useEffect(() => {
    if (destino) router.replace(destino);
  }, [destino, router]);

  const aviso = !enLinea ? (
    <div className="bg-amber-500 px-4 py-2 text-center text-sm font-bold text-amber-950 print:hidden">
      Sin señal · Puedes seguir grabando: se guarda en el teléfono y se envía solo cuando vuelva la señal.
      {pendientes > 0 && ` (${pendientes} esperando)`}
    </div>
  ) : pendientes > 0 ? (
    <div className="bg-sky-600 px-4 py-2 text-center text-sm font-bold text-white print:hidden">
      Enviando {pendientes} {pendientes === 1 ? "mensaje guardado" : "mensajes guardados"}…
    </div>
  ) : null;

  // Privacidad y términos: sin menú, sin sesión y sin esperar a cargarla
  if (esLegal) {
    return (
      <div className="min-h-dvh">
        <main className="mx-auto w-full max-w-xl px-4 py-8">{children}</main>
      </div>
    );
  }

  if (estado === "cargando" || destino) {
    return (
      <div className="min-h-dvh">
        {aviso}
        <Cargando texto="Abriendo Vendimia…" />
      </div>
    );
  }

  // Pantallas sin menú: entrar y bienvenida
  if (estado !== "listo") {
    return (
      <div className="min-h-dvh">
        {aviso}
        <main className="mx-auto w-full max-w-xl px-4 py-8">{children}</main>
      </div>
    );
  }

  const finca = yo?.finca;
  const usuario = (
    <div className="flex items-center gap-2">
      <div className="min-w-0 text-right leading-tight">
        <p className="truncate text-sm font-bold text-stone-800">{yo?.miembro?.nombre ?? yo?.user.nombre}</p>
        <p className="text-xs text-stone-500">{esDueno ? "Dueño" : "Campesino"}</p>
      </div>
      <button
        onClick={() => {
          if (confirm("¿Cerrar sesión en este teléfono?")) salir();
        }}
        className="rounded-lg border border-stone-300 px-2 py-1 text-xs font-bold text-stone-600"
      >
        Salir
      </button>
    </div>
  );

  // ---------- Campesino: solo grabar ----------
  if (!esDueno) {
    return (
      <div className="min-h-dvh">
        {aviso}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-stone-200 bg-white/95 px-4 py-2.5 backdrop-blur">
          <div className="flex min-w-0 items-center gap-1.5">
            <IconoUva />
            <div className="min-w-0 leading-tight">
              <p className="text-lg font-black text-vino-800">{APP_NAME}</p>
              <p className="truncate text-xs text-stone-500">{finca?.nombre}</p>
            </div>
          </div>
          {usuario}
        </header>
        <main className="mx-auto w-full max-w-xl px-4 pt-5 pb-10">{children}</main>
      </div>
    );
  }

  // ---------- Dueño: menú completo ----------
  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-stone-200 bg-white p-4 md:flex print:hidden">
        <Link href="/dashboard" className="mb-1 flex items-center gap-2 px-2">
          <IconoUva className="h-9 w-9" />
          <span className="text-2xl font-black tracking-tight text-vino-800">{APP_NAME}</span>
        </Link>
        <p className="mb-5 truncate px-2 text-sm text-stone-500">{finca?.nombre}</p>
        <nav className="flex flex-col gap-1">
          {ITEMS_DUENO.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-base font-semibold transition ${
                activo(pathname, it) ? "bg-vino-700 text-white" : "text-stone-700 hover:bg-vino-50"
              }`}
            >
              <it.Icono />
              {it.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t border-stone-200 pt-3">{usuario}</div>
      </aside>

      <div className="min-w-0 flex-1">
        {aviso}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-stone-200 bg-white/95 px-4 py-2.5 backdrop-blur md:hidden print:hidden">
          <div className="flex min-w-0 items-center gap-1.5">
            <IconoUva />
            <div className="min-w-0 leading-tight">
              <p className="text-lg font-black text-vino-800">{APP_NAME}</p>
              <p className="truncate text-xs text-stone-500">{finca?.nombre}</p>
            </div>
          </div>
          {usuario}
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 pt-4 pb-28 md:px-8 md:pt-8 md:pb-10 print:p-0">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
        {ITEMS_DUENO.map((it) => {
          const a = activo(pathname, it);
          return (
            <Link key={it.href} href={it.href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold ${a ? "text-vino-700" : "text-stone-500"}`}>
              <span className={`rounded-full px-3 py-1 ${a ? "bg-vino-100" : ""}`}>
                <it.Icono className="h-6 w-6" />
              </span>
              {it.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
