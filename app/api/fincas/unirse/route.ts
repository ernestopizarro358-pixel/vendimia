import { db } from "@/lib/supabase";
import { errorJson, mensajeDb } from "@/lib/api";
import { requerirSesion } from "@/lib/auth";
import { normalizarCodigo, verificarClave } from "@/lib/clave";

/** POST: un campesino se une a una finca con el código y la clave que le dio el dueño. */
export async function POST(req: Request) {
  const c = await requerirSesion(req);
  if (c instanceof Response) return c;
  if (c.miembro) return errorJson("Ya perteneces a una finca.", 409);

  const b = await req.json().catch(() => ({}));
  const codigo = normalizarCodigo(String(b.codigo ?? ""));
  const clave = String(b.clave ?? "");
  const nombre = String(b.nombre ?? "").trim() || c.nombre;
  if (!codigo || !clave) return errorJson("Escribe el código de la finca y la clave.", 400);

  try {
    const { data: f, error } = await db()
      .from("fincas")
      .select("id, nombre, productor, codigo, owner_id, clave_hash")
      .eq("codigo", codigo)
      .maybeSingle();
    if (error) throw error;
    if (!f || !verificarClave(clave, f.clave_hash)) {
      return errorJson("Código o clave incorrectos. Pídele los datos al dueño de la finca.", 403);
    }
    const { error: em } = await db()
      .from("miembros")
      .insert({ finca_id: f.id, user_id: c.userId, rol: "campesino", nombre, email: c.email });
    if (em) throw em;
    const { clave_hash: _omit, ...finca } = f;
    void _omit;
    return Response.json({ finca }, { status: 201 });
  } catch (e) {
    return errorJson(mensajeDb(e), 500, e);
  }
}
