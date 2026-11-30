import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await authenticateRequest();
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  let tenantId = (auth.session.isSuperAdmin && searchParams.get("tenantId")) || auth.session.tenantId;
  if (!tenantId) {
    const defaultTenant = await prisma.tenant.findFirst({ where: { status: "ACTIVE" } });
    tenantId = defaultTenant?.id;
  }

  const restaurant = await prisma.restaurant.findFirst({
    where: tenantId ? { tenantId } : {},
    include: {
      settings: true,
      branches: true,
    },
  });

  const firstBranch = restaurant?.branches?.[0];

  return NextResponse.json({
    restaurant,
    settings: restaurant?.settings,
    openingTime: firstBranch?.openingTime || "11:00",
    closingTime: firstBranch?.closingTime || "23:30",
  });
}

export async function PUT(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "SUPER_ADMIN", "MANAGER", "CASHIER"]);
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { searchParams } = new URL(request.url);
    let targetTenantId = auth.session?.tenantId || (auth.session?.isSuperAdmin && (searchParams.get("tenantId") || body.tenantId));
    if (!targetTenantId) {
      const defaultTenant = await prisma.tenant.findFirst({ where: { status: "ACTIVE" } });
      targetTenantId = defaultTenant?.id;
    }

    const {
      name,
      tagline,
      description,
      logoUrl,
      coverImageUrl,
      primaryColor,
      secondaryColor,
      cmsSettings,
      openingTime,
      closingTime,
      // Settings fields
      isGstEnabled,
      cgstRate,
      sgstRate,
      gstNumber,
      invoicePrefix,
      receiptSize,
      invoiceFooterNote,
      autoAcceptOrders,
      qrOrderingEnabled,
      cashEnabled,
      upiEnabled,
      cardEnabled,
      onlineEnabled,
      upiQrVpa,
    } = body;

    const restaurant = await prisma.restaurant.findFirst({
      where: targetTenantId ? { tenantId: targetTenantId } : {},
      include: { branches: true },
    });

    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    // Update restaurant branding & CMS
    const updatedRestaurant = await prisma.restaurant.update({
      where: { id: restaurant.id },
      data: {
        name: name || undefined,
        tagline: tagline !== undefined ? tagline : undefined,
        description: description !== undefined ? description : undefined,
        logoUrl: logoUrl !== undefined ? logoUrl : undefined,
        coverImageUrl: coverImageUrl !== undefined ? coverImageUrl : undefined,
        primaryColor: primaryColor || undefined,
        secondaryColor: secondaryColor || undefined,
        cmsSettings: cmsSettings || undefined,
      },
    });

    // Keep tenant name synchronized with restaurant name
    if (name && restaurant.tenantId) {
      await prisma.tenant.update({
        where: { id: restaurant.tenantId },
        data: { name },
      }).catch((e) => console.error("Could not sync tenant name:", e));
    }

    // Update restaurant operating hours on branch
    if (openingTime !== undefined || closingTime !== undefined) {
      if (restaurant.branches.length > 0) {
        await prisma.restaurantBranch.updateMany({
          where: { restaurantId: restaurant.id },
          data: {
            openingTime: openingTime || undefined,
            closingTime: closingTime || undefined,
          },
        });
      } else {
        await prisma.restaurantBranch.create({
          data: {
            restaurantId: restaurant.id,
            tenantId: restaurant.tenantId,
            name: "Main Outlet",
            address: restaurant.address || "14 Lavelle Road",
            openingTime: openingTime || "11:00",
            closingTime: closingTime || "23:30",
          },
        });
      }
    }

    // Update settings
    const updatedSettings = await prisma.restaurantSettings.upsert({
      where: { restaurantId: restaurant.id },
      update: {
        isGstEnabled: isGstEnabled !== undefined ? isGstEnabled : undefined,
        cgstRate: cgstRate !== undefined ? Number(cgstRate) : undefined,
        sgstRate: sgstRate !== undefined ? Number(sgstRate) : undefined,
        gstNumber: gstNumber !== undefined ? gstNumber : undefined,
        invoicePrefix: invoicePrefix || undefined,
        receiptSize: receiptSize || undefined,
        invoiceFooterNote: invoiceFooterNote || undefined,
        autoAcceptOrders: autoAcceptOrders !== undefined ? autoAcceptOrders : undefined,
        qrOrderingEnabled: qrOrderingEnabled !== undefined ? qrOrderingEnabled : undefined,
        cashEnabled: cashEnabled !== undefined ? cashEnabled : undefined,
        upiEnabled: upiEnabled !== undefined ? upiEnabled : undefined,
        cardEnabled: cardEnabled !== undefined ? cardEnabled : undefined,
        onlineEnabled: onlineEnabled !== undefined ? onlineEnabled : undefined,
        upiQrVpa: upiQrVpa !== undefined ? upiQrVpa : undefined,
      },
      create: {
        restaurantId: restaurant.id,
        tenantId: restaurant.tenantId,
        isGstEnabled: isGstEnabled ?? true,
        cgstRate: cgstRate ?? 2.5,
        sgstRate: sgstRate ?? 2.5,
        gstNumber: gstNumber || null,
        invoicePrefix: invoicePrefix || "INV",
        receiptSize: receiptSize || "80mm",
      },
    });

    return NextResponse.json({
      success: true,
      restaurant: updatedRestaurant,
      settings: updatedSettings,
      openingTime: openingTime || restaurant.branches[0]?.openingTime || "11:00",
      closingTime: closingTime || restaurant.branches[0]?.closingTime || "23:30",
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
