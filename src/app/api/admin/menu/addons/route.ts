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

  const addonGroups = await prisma.addonGroup.findMany({
    where: { tenantId },
    include: {
      options: {
        orderBy: { sortOrder: "asc" },
      },
      _count: {
        select: { menuItems: true },
      },
    },
  });

  return NextResponse.json({ addonGroups });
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
      return NextResponse.json({ error: "No tenant context" }, { status: 400 });
    }

    const { name, minSelect, maxSelect, isRequired, isMultiple, options } = body;

    const restaurant = await prisma.restaurant.findFirst({
      where: { tenantId },
    });

    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    const addonGroup = await prisma.addonGroup.create({
      data: {
        restaurantId: restaurant.id,
        tenantId,
        name,
        minSelect: minSelect ?? 0,
        maxSelect: maxSelect ?? 1,
        isRequired: !!isRequired,
        isMultiple: !!isMultiple,
        options: options?.length
          ? {
              create: options.map((opt: any, idx: number) => ({
                name: opt.name,
                price: Number(opt.price) || 0,
                isAvailable: opt.isAvailable ?? true,
                sortOrder: idx + 1,
              })),
            }
          : undefined,
      },
      include: { options: true },
    });

    return NextResponse.json({ success: true, addonGroup });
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

    // Case 1: Quick update a single AddonOption (Price or Name)
    if (body.optionId) {
      const updatedOption = await prisma.addonOption.update({
        where: { id: body.optionId },
        data: {
          price: body.price !== undefined ? Number(body.price) : undefined,
          name: body.name !== undefined ? body.name : undefined,
          isAvailable: body.isAvailable !== undefined ? !!body.isAvailable : undefined,
        },
      });
      return NextResponse.json({ success: true, option: updatedOption });
    }

    // Case 2: Full AddonGroup update
    const { id, name, minSelect, maxSelect, isRequired, isMultiple, options } = body;
    if (!id) {
      return NextResponse.json({ error: "AddonGroup ID or optionId required" }, { status: 400 });
    }

    const updatedGroup = await prisma.addonGroup.update({
      where: { id },
      data: {
        name: name !== undefined ? name : undefined,
        minSelect: minSelect !== undefined ? Number(minSelect) : undefined,
        maxSelect: maxSelect !== undefined ? Number(maxSelect) : undefined,
        isRequired: isRequired !== undefined ? !!isRequired : undefined,
        isMultiple: isMultiple !== undefined ? !!isMultiple : undefined,
      },
    });

    // If options are provided, update existing and create new ones
    if (options && Array.isArray(options)) {
      for (const opt of options) {
        if (opt.id) {
          await prisma.addonOption.update({
            where: { id: opt.id },
            data: {
              name: opt.name,
              price: Number(opt.price || 0),
              isAvailable: opt.isAvailable ?? true,
            },
          });
        } else if (opt.name && opt.name.trim()) {
          await prisma.addonOption.create({
            data: {
              addonGroupId: id,
              name: opt.name.trim(),
              price: Number(opt.price || 0),
              isAvailable: opt.isAvailable ?? true,
            },
          });
        }
      }
    }

    const fullGroup = await prisma.addonGroup.findUnique({
      where: { id },
      include: { options: { orderBy: { sortOrder: "asc" } } },
    });

    return NextResponse.json({ success: true, addonGroup: fullGroup });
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
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  const tenantId = await resolveTenantId(auth.session, searchParams.get("tenantId"));

  await prisma.addonGroup.deleteMany({
    where: { id, ...(tenantId ? { tenantId } : {}) },
  });

  return NextResponse.json({ success: true });
}
