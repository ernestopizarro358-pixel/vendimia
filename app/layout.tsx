import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Geist } from "next/font/google";
import "./globals.css";
import { RolProvider, SelectorRol } from "@/components/Rol";
import { Navegacion, NavegacionVista } from "@/components/Navegacion";
import { IconoUva } from "@/components/Iconos";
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
        <RolProvider>
          <div className="md:flex">
            <Suspense fallback={<NavegacionVista pathname="" />}>
              <Navegacion />
            </Suspense>
            <div className="min-w-0 flex-1">
              {/* Encabezado móvil */}
              <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-stone-200 bg-white/95 px-4 py-2.5 backdrop-blur md:hidden print:hidden">
                <Link href="/" className="flex items-center gap-1.5">
                  <IconoUva />
                  <span className="text-xl font-black tracking-tight text-vino-800">{APP_NAME}</span>
                </Link>
                <div className="w-52">
                  <SelectorRol compacto />
                </div>
              </header>
              <main className="mx-auto w-full max-w-6xl px-4 pt-4 pb-28 md:px-8 md:pt-8 md:pb-10 print:p-0">
                {children}
              </main>
            </div>
          </div>
        </RolProvider>
      </body>
    </html>
  );
}
