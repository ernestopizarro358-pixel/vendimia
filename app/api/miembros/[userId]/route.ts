import { db } from "@/lib/supabase";
import { errorJson, mensajeDb } from "@/lib/api";
import { requerir } from "@/lib/auth";

/** DELETE: el dueño quita a un campesino de su finca. */
export async function DELETE(req: Request, ctx: RouteContext<"/api/miembros/[userId]">) {
  const c = await requerir(req, "dueno");
  if (c instanceof Response) return c;
  const { userId } = await ctx.params;
  if (userId === c.userId) return errorJson("No puedes quitarte a ti mismo.", 400);
  const { error } = await db().from("miembros").delete().eq("finca_id", c.finca.id).eq("user_id", userId).eq("rol", "campesino");
  if (error) return errorJson(mensajeDb(error), 500, error);
  return Response.json({ ok: true });
}
