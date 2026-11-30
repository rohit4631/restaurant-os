import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest, resolveTenantId } from "@/lib/auth";

export async function GET(request: Request) {
  const auth = await authenticateRequest();
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const tenantId = await resolveTenantId(auth.session, searchParams.get("tenantId"));
  if (!tenantId) {
    return NextResponse.json({ error: "No tenant context" }, { status: 400 });
  }

  const categories = await prisma.menuCategory.findMany({
    where: { tenantId },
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
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "CASHIER", "SUPER_ADMIN"]);
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const tenantId = await resolveTenantId(auth.session, body.tenantId);
    if (!tenantId) {
      return NextResponse.json({ error: "Tenant context not found." }, { status: 400 });
    }

    const { name, description, imageUrl, stationId, sortOrder } = body;
    const cleanName = String(name || "").trim();
    if (!cleanName) {
      return NextResponse.json({ error: "Category name is required." }, { status: 400 });
    }

    const restaurant = await prisma.restaurant.findFirst({
      where: { tenantId },
    });

    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    const category = await prisma.menuCategory.create({
      data: {
        restaurantId: restaurant.id,
        tenantId,
        name: cleanName,
        description: description?.trim() || null,
        imageUrl: imageUrl?.trim() || null,
        stationId: stationId || null,
        sortOrder: sortOrder || 0,
      },
      include: {
        station: true,
        _count: {
          select: { menuItems: true },
        },
      },
    });

    return NextResponse.json({ success: true, category });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "CASHIER", "SUPER_ADMIN"]);
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const tenantId = await resolveTenantId(auth.session, body.tenantId);
    const { id, name, description, imageUrl, stationId, isActive, sortOrder } = body;

    const existing = await prisma.menuCategory.findFirst({
      where: { id, ...(tenantId ? { tenantId } : {}) },
    });
    if (!existing) {
      return NextResponse.json({ error: "Category not found or access denied." }, { status: 404 });
    }

    const updated = await prisma.menuCategory.update({
      where: { id },
      data: {
        name: name !== undefined ? String(name).trim() : undefined,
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
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "CASHIER", "SUPER_ADMIN"]);
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const tenantId = await resolveTenantId(auth.session, searchParams.get("tenantId"));
    if (!id) return NextResponse.json({ error: "Category ID required" }, { status: 400 });

    const existing = await prisma.menuCategory.findFirst({
      where: { id, ...(tenantId ? { tenantId } : {}) },
      include: { _count: { select: { menuItems: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Category not found." }, { status: 404 });
    }

    // If category has items, reassign them to another category (or create "Uncategorized") before deleting
    if (existing._count.menuItems > 0) {
      let fallbackCat = await prisma.menuCategory.findFirst({
        where: {
          tenantId: existing.tenantId,
          id: { not: id },
        },
        orderBy: { sortOrder: "asc" },
      });

      if (!fallbackCat) {
        fallbackCat = await prisma.menuCategory.create({
          data: {
            restaurantId: existing.restaurantId,
            tenantId: existing.tenantId,
            name: "Main Menu",
            description: "Default category",
          },
        });
      }

      await prisma.menuItem.updateMany({
        where: { categoryId: id, tenantId: existing.tenantId },
        data: { categoryId: fallbackCat.id },
      });
    }

    await prisma.menuCategory.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete category." }, { status: 500 });
  }
}
