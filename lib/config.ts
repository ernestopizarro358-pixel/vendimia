// Configuración general de la app. Cambia aquí el nombre del productor o de la finca.
export const APP_NAME = "Vendimia";
export const KG_POR_CAJA = 28;
export const PRODUCTOR = "Donetson";
export const FINCA = "Finca Donetson — Valle de Tarija";

/** Correo público de contacto: aparece en /privacidad, /terminos y en la pantalla de Google. */
export const CONTACTO = "ernestopizarro358@gmail.com";

export const TIPOS = ["cosecha", "entrega", "perdida", "nota"] as const;
export const CAUSAS = ["granizo", "helada", "lluvia", "plaga", "otro"] as const;

export const TIPO_LABEL: Record<string, string> = {
  cosecha: "Cosecha",
  entrega: "Entrega",
  perdida: "Pérdida",
  nota: "Nota",
};

export const CAUSA_LABEL: Record<string, string> = {
  granizo: "Granizo",
  helada: "Helada",
  lluvia: "Lluvia",
  plaga: "Plaga",
  otro: "Otro",
};

export const ROLES = ["Campesino", "Dueño"] as const;
export type Rol = (typeof ROLES)[number];
export const ROL_STORAGE_KEY = "vendimia-rol";
