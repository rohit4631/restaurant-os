import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest } from "@/lib/auth";
import QRCode from "qrcode";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await authenticateRequest().catch(() => ({ error: "Auth failed", session: null }));
  const { searchParams } = new URL(request.url);

  // Determine target tenant ID (fallback to active tenant if session not present)
  let tenantId = (auth.session?.isSuperAdmin && searchParams.get("tenantId")) || auth.session?.tenantId;
  
  if (!tenantId) {
    const defaultTenant = await prisma.tenant.findFirst({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "asc" },
    });
    tenantId = defaultTenant?.id;
  }

  const [restaurant, tables] = await Promise.all([
    prisma.restaurant.findFirst({
      where: tenantId ? { tenantId } : {},
      select: {
        id: true,
        name: true,
        slug: true,
        tagline: true,
        logoUrl: true,
        primaryColor: true,
        secondaryColor: true,
      },
    }),
    prisma.restaurantTable.findMany({
      where: tenantId ? { tenantId } : {},
      orderBy: { tableNumber: "asc" },
      include: {
        section: true,
      },
    }),
  ]);

  const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const slug = restaurant?.slug || auth.session?.tenantSlug || "bella-italia";
  const masterQrUrl = `${appBaseUrl}/r/${slug}/menu`;

  // Generate high-resolution Master QR Code (500x500 for crisp print quality)
  const masterQrDataUrl = await QRCode.toDataURL(masterQrUrl, {
    width: 600,
    margin: 2,
    color: {
      dark: "#17231E",
      light: "#FFFFFF",
    },
  });

  // Generate QR for each individual dining table
  const tablesWithQr = await Promise.all(
    tables.map(async (table) => {
      const tableUrl = `${appBaseUrl}/r/${slug}/menu?table=${table.qrSlug}`;
      const tableQrDataUrl = await QRCode.toDataURL(tableUrl, {
        width: 600,
        margin: 2,
        color: {
          dark: "#17231E",
          light: "#FFFFFF",
        },
      });
      return {
        id: table.id,
        tableNumber: table.tableNumber,
        capacity: table.capacity,
        sectionName: table.section?.name || "Main Dining",
        qrSlug: table.qrSlug,
        url: tableUrl,
        qrDataUrl: tableQrDataUrl,
      };
    })
  );

  return NextResponse.json({
    restaurant: restaurant || {
      name: "Bella Italia",
      slug,
      tagline: "Authentic Wood-Fired Pizzeria",
      primaryColor: "#167C5A",
      secondaryColor: "#D6A85F",
    },
    masterQrUrl,
    masterQrDataUrl,
    tables: tablesWithQr,
  });
}
