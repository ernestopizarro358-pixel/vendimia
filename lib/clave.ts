import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hashClave(clave: string): string {
  const sal = randomBytes(16).toString("hex");
  const h = scryptSync(clave.trim(), sal, 32).toString("hex");
  return `scrypt$${sal}$${h}`;
}

export function verificarClave(clave: string, guardado: string): boolean {
  const [alg, sal, h] = guardado.split("$");
  if (alg !== "scrypt" || !sal || !h) return false;
  const calc = scryptSync(clave.trim(), sal, 32);
  const esperado = Buffer.from(h, "hex");
  return esperado.length === calc.length && timingSafeEqual(calc, esperado);
}

// Sin letras confusas (0/O, 1/I/L) para dictarlo en voz alta en el campo.
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function generarCodigo(): string {
  const b = randomBytes(5);
  return "UVA-" + [...b].map((x) => ALFABETO[x % ALFABETO.length]).join("");
}

export const normalizarCodigo = (c: string) => c.toUpperCase().replace(/\s+/g, "").replace(/^UVA(?!-)/, "UVA-");
