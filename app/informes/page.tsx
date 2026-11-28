import type { Metadata } from "next";
import { Informes } from "@/components/Informes";

export const metadata: Metadata = { title: "Informes" };

export default function InformesPage() {
  return <Informes />;
}
