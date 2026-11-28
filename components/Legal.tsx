import Link from "next/link";
import { IconoUva } from "./Iconos";
import { APP_NAME } from "@/lib/config";

/** Marco común de las páginas legales: públicas, sin menú y sin sesión. */
export function PaginaLegal({
  titulo,
  actualizado,
  children,
}: {
  titulo: string;
  actualizado: string;
  children: React.ReactNode;
}) {
  return (
    <article className="pb-10">
      <Link href="/entrar" className="flex items-center gap-2">
        <IconoUva className="h-9 w-9" />
        <span className="text-2xl font-black tracking-tight text-vino-800">{APP_NAME}</span>
      </Link>

      <h1 className="mt-6 text-3xl font-black text-vino-900">{titulo}</h1>
      <p className="mt-1 text-sm text-stone-500">Actualizado el {actualizado}</p>

      <div className="mt-6 space-y-6 text-stone-700">{children}</div>

      <p className="mt-10 border-t border-stone-200 pt-5 text-sm text-stone-500">
        <Link href="/privacidad" className="font-semibold underline">
          Privacidad
        </Link>
        {" · "}
        <Link href="/terminos" className="font-semibold underline">
          Términos
        </Link>
        {" · "}
        <Link href="/entrar" className="font-semibold underline">
          Entrar
        </Link>
      </p>
    </article>
  );
}

export function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-bold text-vino-900">{titulo}</h2>
      <div className="mt-2 space-y-2 leading-relaxed">{children}</div>
    </section>
  );
}
