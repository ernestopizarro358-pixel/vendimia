import { Cargando } from "@/components/Estado";

// La redirección según sesión y rol la hace AppShell.
export default function Inicio() {
  return <Cargando texto="Abriendo Vendimia…" />;
}
