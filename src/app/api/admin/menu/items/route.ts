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
  const categoryId = searchParams.get("categoryId");

  const items = await prisma.menuItem.findMany({
    where: {
      tenantId,
      categoryId: categoryId || undefined,
    },
    orderBy: { sortOrder: "asc" },
    include: {
      category: true,
      station: true,
      addonGroups: {
        include: {
          addonGroup: {
            include: {
              options: true,
            },
          },
        },
      },
      recipeItems: {
        include: { ingredient: true },
      },
    },
  });

  return NextResponse.json({ items });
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
      return NextResponse.json({ error: "Tenant context not found" }, { status: 400 });
    }

    const {
      name,
      sku,
      description,
      imageUrl,
      basePrice,
      discountedPrice,
      categoryId,
      newCategoryName,
      stationId,
      prepTimeMinutes,
      foodType,
      isSpicy,
      isBestseller,
      labels,
      addonGroupIds,
    } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Dish name is required." }, { status: 400 });
    }

    const restaurant = await prisma.restaurant.findFirst({
      where: { tenantId },
    });

    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    // Resolve or auto-create category on the fly so foreign key constraint NEVER fails
    let targetCategoryId = categoryId;
    if (newCategoryName && newCategoryName.trim()) {
      const createdCat = await prisma.menuCategory.create({
        data: {
          restaurantId: restaurant.id,
          tenantId,
          name: newCategoryName.trim(),
          description: "Custom menu category",
        },
      });
      targetCategoryId = createdCat.id;
    } else if (!targetCategoryId || targetCategoryId.trim() === "") {
      const existingCat = await prisma.menuCategory.findFirst({
        where: { tenantId },
      });
      if (existingCat) {
        targetCategoryId = existingCat.id;
      } else {
        const defCat = await prisma.menuCategory.create({
          data: {
            restaurantId: restaurant.id,
            tenantId,
            name: "Main Menu",
            description: "Primary culinary selections",
          },
        });
        targetCategoryId = defCat.id;
      }
    }

    const item = await prisma.menuItem.create({
      data: {
        restaurantId: restaurant.id,
        tenantId,
        name: name.trim(),
        sku: sku || `SKU-${Date.now().toString().slice(-6)}`,
        description: description?.trim() || null,
        imageUrl: imageUrl?.trim() || null,
        basePrice: Number(basePrice) || 0,
        discountedPrice: discountedPrice && Number(discountedPrice) > 0 ? Number(discountedPrice) : null,
        categoryId: targetCategoryId,
        stationId: stationId || null,
        prepTimeMinutes: Number(prepTimeMinutes) || 15,
        foodType: foodType || "VEG",
        isSpicy: !!isSpicy,
        isBestseller: !!isBestseller,
        labels: labels || [],
        addonGroups: addonGroupIds?.length
          ? {
              create: addonGroupIds.map((agId: string) => ({
                addonGroupId: agId,
              })),
            }
          : undefined,
      },
      include: {
        category: true,
        station: true,
        addonGroups: {
          include: { addonGroup: true },
        },
      },
    });

    return NextResponse.json({ success: true, item });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "CASHIER", "SUPER_ADMIN"]);
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      id,
      name,
      sku,
      description,
      imageUrl,
      basePrice,
      discountedPrice,
      categoryId,
      stationId,
      isAvailable,
      isBestseller,
      isSpicy,
      foodType,
      prepTimeMinutes,
      addonGroupIds,
    } = body;

    const tenantId = await resolveTenantId(auth.session, body.tenantId);

    // Verify tenant ownership
    const existing = await prisma.menuItem.findFirst({
      where: { id, ...(tenantId ? { tenantId } : {}) },
    });
    if (!existing) {
      return NextResponse.json({ error: "Menu item not found or unauthorized." }, { status: 404 });
    }

    // Update item
    const updated = await prisma.menuItem.update({
      where: { id },
      data: {
        name: name !== undefined ? name : undefined,
        sku: sku !== undefined ? sku : undefined,
        description: description !== undefined ? description : undefined,
        imageUrl: imageUrl !== undefined ? (imageUrl?.trim() || null) : undefined,
        basePrice: basePrice !== undefined ? Number(basePrice) : undefined,
        discountedPrice:
          discountedPrice !== undefined
            ? discountedPrice === null || discountedPrice === ""
              ? null
              : Number(discountedPrice)
            : undefined,
        categoryId: categoryId !== undefined ? categoryId : undefined,
        stationId: stationId !== undefined ? stationId : undefined,
        isAvailable: isAvailable !== undefined ? isAvailable : undefined,
        isBestseller: isBestseller !== undefined ? isBestseller : undefined,
        isSpicy: isSpicy !== undefined ? isSpicy : undefined,
        foodType: foodType !== undefined ? foodType : undefined,
        prepTimeMinutes: prepTimeMinutes !== undefined ? Number(prepTimeMinutes) : undefined,
      },
    });

    // Update addon groups relations if provided
    if (addonGroupIds && Array.isArray(addonGroupIds)) {
      await prisma.menuItemAddonGroup.deleteMany({ where: { menuItemId: id } });
      if (addonGroupIds.length > 0) {
        await prisma.menuItemAddonGroup.createMany({
          data: addonGroupIds.map((agId: string) => ({
            menuItemId: id,
            addonGroupId: agId,
          })),
        });
      }
    }

    return NextResponse.json({ success: true, item: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "CASHIER", "SUPER_ADMIN"]);
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const tenantId = await resolveTenantId(auth.session, searchParams.get("tenantId"));
  if (!id) return NextResponse.json({ error: "Item ID required" }, { status: 400 });

  await prisma.menuItem.deleteMany({
    where: { id, ...(tenantId ? { tenantId } : {}) },
  });

  return NextResponse.json({ success: true });
}
