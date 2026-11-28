import { db } from "@/lib/supabase";
import { errorJson, mensajeDb } from "@/lib/api";
import { requerir } from "@/lib/auth";

/** POST: un campesino deja la finca. El dueño no puede salir (es quien la administra). */
export async function POST(req: Request) {
  const c = await requerir(req);
  if (c instanceof Response) return c;
  if (c.miembro.rol === "dueno") return errorJson("El dueño no puede salir de su propia finca.", 400);
  const { error } = await db().from("miembros").delete().eq("finca_id", c.finca.id).eq("user_id", c.userId);
  if (error) return errorJson(mensajeDb(error), 500, error);
  return Response.json({ ok: true });
}
