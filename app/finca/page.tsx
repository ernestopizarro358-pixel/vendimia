import type { Metadata } from "next";
import { MiFinca } from "@/components/MiFinca";

export const metadata: Metadata = { title: "Mi finca" };

export default function FincaPage() {
  return <MiFinca />;
}
