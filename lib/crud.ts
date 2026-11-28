import { db } from "./supabase";
import { errorJson, mensajeDb } from "./api";
import { requerir } from "./auth";
import { aNumero } from "./cantidades";
import { esFecha } from "./validar";

type Tabla = "parcelas" | "bodegas";
const CAMPOS: Record<Tabla, string> = {
  parcelas: "id, nombre, hectareas, cajas_estimadas",
  bodegas: "id, nombre, fecha_entrega_acordada, cajas_comprometidas",
};

function limpiar(tabla: Tabla, b: Record<string, unknown>, parcial: boolean): Record<string, unknown> | string {
  const out: Record<string, unknown> = {};
  if (b.nombre !== undefined || !parcial) {
    const n = String(b.nombre ?? "").trim();
    if (n.length < 1) return "Escribe un nombre.";
    out.nombre = n.slice(0, 80);
  }
  if (tabla === "parcelas") {
    if (b.hectareas !== undefined) out.hectareas = aNumero(b.hectareas);
    if (b.cajas_estimadas !== undefined || !parcial) out.cajas_estimadas = aNumero(b.cajas_estimadas) ?? 0;
  } else {
    if (b.fecha_entrega_acordada !== undefined) out.fecha_entrega_acordada = esFecha(b.fecha_entrega_acordada) ? b.fecha_entrega_acordada : null;
    if (b.cajas_comprometidas !== undefined || !parcial) out.cajas_comprometidas = aNumero(b.cajas_comprometidas) ?? 0;
  }
  return out;
}

const duplicado = (e: unknown) => (e as { code?: string })?.code === "23505";

export async function crear(req: Request, tabla: Tabla) {
  const c = await requerir(req, "dueno");
  if (c instanceof Response) return c;
  const datos = limpiar(tabla, await req.json().catch(() => ({})), false);
  if (typeof datos === "string") return errorJson(datos, 400);
  const { data, error } = await db().from(tabla).insert({ ...datos, finca_id: c.finca.id }).select(CAMPOS[tabla]).single();
  if (error) return errorJson(duplicado(error) ? "Ya existe una con ese nombre." : mensajeDb(error), duplicado(error) ? 409 : 500, error);
  return Response.json({ item: data }, { status: 201 });
}

export async function editar(req: Request, tabla: Tabla, id: string) {
  const c = await requerir(req, "dueno");
  if (c instanceof Response) return c;
  const datos = limpiar(tabla, await req.json().catch(() => ({})), true);
  if (typeof datos === "string") return errorJson(datos, 400);
  const { data, error } = await db().from(tabla).update(datos).eq("id", id).eq("finca_id", c.finca.id).select(CAMPOS[tabla]).single();
  if (error) return errorJson(duplicado(error) ? "Ya existe una con ese nombre." : mensajeDb(error), duplicado(error) ? 409 : 500, error);
  return Response.json({ item: data });
}

export async function borrar(req: Request, tabla: Tabla, id: string) {
  const c = await requerir(req, "dueno");
  if (c instanceof Response) return c;
  const { error } = await db().from(tabla).delete().eq("id", id).eq("finca_id", c.finca.id);
  if (error) return errorJson(mensajeDb(error), 500, error);
  return Response.json({ ok: true });
}
