import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RestaurantOS — Multi-Tenant Restaurant SaaS & Cloud POS",
  description:
    "Enterprise-grade restaurant management SaaS with AI menu digitization, real-time Kitchen Display System (KDS), touch POS, QR dine-in ordering, and multi-tenant subdomains.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-charcoal flex flex-col">
        {children}
      </body>
    </html>
  );
}
