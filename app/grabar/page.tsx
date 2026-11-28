import type { Metadata } from "next";
import { Grabador } from "@/components/Grabador";

export const metadata: Metadata = { title: "Grabar" };

export default function GrabarPage() {
  return <Grabador />;
}
