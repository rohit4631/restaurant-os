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
    return NextResponse.json({ error: "No tenant context found" }, { status: 400 });
  }

  const [ingredients, recentTransactions] = await Promise.all([
    prisma.ingredient.findMany({
      where: { tenantId },
      orderBy: { name: "asc" },
      include: {
        recipeItems: {
          include: {
            menuItem: {
              select: { id: true, name: true },
            },
          },
        },
      },
    }),
    prisma.inventoryTransaction.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { ingredient: true },
    }),
  ]);

  return NextResponse.json({ ingredients, recentTransactions });
}

export async function POST(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "CASHIER", "SUPER_ADMIN"]);
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const tenantId = await resolveTenantId(auth.session, body.tenantId);
    if (!tenantId) {
      return NextResponse.json({ error: "No tenant context found" }, { status: 400 });
    }

    const { name, unit, currentStock, minAlertStock, unitCost, supplierName } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Ingredient name is required" }, { status: 400 });
    }

    const restaurant = await prisma.restaurant.findFirst({
      where: { tenantId },
    });

    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    const ingredient = await prisma.ingredient.create({
      data: {
        restaurantId: restaurant.id,
        tenantId,
        name: name.trim(),
        unit: unit || "KG",
        currentStock: Number(currentStock) || 0,
        minAlertStock: Number(minAlertStock) || 5,
        unitCost: Number(unitCost) || 0,
        supplierName: supplierName?.trim() || null,
      },
    });

    return NextResponse.json({ success: true, ingredient });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await authenticateRequest();
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const tenantId = await resolveTenantId(auth.session, body.tenantId);
    if (!tenantId) {
      return NextResponse.json({ error: "No tenant context found" }, { status: 400 });
    }

    const { id, name, unit, adjustQuantity, type, notes, currentStock, minAlertStock, unitCost, supplierName } = body;

    const ing = await prisma.ingredient.findFirst({
      where: { id, tenantId },
    });
    if (!ing) return NextResponse.json({ error: "Ingredient not found." }, { status: 404 });

    if (adjustQuantity !== undefined && type) {
      // Stock adjustment / purchase / wastage
      const newStock = Number(ing.currentStock) + Number(adjustQuantity);
      const updated = await prisma.ingredient.update({
        where: { id },
        data: { currentStock: Math.max(0, newStock) },
      });

      await prisma.inventoryTransaction.create({
        data: {
          ingredientId: id,
          tenantId,
          restaurantId: ing.restaurantId,
          type,
          quantity: Number(adjustQuantity),
          notes: notes || `Stock ${type.toLowerCase()}`,
        },
      });

      return NextResponse.json({ success: true, ingredient: updated });
    }

    // Direct attribute & price update
    const updated = await prisma.ingredient.update({
      where: { id },
      data: {
        name: name !== undefined ? name.trim() : undefined,
        unit: unit !== undefined ? unit : undefined,
        currentStock: currentStock !== undefined ? Number(currentStock) : undefined,
        minAlertStock: minAlertStock !== undefined ? Number(minAlertStock) : undefined,
        unitCost: unitCost !== undefined ? Number(unitCost) : undefined,
        supplierName: supplierName !== undefined ? supplierName?.trim() : undefined,
      },
    });

    return NextResponse.json({ success: true, ingredient: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "CASHIER", "SUPER_ADMIN"]);
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Ingredient ID required" }, { status: 400 });

  const tenantId = await resolveTenantId(auth.session, searchParams.get("tenantId"));
  if (!tenantId) {
    return NextResponse.json({ error: "No tenant context found" }, { status: 400 });
  }

  await prisma.ingredient.deleteMany({
    where: { id, tenantId },
  });

  return NextResponse.json({ success: true });
}
