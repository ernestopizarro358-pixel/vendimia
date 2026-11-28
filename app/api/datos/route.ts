import { connection } from "next/server";
import { db } from "@/lib/supabase";
import { errorJson, mensajeDb } from "@/lib/api";

// Todo lo que necesitan el dashboard, los informes y los registros en una sola llamada.
export async function GET() {
  await connection(); // siempre en tiempo de petición, nunca prerenderizado
  try {
    const [p, b, e] = await Promise.all([
      db().from("parcelas").select("*").order("nombre"),
      db().from("bodegas").select("*").order("fecha_entrega_acordada"),
      db().from("eventos").select("*").order("fecha", { ascending: false }).order("created_at", { ascending: false }),
    ]);
    const err = p.error || b.error || e.error;
    if (err) throw err;
    return Response.json(
      { parcelas: p.data, bodegas: b.data, eventos: e.data },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return errorJson(mensajeDb(err), 500, err);
  }
}
