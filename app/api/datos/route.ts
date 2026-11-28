import { connection } from "next/server";
import { db } from "@/lib/supabase";
import { errorJson, mensajeDb } from "@/lib/api";
import { requerir } from "@/lib/auth";

// Todo lo que necesitan el dashboard, los informes, los registros y la config (solo dueño).
export async function GET(req: Request) {
  await connection();
  const c = await requerir(req, "dueno");
  if (c instanceof Response) return c;
  const f = c.finca.id;
  try {
    const [p, b, e, m] = await Promise.all([
      db().from("parcelas").select("id, nombre, hectareas, cajas_estimadas").eq("finca_id", f).order("nombre"),
      db().from("bodegas").select("id, nombre, fecha_entrega_acordada, cajas_comprometidas").eq("finca_id", f).order("fecha_entrega_acordada"),
      db().from("eventos").select("*").eq("finca_id", f).order("fecha", { ascending: false }).order("created_at", { ascending: false }),
      db().from("miembros").select("finca_id, user_id, rol, nombre, email, created_at").eq("finca_id", f).order("created_at"),
    ]);
    const err = p.error || b.error || e.error || m.error;
    if (err) throw err;
    return Response.json(
      { finca: c.finca, miembros: m.data, parcelas: p.data, bodegas: b.data, eventos: e.data },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return errorJson(mensajeDb(err), 500, err);
  }
}
