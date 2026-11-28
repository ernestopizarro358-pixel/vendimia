import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";

// Solo se usa desde API routes (servidor), con la secret key.
// El navegador usa Supabase únicamente para iniciar sesión con Google.
let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (client) return client;
  const url = env("SUPABASE_URL");
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) {
    throw new Error("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en las variables de entorno.");
  }
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

export async function cargarCatalogos(fincaId: string) {
  const [p, b] = await Promise.all([
    db().from("parcelas").select("id, nombre, hectareas, cajas_estimadas").eq("finca_id", fincaId).order("nombre"),
    db().from("bodegas").select("id, nombre, fecha_entrega_acordada, cajas_comprometidas").eq("finca_id", fincaId).order("fecha_entrega_acordada"),
  ]);
  if (p.error) throw p.error;
  if (b.error) throw b.error;
  return { parcelas: p.data ?? [], bodegas: b.data ?? [] };
}
