export type TipoEvento = "cosecha" | "entrega" | "perdida" | "nota";
export type Causa = "granizo" | "helada" | "lluvia" | "plaga" | "otro";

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
}

/** Evento extraído por la IA, todavía sin guardar. */
export type EventoBorrador = Omit<Evento, "id" | "created_at" | "transcripcion" | "registrado_por">;

export interface Datos {
  parcelas: Parcela[];
  bodegas: Bodega[];
  eventos: Evento[];
}
