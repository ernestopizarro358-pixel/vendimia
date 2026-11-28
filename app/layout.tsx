import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist } from "next/font/google";
import "./globals.css";
import { SesionProvider } from "@/components/Sesion";
import { AppShell } from "@/components/AppShell";
import { Cargando } from "@/components/Estado";
import { APP_NAME } from "@/lib/config";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Registro de cosecha, pérdidas y entregas de uva por voz. Informes para la bodega.",
  applicationName: APP_NAME,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#731a42",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-dvh">
        <SesionProvider>
          <Suspense fallback={<Cargando texto="Abriendo Vendimia…" />}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </SesionProvider>
      </body>
    </html>
  );
}
