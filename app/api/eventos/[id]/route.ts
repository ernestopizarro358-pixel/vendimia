import { db } from "@/lib/supabase";
import { errorJson, mensajeDb } from "@/lib/api";
import { limpiarEvento } from "@/lib/validar";

export async function PATCH(req: Request, ctx: RouteContext<"/api/eventos/[id]">) {
  const { id } = await ctx.params;
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return errorJson("Datos inválidos.", 400);
  }
  const cambios: Record<string, unknown> = limpiarEvento(body);
  if (typeof body.transcripcion === "string") cambios.transcripcion = body.transcripcion;
  const { data, error } = await db().from("eventos").update(cambios).eq("id", id).select("*").single();
  if (error) return errorJson(mensajeDb(error), 500, error);
  return Response.json({ evento: data });
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/eventos/[id]">) {
  const { id } = await ctx.params;
  const { error } = await db().from("eventos").delete().eq("id", id);
  if (error) return errorJson(mensajeDb(error), 500, error);
  return Response.json({ ok: true });
}
