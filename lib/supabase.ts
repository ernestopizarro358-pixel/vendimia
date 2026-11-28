import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";

// Solo se usa desde API routes (servidor). El navegador nunca habla con Supabase.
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

export async function cargarCatalogos() {
  const [p, b] = await Promise.all([
    db().from("parcelas").select("*").order("nombre"),
    db().from("bodegas").select("*").order("fecha_entrega_acordada"),
  ]);
  if (p.error) throw p.error;
  if (b.error) throw b.error;
  return { parcelas: p.data ?? [], bodegas: b.data ?? [] };
}
