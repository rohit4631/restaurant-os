import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "RestaurantOS — Smart Dining, Cloud POS & Kitchen KDS",
    template: "%s | RestaurantOS",
  },
  description:
    "Enterprise-grade restaurant operating system powering QR dining, cloud POS billing, real-time Kitchen Displays (KDS), and omnichannel restaurant operations.",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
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
