import { db, cargarCatalogos } from "@/lib/supabase";
import { errorJson, mensajeDb } from "@/lib/api";
import { requerir } from "@/lib/auth";
import { filtrarCatalogo, limpiarEvento } from "@/lib/validar";

/** PATCH: el dueño corrige o aprueba un registro. Con {estado:"confirmado"} solo, únicamente lo aprueba. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/eventos/[id]">) {
  const c = await requerir(req, "dueno");
  if (c instanceof Response) return c;
  const { id } = await ctx.params;
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return errorJson("Datos inválidos.", 400);
  }
  try {
    let cambios: Record<string, unknown>;
    if (Object.keys(body).length === 1 && body.estado === "confirmado") {
      cambios = { estado: "confirmado" };
    } else {
      const { parcelas, bodegas } = await cargarCatalogos(c.finca.id);
      cambios = { ...filtrarCatalogo(limpiarEvento(body), parcelas, bodegas), estado: "confirmado" };
      if (typeof body.transcripcion === "string") cambios.transcripcion = body.transcripcion;
    }
    const { data, error } = await db().from("eventos").update(cambios).eq("id", id).eq("finca_id", c.finca.id).select("*").single();
    if (error) throw error;
    return Response.json({ evento: data });
  } catch (e) {
    return errorJson(mensajeDb(e), 500, e);
  }
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/eventos/[id]">) {
  const c = await requerir(req, "dueno");
  if (c instanceof Response) return c;
  const { id } = await ctx.params;
  const { error } = await db().from("eventos").delete().eq("id", id).eq("finca_id", c.finca.id);
  if (error) return errorJson(mensajeDb(error), 500, error);
  return Response.json({ ok: true });
}
