export type TipoEvento = "cosecha" | "entrega" | "perdida" | "nota";
export type Causa = "granizo" | "helada" | "lluvia" | "plaga" | "otro";
export type RolMiembro = "dueno" | "campesino";

export interface Finca {
  id: string;
  nombre: string;
  productor: string;
  codigo: string;
  owner_id: string;
}

export interface Miembro {
  finca_id: string;
  user_id: string;
  rol: RolMiembro;
  nombre: string | null;
  email: string | null;
  created_at?: string;
}

export interface Parcela {
  id: string;
  nombre: string;
  hectareas: number | null;
  cajas_estimadas: number;
}

export interface Bodega {
  id: string;
  nombre: string;
  fecha_entrega_acordada: string | null;
  cajas_comprometidas: number;
}

export interface Evento {
  id: string;
  created_at: string;
  fecha: string;
  tipo: TipoEvento;
  parcela_id: string | null;
  bodega_id: string | null;
  cajas: number | null;
  kilos: number | null;
  causa: Causa | null;
  porcentaje_perdida: number | null;
  transcripcion: string | null;
  resumen: string | null;
  registrado_por: string | null;
  estado?: "confirmado" | "por_revisar";
  origen?: string | null;
}

/** Evento extraído por la IA, todavía sin guardar. */
export type EventoBorrador = Omit<Evento, "id" | "created_at" | "transcripcion" | "registrado_por" | "estado" | "origen">;

export interface Datos {
  finca?: Finca;
  miembros?: Miembro[];
  parcelas: Parcela[];
  bodegas: Bodega[];
  eventos: Evento[];
}

export interface Yo {
  user: { id: string; email: string | null; nombre: string };
  miembro: Miembro | null;
  finca: Finca | null;
}
