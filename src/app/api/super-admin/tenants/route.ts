import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest, hashPassword } from "@/lib/auth";

export async function GET() {
  const auth = await authenticateRequest();
  if (auth.error || !auth.session?.isSuperAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const tenants = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      plan: true,
      restaurants: {
        include: {
          branches: true,
          settings: true,
          _count: {
            select: { orders: true, menuItems: true },
          },
        },
      },
      users: {
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true },
          },
        },
      },
    },
  });

  return NextResponse.json({ tenants });
}

export async function POST(request: Request) {
  const auth = await authenticateRequest();
  if (auth.error || !auth.session?.isSuperAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      name,
      slug,
      businessEmail,
      phone,
      customDomain,
      planId,
      adminName,
      adminEmail,
      adminPassword,
    } = body;

    if (!name || !slug || !businessEmail) {
      return NextResponse.json({ error: "Missing required fields (name, slug, businessEmail)" }, { status: 400 });
    }

    // Check slug collision
    const existingSlug = await prisma.tenant.findUnique({ where: { slug } });
    if (existingSlug) {
      return NextResponse.json({ error: "Subdomain/slug already in use" }, { status: 400 });
    }

    // Default plan if exists
    let finalPlanId = planId || null;
    if (!finalPlanId) {
      const defaultPlan = await prisma.subscriptionPlan.findFirst();
      finalPlanId = defaultPlan?.id || null;
    }

    // Create Tenant
    const tenant = await prisma.tenant.create({
      data: {
        name,
        slug,
        businessEmail,
        phone,
        customDomain: customDomain || null,
        planId: finalPlanId,
        status: "ACTIVE",
        isApproved: true,
      },
    });

    // Create Restaurant under tenant
    const restaurant = await prisma.restaurant.create({
      data: {
        tenantId: tenant.id,
        name,
        slug,
        email: businessEmail,
        phone,
      },
    });

    // Create Default Branch
    await prisma.restaurantBranch.create({
      data: {
        restaurantId: restaurant.id,
        tenantId: tenant.id,
        name: "Main Branch",
        address: "Flagship Location",
        currency: "INR",
      },
    });

    // Create Settings
    await prisma.restaurantSettings.create({
      data: {
        restaurantId: restaurant.id,
        tenantId: tenant.id,
        isGstEnabled: true,
        cgstRate: 2.5,
        sgstRate: 2.5,
      },
    });

    // Create Admin User if provided
    if (adminEmail && adminPassword) {
      const passwordHash = await hashPassword(adminPassword);
      let user = await prisma.user.findUnique({ where: { email: adminEmail } });
      if (!user) {
        user = await prisma.user.create({
          data: {
            name: adminName || `${name} Admin`,
            email: adminEmail,
            passwordHash,
          },
        });
      }

      await prisma.tenantUser.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          role: "RESTAURANT_ADMIN",
          permissions: ["ALL"],
        },
      });
    }

    // Audit log
    await prisma.platformAuditLog.create({
      data: {
        tenantId: tenant.id,
        userId: auth.session.userId,
        userEmail: auth.session.email,
        action: "RESTAURANT_CREATED",
        details: { tenantName: name, slug, planId },
      },
    });

    return NextResponse.json({ success: true, tenant });
  } catch (error: any) {
    console.error("Create tenant error:", error);
    return NextResponse.json({ error: error.message || "Failed to create restaurant" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await authenticateRequest();
  if (auth.error || !auth.session?.isSuperAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, status, planId, isApproved, customDomain } = body;

    const updated = await prisma.tenant.update({
      where: { id },
      data: {
        status: status || undefined,
        planId: planId || undefined,
        isApproved: isApproved !== undefined ? isApproved : undefined,
        customDomain: customDomain !== undefined ? customDomain : undefined,
      },
    });

    await prisma.platformAuditLog.create({
      data: {
        tenantId: id,
        userId: auth.session.userId,
        userEmail: auth.session.email,
        action: "TENANT_UPDATED",
        details: { status, planId, isApproved },
      },
    });

    return NextResponse.json({ success: true, tenant: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await authenticateRequest();
  if (auth.error || !auth.session?.isSuperAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });
    }

    // Cascade cleanup
    await prisma.$transaction([
      prisma.orderItemAddon.deleteMany({ where: { orderItem: { order: { tenantId: id } } } }),
      prisma.orderItem.deleteMany({ where: { order: { tenantId: id } } }),
      prisma.orderStatusHistory.deleteMany({ where: { order: { tenantId: id } } }),
      prisma.invoice.deleteMany({ where: { tenantId: id } }),
      prisma.paymentTransaction.deleteMany({ where: { tenantId: id } }),
      prisma.order.deleteMany({ where: { tenantId: id } }),
      prisma.recipeItem.deleteMany({ where: { menuItem: { tenantId: id } } }),
      prisma.inventoryTransaction.deleteMany({ where: { tenantId: id } }),
      prisma.ingredient.deleteMany({ where: { tenantId: id } }),
      prisma.menuItemAddonGroup.deleteMany({ where: { menuItem: { tenantId: id } } }),
      prisma.addonOption.deleteMany({ where: { addonGroup: { tenantId: id } } }),
      prisma.addonGroup.deleteMany({ where: { tenantId: id } }),
      prisma.menuItem.deleteMany({ where: { tenantId: id } }),
      prisma.menuCategory.deleteMany({ where: { tenantId: id } }),
      prisma.restaurantTable.deleteMany({ where: { tenantId: id } }),
      prisma.tableSection.deleteMany({ where: { tenantId: id } }),
      prisma.kitchenStation.deleteMany({ where: { tenantId: id } }),
      prisma.coupon.deleteMany({ where: { tenantId: id } }),
      prisma.notification.deleteMany({ where: { tenantId: id } }),
      prisma.menuImportJob.deleteMany({ where: { tenantId: id } }),
      prisma.restaurantSettings.deleteMany({ where: { tenantId: id } }),
      prisma.restaurantBranch.deleteMany({ where: { tenantId: id } }),
      prisma.restaurant.deleteMany({ where: { tenantId: id } }),
      prisma.tenantUser.deleteMany({ where: { tenantId: id } }),
      prisma.tenant.delete({ where: { id } }),
    ]);

    await prisma.platformAuditLog.create({
      data: {
        userId: auth.session.userId,
        userEmail: auth.session.email,
        action: "TENANT_DELETED",
        details: { tenantId: id },
      },
    });

    return NextResponse.json({ success: true, message: "Restaurant tenant purged completely." });
  } catch (error: any) {
    console.error("Delete tenant error:", error);
    return NextResponse.json({ error: error.message || "Failed to delete tenant." }, { status: 500 });
  }
}

