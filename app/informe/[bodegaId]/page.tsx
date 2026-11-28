import type { Metadata } from "next";
import { Suspense } from "react";
import { Informe } from "@/components/Informe";
import { Cargando } from "@/components/Estado";

export const metadata: Metadata = { title: "Informe para bodega" };

async function InformeConParams({ params }: { params: Promise<{ bodegaId: string }> }) {
  const { bodegaId } = await params;
  return <Informe bodegaId={bodegaId} />;
}

export default function InformePage({ params }: PageProps<"/informe/[bodegaId]">) {
  return (
    <Suspense fallback={<Cargando texto="Preparando informe…" />}>
      <InformeConParams params={params} />
    </Suspense>
  );
}
