import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest } from "@/lib/auth";

export async function GET(request: Request) {
  const auth = await authenticateRequest();
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const tenantId = (auth.session.isSuperAdmin && searchParams.get("tenantId")) || auth.session.tenantId;

  const categories = await prisma.menuCategory.findMany({
    where: { tenantId: tenantId! },
    orderBy: { sortOrder: "asc" },
    include: {
      station: true,
      _count: {
        select: { menuItems: true },
      },
    },
  });

  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "SUPER_ADMIN"]);
  if (auth.error || !auth.session?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { name, description, imageUrl, stationId, sortOrder } = body;

    const restaurant = await prisma.restaurant.findFirst({
      where: { tenantId: auth.session.tenantId },
    });

    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    const category = await prisma.menuCategory.create({
      data: {
        restaurantId: restaurant.id,
        tenantId: auth.session.tenantId,
        name,
        description,
        imageUrl,
        stationId: stationId || null,
        sortOrder: sortOrder || 0,
      },
      include: { station: true },
    });

    return NextResponse.json({ success: true, category });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "SUPER_ADMIN"]);
  if (auth.error || !auth.session?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, name, description, imageUrl, stationId, isActive, sortOrder } = body;

    // Verify tenant ownership
    const existing = await prisma.menuCategory.findFirst({
      where: { id, tenantId: auth.session.tenantId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Category not found or access denied." }, { status: 404 });
    }

    const updated = await prisma.menuCategory.update({
      where: { id },
      data: {
        name: name !== undefined ? name : undefined,
        description: description !== undefined ? description : undefined,
        imageUrl: imageUrl !== undefined ? imageUrl : undefined,
        stationId: stationId !== undefined ? stationId : undefined,
        isActive: isActive !== undefined ? isActive : undefined,
        sortOrder: sortOrder !== undefined ? sortOrder : undefined,
      },
    });

    return NextResponse.json({ success: true, category: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "SUPER_ADMIN"]);
  if (auth.error || !auth.session?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Category ID required" }, { status: 400 });

  await prisma.menuCategory.deleteMany({
    where: { id, tenantId: auth.session.tenantId },
  });

  return NextResponse.json({ success: true });
}
