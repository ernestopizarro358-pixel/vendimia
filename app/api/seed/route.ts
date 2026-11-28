import { db } from "@/lib/supabase";
import { errorJson, mensajeDb } from "@/lib/api";
import { requerir } from "@/lib/auth";
import { hoyLaPaz } from "@/lib/cantidades";
import { KG_POR_CAJA } from "@/lib/config";

function dia(offset: number) {
  const d = new Date(hoyLaPaz() + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

/** POST /api/seed — (solo dueño) borra los datos de SU finca y carga datos de ejemplo para la demo. */
export async function POST(req: Request) {
  const c = await requerir(req, "dueno");
  if (c instanceof Response) return c;
  const finca_id = c.finca.id;
  try {
    const sb = db();
    for (const t of ["eventos", "bodegas", "parcelas"]) {
      const { error } = await sb.from(t).delete().eq("finca_id", finca_id);
      if (error) throw error;
    }
    const { data: parcelas, error: ep } = await sb
      .from("parcelas")
      .insert([
        { finca_id, nombre: "Norte", hectareas: 2.5, cajas_estimadas: 500 },
        { finca_id, nombre: "Sur", hectareas: 2.4, cajas_estimadas: 480 },
        { finca_id, nombre: "Este", hectareas: 2.2, cajas_estimadas: 450 },
      ])
      .select("id, nombre");
    if (ep) throw ep;
    const { data: bodegas, error: eb } = await sb
      .from("bodegas")
      .insert([
        { finca_id, nombre: "Bodega El Valle", fecha_entrega_acordada: dia(5), cajas_comprometidas: 800 },
        { finca_id, nombre: "Bodega Los Andes", fecha_entrega_acordada: dia(12), cajas_comprometidas: 500 },
      ])
      .select("id, nombre");
    if (eb) throw eb;

    const P = (n: string) => parcelas!.find((p) => p.nombre === n)!.id as string;
    const B = (n: string) => bodegas!.find((b) => b.nombre === n)!.id as string;
    const ev = (
      d: number, tipo: string, cajas: number | null, transcripcion: string, resumen: string,
      extra: Record<string, unknown> = {}
    ) => ({
      finca_id, fecha: dia(d), tipo, cajas, kilos: cajas == null ? null : cajas * KG_POR_CAJA, transcripcion, resumen,
      registrado_por: "Juan (campesino)", parcela_id: null, bodega_id: null, causa: null, porcentaje_perdida: null,
      estado: "confirmado", origen: "ejemplo", ...extra,
    });

    const { error: ee } = await sb.from("eventos").insert([
      ev(-20, "cosecha", 110, "Hoy empezamos la vendimia en la parcela norte, sacamos 110 cajas de uva morada grande.", "Cosecha de 110 cajas en parcela Norte", { parcela_id: P("Norte") }),
      ev(-18, "cosecha", 95, "Seguimos en la norte, hoy fueron 95 cajas.", "Cosecha de 95 cajas en parcela Norte", { parcela_id: P("Norte") }),
      ev(-16, "cosecha", 80, "Arrancamos con la parcela este, 80 cajas, la uva está bien dulce.", "Cosecha de 80 cajas en parcela Este", { parcela_id: P("Este") }),
      ev(-14, "perdida", 240, "Anoche cayó una granizada fuerte, se perdió como la mitad de la parcela sur, los racimos quedaron reventados.", "Granizo: pérdida del 50% de la parcela Sur", { parcela_id: P("Sur"), causa: "granizo", porcentaje_perdida: 50 }),
      ev(-13, "nota", null, "Pasamos por la sur a limpiar lo que dejó el granizo, hay que cosechar rápido lo que quedó sano.", "Limpieza de la parcela Sur tras el granizo", { parcela_id: P("Sur") }),
      ev(-11, "cosecha", 70, "Sacamos 70 cajas de lo que se salvó en la parcela sur.", "Cosecha de 70 cajas en parcela Sur", { parcela_id: P("Sur") }),
      ev(-10, "entrega", 150, "Llevamos 150 cajas a la Bodega El Valle, las recibieron sin problema.", "Entrega de 150 cajas a Bodega El Valle", { bodega_id: B("Bodega El Valle") }),
      ev(-7, "cosecha", 120, "En la parcela este cosechamos 120 cajas.", "Cosecha de 120 cajas en parcela Este", { parcela_id: P("Este") }),
      ev(-5, "cosecha", 100, "Hoy cien cajas en la norte.", "Cosecha de 100 cajas en parcela Norte", { parcela_id: P("Norte") }),
      ev(-3, "entrega", 120, "Entregamos 120 cajas a la Bodega Los Andes.", "Entrega de 120 cajas a Bodega Los Andes", { bodega_id: B("Bodega Los Andes") }),
      ev(-2, "perdida", 20, "Con la lluvia de ayer se pudrieron unas 20 cajas en la parcela este.", "Lluvia: 20 cajas perdidas en parcela Este", { parcela_id: P("Este"), causa: "lluvia" }),
    ]);
    if (ee) throw ee;
    return Response.json({ ok: true });
  } catch (e) {
    return errorJson(mensajeDb(e), 500, e);
  }
}
