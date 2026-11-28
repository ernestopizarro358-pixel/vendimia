"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// En el navegador, Supabase SOLO se usa para iniciar sesión con Google.
// Todos los datos pasan por las API routes del servidor.
let cliente: SupabaseClient | null = null;

export function supabaseAuth(): SupabaseClient {
  if (cliente) return cliente;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  cliente = createClient(url, key, {
    auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "vendimia-auth" },
  });
  return cliente;
}

export async function tokenActual(): Promise<string | null> {
  try {
    const { data } = await supabaseAuth().auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

export class ErrorApi extends Error {
  constructor(mensaje: string, public status: number, public sinConexion = false) {
    super(mensaje);
  }
}

/** fetch a nuestras API routes con el token de sesión. Lanza ErrorApi con mensajes en español. */
export async function api<T = unknown>(ruta: string, init: RequestInit = {}): Promise<T> {
  if (typeof navigator !== "undefined" && !navigator.onLine) throw new ErrorApi("Sin conexión a internet.", 0, true);
  const token = await tokenActual();
  const headers = new Headers(init.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);
  if (init.body && typeof init.body === "string") headers.set("content-type", "application/json");
  let r: Response;
  try {
    r = await fetch(ruta, { ...init, headers, cache: "no-store" });
  } catch {
    throw new ErrorApi("No se pudo conectar con el servidor. Revisa tu señal.", 0, true);
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ErrorApi(j.error || `Error ${r.status}`, r.status);
  return j as T;
}
