import { connection } from "next/server";
import { db, cargarCatalogos } from "@/lib/supabase";
import { errorJson, mensajeDb } from "@/lib/api";
import { requerir } from "@/lib/auth";
import { filtrarCatalogo, limpiarEvento } from "@/lib/validar";

/** GET: el dueño ve todos los eventos de su finca; el campesino, los últimos que él registró. */
export async function GET(req: Request) {
  await connection();
  const c = await requerir(req);
  if (c instanceof Response) return c;
  let q = db().from("eventos").select("*").eq("finca_id", c.finca.id);
  if (c.miembro.rol !== "dueno") q = q.eq("user_id", c.userId).limit(30);
  const { data, error } = await q.order("fecha", { ascending: false }).order("created_at", { ascending: false });
  if (error) return errorJson(mensajeDb(error), 500, error);
  return Response.json({ eventos: data });
}

/** POST: guarda eventos confirmados por el usuario. */
export async function POST(req: Request) {
  const c = await requerir(req);
  if (c instanceof Response) return c;
  let body: { eventos?: unknown[]; transcripcion?: string; client_id?: string; origen?: string };
  try {
    body = await req.json();
  } catch {
    return errorJson("Datos inválidos.", 400);
  }
  const lista = Array.isArray(body.eventos) ? body.eventos : [];
  if (lista.length === 0) return errorJson("No hay registros para guardar.", 400);

  try {
    const { parcelas, bodegas } = await cargarCatalogos(c.finca.id);
    const clientId = typeof body.client_id === "string" ? body.client_id.slice(0, 80) : null;
    const filas = lista.map((e, i) => ({
      ...filtrarCatalogo(limpiarEvento(e as Record<string, unknown>), parcelas, bodegas),
      finca_id: c.finca.id,
      user_id: c.userId,
      registrado_por: c.miembro.nombre ?? c.nombre,
      transcripcion: typeof body.transcripcion === "string" ? body.transcripcion : null,
      estado: "confirmado",
      origen: typeof body.origen === "string" ? body.origen.slice(0, 30) : null,
      client_id: clientId ? `${clientId}:${i}` : null,
    }));
    const { data, error } = clientId
      ? await db().from("eventos").upsert(filas, { onConflict: "client_id", ignoreDuplicates: true }).select("*")
      : await db().from("eventos").insert(filas).select("*");
    if (error) throw error;
    return Response.json({ eventos: data }, { status: 201 });
  } catch (e) {
    return errorJson(mensajeDb(e), 500, e);
  }
}
