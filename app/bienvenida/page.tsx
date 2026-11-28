"use client";
import { useState } from "react";
import { useSesion } from "@/components/Sesion";
import { api } from "@/lib/supabaseBrowser";
import { IconoGrafico, IconoMic } from "@/components/Iconos";

type Paso = "elegir" | "dueno" | "campesino";

export default function Bienvenida() {
  const { yo, recargar, salir } = useSesion();
  const [paso, setPaso] = useState<Paso>("elegir");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const nombreGoogle = yo?.user.nombre ?? "";

  async function enviar(ruta: string, cuerpo: Record<string, string>) {
    setError(null);
    setEnviando(true);
    try {
      await api(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
      await recargar();
    } catch (e) {
      setError((e as Error).message);
      setEnviando(false);
    }
  }

  if (paso === "elegir") {
    return (
      <div className="text-center">
        <h1 className="text-3xl font-black text-vino-900">¡Hola{nombreGoogle ? `, ${nombreGoogle.split(" ")[0]}` : ""}!</h1>
        <p className="mt-2 text-lg text-stone-700">¿Cómo vas a usar Vendimia?</p>
        <button onClick={() => setPaso("dueno")} className="btn-verde mt-8 w-full flex-col py-5 text-xl">
          <span className="flex items-center gap-2"><IconoGrafico className="h-7 w-7" /> Soy dueño</span>
          <span className="text-sm font-semibold opacity-90">Creo mi finca, veo el dashboard y genero informes</span>
        </button>
        <button onClick={() => setPaso("campesino")} className="btn-primario mt-4 w-full flex-col py-5 text-xl">
          <span className="flex items-center gap-2"><IconoMic className="h-7 w-7" /> Soy campesino</span>
          <span className="text-sm font-semibold opacity-90">Me uno a una finca con su código y grabo lo que pasa</span>
        </button>
        <button onClick={salir} className="mt-8 text-sm font-semibold text-stone-500 underline">Usar otra cuenta de Google</button>
      </div>
    );
  }

  if (paso === "dueno") {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          enviar("/api/fincas", { nombre: String(f.get("nombre")), productor: String(f.get("productor")), clave: String(f.get("clave")) });
        }}
      >
        <button type="button" onClick={() => setPaso("elegir")} className="font-bold text-vino-700">← Volver</button>
        <h1 className="mt-3 text-3xl font-black text-vino-900">Crea tu finca</h1>
        <p className="mt-1 text-stone-600">Te daremos un <b>código</b>. Compártelo con tus campesinos junto con la <b>clave</b> que elijas aquí.</p>
        <div className="tarjeta mt-5 space-y-4">
          <label className="block">
            <span className="etiqueta">Nombre de la finca</span>
            <input name="nombre" required minLength={2} className="campo" placeholder="Ej.: Finca Donetson" />
          </label>
          <label className="block">
            <span className="etiqueta">Productor (aparece en el informe)</span>
            <input name="productor" required className="campo" defaultValue={nombreGoogle} />
          </label>
          <label className="block">
            <span className="etiqueta">Clave para los campesinos</span>
            <input name="clave" required minLength={4} className="campo" placeholder="Mínimo 4 caracteres, ej.: uva2026" autoComplete="off" />
          </label>
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl border-2 border-red-300 bg-red-50 px-4 py-3 font-semibold text-red-800">{error}</p>}
        <button disabled={enviando} className="btn-verde mt-5 w-full py-4 text-lg">{enviando ? "Creando…" : "Crear finca"}</button>
      </form>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        enviar("/api/fincas/unirse", { codigo: String(f.get("codigo")), clave: String(f.get("clave")), nombre: String(f.get("nombre")) });
      }}
    >
      <button type="button" onClick={() => setPaso("elegir")} className="font-bold text-vino-700">← Volver</button>
      <h1 className="mt-3 text-3xl font-black text-vino-900">Únete a una finca</h1>
      <p className="mt-1 text-stone-600">Pídele al dueño el <b>código</b> y la <b>clave</b> de la finca.</p>
      <div className="tarjeta mt-5 space-y-4">
        <label className="block">
          <span className="etiqueta">Código de la finca</span>
          <input name="codigo" required className="campo text-xl font-black uppercase tracking-widest" placeholder="UVA-XXXXX" autoCapitalize="characters" autoComplete="off" />
        </label>
        <label className="block">
          <span className="etiqueta">Clave</span>
          <input name="clave" required className="campo" autoComplete="off" />
        </label>
        <label className="block">
          <span className="etiqueta">Tu nombre (así te verá el dueño)</span>
          <input name="nombre" required className="campo" defaultValue={nombreGoogle} />
        </label>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border-2 border-red-300 bg-red-50 px-4 py-3 font-semibold text-red-800">{error}</p>}
      <button disabled={enviando} className="btn-primario mt-5 w-full py-4 text-lg">{enviando ? "Entrando…" : "Unirme"}</button>
    </form>
  );
}
