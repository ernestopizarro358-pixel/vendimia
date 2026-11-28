/** Lee una variable de entorno quitando BOM y espacios (evita errores al pegarlas desde otras herramientas). */
export function env(nombre: string): string | undefined {
  const v = process.env[nombre];
  if (v == null) return undefined;
  const limpio = v.replace(/^﻿/, "").trim();
  return limpio || undefined;
}
