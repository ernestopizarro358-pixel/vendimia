import { connection } from "next/server";
import { db } from "@/lib/supabase";
import { errorJson, mensajeDb } from "@/lib/api";
import { limpiarEvento } from "@/lib/validar";

export async function GET() {
  await connection();
  const { data, error } = await db()
    .from("eventos")
    .select("*")
    .order("fecha", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) return errorJson(mensajeDb(error), 500, error);
  return Response.json({ eventos: data });
}

export async function POST(req: Request) {
  let body: { eventos?: unknown[]; transcripcion?: string; registrado_por?: string };
  try {
    body = await req.json();
  } catch {
    return errorJson("Datos inválidos.", 400);
  }
  const lista = Array.isArray(body.eventos) ? body.eventos : [];
  if (lista.length === 0) return errorJson("No hay registros para guardar.", 400);

  const filas = lista.map((e) => ({
    ...limpiarEvento(e as Record<string, unknown>),
    transcripcion: typeof body.transcripcion === "string" ? body.transcripcion : null,
    registrado_por: typeof body.registrado_por === "string" ? body.registrado_por : "Campesino",
  }));

  try {
    const { data, error } = await db().from("eventos").insert(filas).select("*");
    if (error) throw error;
    return Response.json({ eventos: data }, { status: 201 });
  } catch (e) {
    return errorJson(mensajeDb(e), 500, e);
  }
}
