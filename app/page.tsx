"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { inicioDe, useRol } from "@/components/Rol";
import { IconoGrafico, IconoMic, IconoUva } from "@/components/Iconos";
import { APP_NAME } from "@/lib/config";

export default function Inicio() {
  const { rol, listo, elegirRol } = useRol();
  const router = useRouter();

  useEffect(() => {
    if (listo && rol) router.replace(inicioDe(rol));
  }, [listo, rol, router]);

  if (!listo || rol) return null;

  return (
    <div className="mx-auto flex max-w-md flex-col items-center pt-6 text-center">
      <IconoUva className="h-20 w-20" />
      <h1 className="mt-2 text-4xl font-black text-vino-900">{APP_NAME}</h1>
      <p className="mt-2 text-lg text-stone-700">Registra la cosecha con tu voz. Llega a la bodega con respaldo.</p>
      <p className="mt-8 font-bold text-stone-600">¿Quién eres?</p>
      <button onClick={() => elegirRol("Campesino")} className="btn-primario mt-3 w-full py-5 text-xl">
        <IconoMic className="h-7 w-7" /> Soy Campesino
      </button>
      <button onClick={() => elegirRol("Dueño")} className="btn-verde mt-3 w-full py-5 text-xl">
        <IconoGrafico className="h-7 w-7" /> Soy Dueño
      </button>
    </div>
  );
}
