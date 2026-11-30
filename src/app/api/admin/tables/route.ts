import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest } from "@/lib/auth";
import QRCode from "qrcode";

export async function GET(request: Request) {
  const auth = await authenticateRequest();
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const tenantId = (auth.session.isSuperAdmin && searchParams.get("tenantId")) || auth.session.tenantId;

  const [tables, sections, branches] = await Promise.all([
    prisma.restaurantTable.findMany({
      where: { tenantId: tenantId! },
      orderBy: { tableNumber: "asc" },
      include: {
        section: true,
        branch: true,
      },
    }),
    prisma.tableSection.findMany({
      where: { tenantId: tenantId! },
      orderBy: { displayOrder: "asc" },
    }),
    prisma.restaurantBranch.findMany({
      where: { tenantId: tenantId! },
    }),
  ]);

  // Generate QR code data URLs for each table
  const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const tenantSlug = auth.session?.tenantSlug || "bella-italia";
  const mainQrUrl = `${appBaseUrl}/r/${tenantSlug}/menu`;
  const mainQrDataUrl = await QRCode.toDataURL(mainQrUrl, { width: 350, margin: 2 });

  const tablesWithQR = await Promise.all(
    tables.map(async (table) => {
      const qrUrl = `${appBaseUrl}/r/${tenantSlug}/menu?table=${table.qrSlug}`;
      const qrDataUrl = await QRCode.toDataURL(qrUrl, { width: 300, margin: 2 });
      return {
        ...table,
        qrUrl,
        qrDataUrl,
      };
    })
  );

  return NextResponse.json({ tables: tablesWithQR, sections, branches, mainQrUrl, mainQrDataUrl, tenantSlug });
}

export async function POST(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "CASHIER", "SUPER_ADMIN"]);
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { searchParams } = new URL(request.url);
    const { tableNumber, capacity, branchId, sectionId } = body;

    let targetTenantId = auth.session?.tenantId || (auth.session?.isSuperAdmin && (searchParams.get("tenantId") || body.tenantId));
    if (!targetTenantId) {
      const defaultTenant = await prisma.tenant.findFirst({ where: { status: "ACTIVE" } });
      targetTenantId = defaultTenant?.id;
    }

    const restaurant = await prisma.restaurant.findFirst({
      where: targetTenantId ? { tenantId: targetTenantId } : {},
      include: { branches: true },
    });

    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    let assignedBranchId = branchId || restaurant.branches[0]?.id;
    if (!assignedBranchId) {
      const newBranch = await prisma.restaurantBranch.create({
        data: {
          restaurantId: restaurant.id,
          tenantId: targetTenantId!,
          name: "Main Branch",
          address: "Main Outlet",
        },
      });
      assignedBranchId = newBranch.id;
    }

    const qrSlug = `${restaurant.slug}-${tableNumber.toLowerCase().replace(/[^a-z0-9]/g, "")}-${Date.now().toString(36)}`;

    const table = await prisma.restaurantTable.create({
      data: {
        restaurantId: restaurant.id,
        tenantId: targetTenantId!,
        branchId: assignedBranchId,
        sectionId: sectionId || null,
        tableNumber,
        capacity: Number(capacity) || 4,
        status: "AVAILABLE",
        qrSlug,
      },
      include: {
        section: true,
        branch: true,
      },
    });

    return NextResponse.json({ success: true, table });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await authenticateRequest();
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, status, capacity, sectionId, currentOrderId } = body;

    const updated = await prisma.restaurantTable.update({
      where: { id },
      data: {
        status: status || undefined,
        capacity: capacity ? Number(capacity) : undefined,
        sectionId: sectionId !== undefined ? sectionId : undefined,
        currentOrderId: currentOrderId !== undefined ? currentOrderId : undefined,
      },
    });

    return NextResponse.json({ success: true, table: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "CASHIER", "SUPER_ADMIN"]);
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Table ID required" }, { status: 400 });

  await prisma.restaurantTable.delete({
    where: { id },
  });

  return NextResponse.json({ success: true });
}
