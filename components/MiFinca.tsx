"use client";
import { useState } from "react";
import { AvisoCopia, useDatos } from "@/lib/useDatos";
import { api } from "@/lib/supabaseBrowser";
import { diasHasta, fmtFecha, fmtNum, textoDias } from "@/lib/formato";
import type { Bodega, Parcela } from "@/lib/types";
import { useSesion } from "./Sesion";
import { Cargando, ErrorCarga } from "./Estado";

function Seccion({ titulo, sub, children }: { titulo: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="tarjeta">
      <h2 className="text-lg font-black text-vino-900">{titulo}</h2>
      {sub && <p className="mb-3 text-sm text-stone-600">{sub}</p>}
      {children}
    </section>
  );
}

const Error = ({ m }: { m: string | null }) =>
  m ? <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{m}</p> : null;

export function MiFinca() {
  const { datos, error, cargando, recargar, copiaDel } = useDatos();
  const { recargar: recargarSesion } = useSesion();
  if (cargando && !datos) return <Cargando />;
  if (error && !datos) return <ErrorCarga mensaje={error} reintentar={recargar} />;
  if (!datos?.finca) return null;
  const finca = datos.finca;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-black text-vino-900 md:text-3xl">Mi finca</h1>
        <p className="text-stone-600">Configura tu finca, tus bodegas y parcelas, y comparte el acceso con tus campesinos.</p>
      </div>
      <AvisoCopia fecha={copiaDel} />
      <CodigoAcceso codigo={finca.codigo} nombre={finca.nombre} />
      <Bodegas bodegas={datos.bodegas} recargar={recargar} />
      <Parcelas parcelas={datos.parcelas} recargar={recargar} />
      <Miembros datos={datos} recargar={recargar} />
      <DatosFinca nombre={finca.nombre} productor={finca.productor} alGuardar={() => { recargar(); recargarSesion(); }} />
      <DatosEjemplo recargar={recargar} />
    </div>
  );
}

function CodigoAcceso({ codigo, nombre }: { codigo: string; nombre: string }) {
  const [copiado, setCopiado] = useState(false);
  const mensaje = `Únete a la finca "${nombre}" en Vendimia: abre ${typeof window !== "undefined" ? window.location.origin : ""}, entra con Google, elige "Soy campesino" y escribe el código ${codigo} y la clave que te doy.`;
  return (
    <section className="rounded-2xl bg-vino-800 p-5 text-white shadow">
      <p className="text-sm font-bold uppercase tracking-wide text-vino-200">Código para tus campesinos</p>
      <p className="mt-1 font-mono text-4xl font-black tracking-widest">{codigo}</p>
      <p className="mt-1 text-sm text-vino-100">Compártelo junto con la clave de la finca. Cada campesino se une una sola vez.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          className="rounded-xl bg-white px-3 py-2.5 font-bold text-vino-800"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(mensaje);
              setCopiado(true);
              setTimeout(() => setCopiado(false), 2000);
            } catch {}
          }}
        >
          {copiado ? "¡Copiado!" : "Copiar invitación"}
        </button>
        <a className="rounded-xl bg-[#25D366] px-3 py-2.5 text-center font-bold text-white" href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noreferrer">
          Enviar por WhatsApp
        </a>
      </div>
    </section>
  );
}

/** Lista editable genérica para bodegas y parcelas. */
function ListaEditable<T extends { id: string; nombre: string }>({
  items, ruta, vacio, campos, resumen, recargar, nombreItem,
}: {
  items: T[];
  ruta: string;
  vacio: string;
  nombreItem: string;
  campos: { k: string; l: string; tipo: "text" | "number" | "date"; ph?: string }[];
  resumen: (x: T) => React.ReactNode;
  recargar: () => void;
}) {
  const [editando, setEditando] = useState<string | null>(null); // id o "nuevo"
  const [form, setForm] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abrir = (x?: T) => {
    setError(null);
    setEditando(x?.id ?? "nuevo");
    const f: Record<string, string> = {};
    for (const c of campos) f[c.k] = x ? String((x as Record<string, unknown>)[c.k] ?? "") : "";
    setForm(f);
  };

  async function guardar() {
    setOcupado(true);
    setError(null);
    try {
      const body = JSON.stringify(form);
      if (editando === "nuevo") await api(ruta, { method: "POST", body });
      else await api(`${ruta}/${editando}`, { method: "PATCH", body });
      setEditando(null);
      recargar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  async function borrar(x: T) {
    if (!confirm(`¿Borrar ${nombreItem} "${x.nombre}"? Los registros que la mencionan se conservan, pero quedan sin ${nombreItem}.`)) return;
    try {
      await api(`${ruta}/${x.id}`, { method: "DELETE" });
      recargar();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const formulario = (
    <div className="space-y-3 rounded-xl border-2 border-vino-200 bg-vino-50 p-3">
      <div className="grid gap-3 sm:grid-cols-3">
        {campos.map((c) => (
          <label key={c.k} className={c.k === "nombre" ? "sm:col-span-3" : ""}>
            <span className="etiqueta">{c.l}</span>
            <input
              type={c.tipo}
              inputMode={c.tipo === "number" ? "decimal" : undefined}
              className="campo"
              placeholder={c.ph}
              value={form[c.k] ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, [c.k]: e.target.value }))}
            />
          </label>
        ))}
      </div>
      <Error m={error} />
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-borde py-2" onClick={() => setEditando(null)} disabled={ocupado}>Cancelar</button>
        <button className="btn-verde py-2" onClick={guardar} disabled={ocupado || !form.nombre?.trim()}>{ocupado ? "Guardando…" : "Guardar"}</button>
      </div>
    </div>
  );

  return (
    <div className="space-y-2">
      {items.length === 0 && editando !== "nuevo" && <p className="rounded-xl bg-stone-50 px-3 py-3 text-stone-500">{vacio}</p>}
      {items.map((x) =>
        editando === x.id ? (
          <div key={x.id}>{formulario}</div>
        ) : (
          <div key={x.id} className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 px-3 py-2.5">
            <div className="min-w-0">
              <p className="font-bold">{x.nombre}</p>
              <p className="text-sm text-stone-600">{resumen(x)}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              <button className="rounded-lg px-2 py-1 text-sm font-bold text-vino-700 hover:bg-vino-50" onClick={() => abrir(x)}>Editar</button>
              <button className="rounded-lg px-2 py-1 text-sm font-bold text-red-700 hover:bg-red-50" onClick={() => borrar(x)}>Borrar</button>
            </div>
          </div>
        )
      )}
      {editando === "nuevo" ? formulario : (
        <button className="btn-borde w-full border-dashed py-2.5" onClick={() => abrir()}>+ Agregar {nombreItem}</button>
      )}
      {editando === null && <Error m={error} />}
    </div>
  );
}

function Bodegas({ bodegas, recargar }: { bodegas: Bodega[]; recargar: () => void }) {
  return (
    <Seccion titulo="Bodegas con las que trabajas" sub="Para cada bodega se genera su propio informe de entrega.">
      <ListaEditable
        items={bodegas}
        ruta="/api/bodegas"
        nombreItem="bodega"
        vacio="Todavía no agregaste bodegas."
        recargar={recargar}
        campos={[
          { k: "nombre", l: "Nombre de la bodega", tipo: "text", ph: "Ej.: Bodega El Valle" },
          { k: "fecha_entrega_acordada", l: "Fecha de entrega acordada", tipo: "date" },
          { k: "cajas_comprometidas", l: "Cajas comprometidas", tipo: "number", ph: "Ej.: 800" },
        ]}
        resumen={(b) => (
          <>
            {fmtNum(Number(b.cajas_comprometidas))} cajas · entrega {fmtFecha(b.fecha_entrega_acordada)} ({textoDias(diasHasta(b.fecha_entrega_acordada))})
          </>
        )}
      />
    </Seccion>
  );
}

function Parcelas({ parcelas, recargar }: { parcelas: Parcela[]; recargar: () => void }) {
  return (
    <Seccion titulo="Parcelas" sub="La IA reconoce estos nombres en los audios. Las cajas estimadas sirven para calcular pérdidas por porcentaje.">
      <ListaEditable
        items={parcelas}
        ruta="/api/parcelas"
        nombreItem="parcela"
        vacio="Todavía no agregaste parcelas."
        recargar={recargar}
        campos={[
          { k: "nombre", l: "Nombre de la parcela", tipo: "text", ph: "Ej.: Norte" },
          { k: "cajas_estimadas", l: "Cajas estimadas", tipo: "number", ph: "Ej.: 500" },
          { k: "hectareas", l: "Hectáreas", tipo: "number", ph: "Ej.: 2.5" },
        ]}
        resumen={(p) => (
          <>
            {fmtNum(Number(p.cajas_estimadas))} cajas estimadas{p.hectareas != null ? ` · ${fmtNum(Number(p.hectareas))} ha` : ""}
          </>
        )}
      />
    </Seccion>
  );
}

function Miembros({ datos, recargar }: { datos: NonNullable<ReturnType<typeof useDatos>["datos"]>; recargar: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const miembros = datos.miembros ?? [];
  const campesinos = miembros.filter((m) => m.rol === "campesino");
  const registros = (uid: string, nombre: string | null) =>
    datos.eventos.filter((e) => (e as { user_id?: string }).user_id === uid || (!!nombre && e.registrado_por === nombre)).length;
  return (
    <Seccion titulo={`Campesinos (${campesinos.length})`} sub="Personas que se unieron con tu código. Solo pueden grabar; no ven el dashboard ni los informes.">
      {campesinos.length === 0 ? (
        <p className="rounded-xl bg-stone-50 px-3 py-3 text-stone-500">Aún nadie se unió. Comparte el código de arriba.</p>
      ) : (
        <ul className="space-y-2">
          {campesinos.map((m) => (
            <li key={m.user_id} className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 px-3 py-2.5">
              <div className="min-w-0">
                <p className="font-bold">{m.nombre ?? "Sin nombre"}</p>
                <p className="truncate text-sm text-stone-600">{m.email} · {registros(m.user_id, m.nombre)} registros</p>
              </div>
              <button
                className="shrink-0 rounded-lg px-2 py-1 text-sm font-bold text-red-700 hover:bg-red-50"
                onClick={async () => {
                  if (!confirm(`¿Quitar a ${m.nombre ?? m.email} de la finca? Sus registros se conservan.`)) return;
                  try {
                    await api(`/api/miembros/${m.user_id}`, { method: "DELETE" });
                    recargar();
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
      <Error m={error} />
    </Seccion>
  );
}

function DatosFinca({ nombre, productor, alGuardar }: { nombre: string; productor: string; alGuardar: () => void }) {
  const [ok, setOk] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <Seccion titulo="Datos de la finca" sub="Aparecen en el encabezado de los informes.">
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setOk(null);
          setError(null);
          const f = new FormData(e.currentTarget);
          const body: Record<string, string> = { nombre: String(f.get("nombre")), productor: String(f.get("productor")) };
          const clave = String(f.get("clave") ?? "").trim();
          if (clave) body.clave = clave;
          try {
            await api("/api/fincas", { method: "PATCH", body: JSON.stringify(body) });
            setOk(clave ? "Guardado. La nueva clave ya funciona (los campesinos que ya se unieron no se ven afectados)." : "Guardado.");
            (e.target as HTMLFormElement).querySelector<HTMLInputElement>("input[name=clave]")!.value = "";
            alGuardar();
          } catch (err) {
            setError((err as Error).message);
          }
        }}
      >
        <label className="block">
          <span className="etiqueta">Nombre de la finca</span>
          <input name="nombre" className="campo" defaultValue={nombre} required />
        </label>
        <label className="block">
          <span className="etiqueta">Productor</span>
          <input name="productor" className="campo" defaultValue={productor} required />
        </label>
        <label className="block">
          <span className="etiqueta">Nueva clave para campesinos (opcional)</span>
          <input name="clave" className="campo" placeholder="Déjalo vacío para no cambiarla" autoComplete="off" minLength={4} />
        </label>
        {ok && <p className="rounded-lg bg-hoja-50 px-3 py-2 text-sm font-semibold text-hoja-800">{ok}</p>}
        <Error m={error} />
        <button className="btn-primario w-full">Guardar cambios</button>
      </form>
    </Seccion>
  );
}

function DatosEjemplo({ recargar }: { recargar: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  return (
    <section className="rounded-2xl border-2 border-dashed border-stone-300 p-4 text-center">
      <p className="text-sm text-stone-600">¿Vas a mostrar la app? Carga 3 parcelas, 2 bodegas y 3 semanas de registros de ejemplo.</p>
      <button
        disabled={ocupado}
        className="mt-2 text-sm font-bold text-vino-700 underline"
        onClick={async () => {
          if (!confirm("Esto BORRA todos los registros, parcelas y bodegas de tu finca y carga datos de ejemplo. ¿Continuar?")) return;
          setOcupado(true);
          try {
            await api("/api/seed", { method: "POST" });
            recargar();
          } catch (e) {
            alert((e as Error).message);
          } finally {
            setOcupado(false);
          }
        }}
      >
        {ocupado ? "Cargando…" : "Cargar datos de ejemplo"}
      </button>
    </section>
  );
}
