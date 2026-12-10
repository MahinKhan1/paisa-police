import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "PaisaPolice — Personal Hisab Tracker", description: "PaisaPolice: tomar taka, tomar niyom. Income, khoroch, fixed bill ar spendable hisab ek jaygay.", manifest: "/manifest.json" };
export const viewport: Viewport = { themeColor: "#f8fafc", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body>{children}</body>
    </html>
  );
}
