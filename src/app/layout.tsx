import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import OfflineSupport from "@/components/OfflineSupport";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nexo · Gestión documental",
  description: "Archivos y documentos en la nube.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Nexo · Gestión documental",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/offline-icon.svg",
    apple: "/offline-icon.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <OfflineSupport />{children}
      </body>
    </html>
  );
}
