"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconoDoc, IconoGrafico, IconoLista, IconoMic, IconoUva } from "./Iconos";
import { SelectorRol } from "./Rol";
import { APP_NAME } from "@/lib/config";

const ITEMS = [
  { href: "/grabar", label: "Grabar", Icono: IconoMic },
  { href: "/dashboard", label: "Dashboard", Icono: IconoGrafico },
  { href: "/informes", label: "Informes", Icono: IconoDoc, match: ["/informes", "/informe/"] },
  { href: "/registros", label: "Registros", Icono: IconoLista },
];

function activo(pathname: string, item: (typeof ITEMS)[number]) {
  const prefijos = item.match ?? [item.href];
  return prefijos.some((p) => pathname === p || pathname.startsWith(p.endsWith("/") ? p : p + "/"));
}

export function NavegacionVista({ pathname }: { pathname: string }) {
  return (
    <>
      {/* Lateral (desktop) */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-stone-200 bg-white p-4 md:flex print:hidden">
        <Link href="/" className="mb-6 flex items-center gap-2 px-2">
          <IconoUva className="h-9 w-9" />
          <span className="text-2xl font-black tracking-tight text-vino-800">{APP_NAME}</span>
        </Link>
        <nav className="flex flex-col gap-1">
          {ITEMS.map((it) => {
            const a = activo(pathname, it);
            return (
              <Link
                key={it.href}
                href={it.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-base font-semibold transition ${
                  a ? "bg-vino-700 text-white" : "text-stone-700 hover:bg-vino-50"
                }`}
              >
                <it.Icono />
                {it.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto">
          <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-stone-500">Vista</p>
          <SelectorRol compacto />
        </div>
      </aside>

      {/* Inferior (móvil) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
        {ITEMS.map((it) => {
          const a = activo(pathname, it);
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-bold ${a ? "text-vino-700" : "text-stone-500"}`}
            >
              <span className={`rounded-full px-4 py-1 ${a ? "bg-vino-100" : ""}`}>
                <it.Icono className="h-6 w-6" />
              </span>
              {it.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

export function Navegacion() {
  const pathname = usePathname();
  return <NavegacionVista pathname={pathname} />;
}
