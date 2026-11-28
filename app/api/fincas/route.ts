import { db } from "@/lib/supabase";
import { errorJson, mensajeDb } from "@/lib/api";
import { requerir, requerirSesion } from "@/lib/auth";
import { generarCodigo, hashClave } from "@/lib/clave";

const CAMPOS_FINCA = "id, nombre, productor, codigo, owner_id";

/** POST: el dueño crea su finca y recibe un código para compartir con los campesinos. */
export async function POST(req: Request) {
  const c = await requerirSesion(req);
  if (c instanceof Response) return c;
  if (c.miembro) return errorJson("Ya perteneces a una finca. Sal de ella antes de crear otra.", 409);

  const b = await req.json().catch(() => ({}));
  const nombre = String(b.nombre ?? "").trim();
  const productor = String(b.productor ?? "").trim() || c.nombre;
  const clave = String(b.clave ?? "").trim();
  if (nombre.length < 2) return errorJson("Escribe el nombre de la finca.", 400);
  if (clave.length < 4) return errorJson("La clave debe tener al menos 4 caracteres.", 400);

  try {
    let finca = null;
    for (let i = 0; i < 5 && !finca; i++) {
      const { data, error } = await db()
        .from("fincas")
        .insert({ nombre, productor, codigo: generarCodigo(), clave_hash: hashClave(clave), owner_id: c.userId })
        .select(CAMPOS_FINCA)
        .single();
      if (error && error.code !== "23505") throw error; // 23505 = código repetido, reintenta
      finca = data;
    }
    if (!finca) throw new Error("No se pudo generar un código único.");
    const { error: em } = await db()
      .from("miembros")
      .insert({ finca_id: finca.id, user_id: c.userId, rol: "dueno", nombre: productor, email: c.email });
    if (em) throw em;
    return Response.json({ finca }, { status: 201 });
  } catch (e) {
    return errorJson(mensajeDb(e), 500, e);
  }
}

/** PATCH: el dueño cambia nombre, productor o clave. */
export async function PATCH(req: Request) {
  const c = await requerir(req, "dueno");
  if (c instanceof Response) return c;
  const b = await req.json().catch(() => ({}));
  const cambios: Record<string, string> = {};
  if (typeof b.nombre === "string" && b.nombre.trim().length >= 2) cambios.nombre = b.nombre.trim();
  if (typeof b.productor === "string" && b.productor.trim()) cambios.productor = b.productor.trim();
  if (typeof b.clave === "string" && b.clave.trim()) {
    if (b.clave.trim().length < 4) return errorJson("La clave debe tener al menos 4 caracteres.", 400);
    cambios.clave_hash = hashClave(b.clave);
  }
  if (Object.keys(cambios).length === 0) return errorJson("No hay cambios.", 400);
  const { data, error } = await db().from("fincas").update(cambios).eq("id", c.finca.id).select(CAMPOS_FINCA).single();
  if (error) return errorJson(mensajeDb(error), 500, error);
  return Response.json({ finca: data });
}
