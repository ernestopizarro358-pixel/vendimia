import type { Metadata } from "next";
import { Registros } from "@/components/Registros";

export const metadata: Metadata = { title: "Registros" };

export default function RegistrosPage() {
  return <Registros />;
}
