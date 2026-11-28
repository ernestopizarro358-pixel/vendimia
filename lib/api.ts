// Utilidades compartidas por las API routes.
export function errorJson(mensaje: string, status = 500, detalle?: unknown) {
  if (detalle) console.error("[api]", mensaje, detalle);
  return Response.json({ error: mensaje }, { status });
}

/** Mensaje amigable para errores de Supabase. */
export function mensajeDb(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? "";
  if (msg.includes("SUPABASE")) return "El servidor no tiene configurada la base de datos (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).";
  if (/fetch failed|ENOTFOUND|ECONNREFUSED/i.test(msg)) return "No se pudo conectar con la base de datos. Revisa la conexión.";
  if (/permission denied|row-level security|Invalid API key|JWT/i.test(msg)) return "La base de datos rechazó el acceso: revisa SUPABASE_SERVICE_ROLE_KEY (debe ser la secret key).";
  return "Error en la base de datos: " + msg;
}
