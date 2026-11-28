import { db } from "./supabase";
import { errorJson } from "./api";
import type { Finca, Miembro } from "./types";

export interface Ctx {
  userId: string;
  email: string | null;
  nombre: string;
  miembro: Miembro | null;
  finca: Finca | null;
}
export type CtxFinca = Ctx & { miembro: Miembro; finca: Finca };

/** Valida el token de Supabase Auth (Authorization: Bearer) y carga la finca del usuario. */
export async function contexto(req: Request): Promise<Ctx | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  const { data, error } = await db().auth.getUser(token);
  if (error || !data.user) return null;
  const u = data.user;
  const meta = (u.user_metadata ?? {}) as Record<string, string>;
  const nombre = meta.full_name || meta.name || u.email?.split("@")[0] || "Usuario";

  const { data: m, error: em } = await db()
    .from("miembros")
    .select("finca_id, user_id, rol, nombre, email, fincas(id, nombre, productor, codigo, owner_id)")
    .eq("user_id", u.id)
    .maybeSingle();
  if (em) throw em;
  const finca = (m?.fincas ?? null) as unknown as Finca | null;
  const miembro = m ? ({ finca_id: m.finca_id, user_id: m.user_id, rol: m.rol, nombre: m.nombre, email: m.email } as Miembro) : null;
  return { userId: u.id, email: u.email ?? null, nombre, miembro, finca };
}

/** Exige sesión y pertenecer a una finca (y opcionalmente ser dueño). Devuelve Response si no cumple. */
export async function requerir(req: Request, rol?: "dueno"): Promise<CtxFinca | Response> {
  let c: Ctx | null;
  try {
    c = await contexto(req);
  } catch (e) {
    return errorJson("No se pudo verificar la sesión.", 500, e);
  }
  if (!c) return errorJson("Tu sesión expiró. Vuelve a entrar con Google.", 401);
  if (!c.miembro || !c.finca) return errorJson("Todavía no perteneces a ninguna finca.", 403);
  if (rol === "dueno" && c.miembro.rol !== "dueno") return errorJson("Solo el dueño de la finca puede hacer esto.", 403);
  return c as CtxFinca;
}

export async function requerirSesion(req: Request): Promise<Ctx | Response> {
  try {
    const c = await contexto(req);
    return c ?? errorJson("Tu sesión expiró. Vuelve a entrar con Google.", 401);
  } catch (e) {
    return errorJson("No se pudo verificar la sesión.", 500, e);
  }
}
