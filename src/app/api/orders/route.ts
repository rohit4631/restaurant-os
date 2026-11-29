import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const orderType = searchParams.get("orderType");
  const tenantSlug = searchParams.get("tenantSlug");
  const orderId = searchParams.get("orderId");

  const session = await getSession();
  let tenantId = session?.tenantId;

  // If customer is tracking their order by orderId
  if (orderId) {
    const singleOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        table: true,
        restaurant: {
          select: { name: true, phone: true, primaryColor: true, logoUrl: true },
        },
        items: {
          include: { addons: true },
        },
        statusHistory: {
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!singleOrder) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    return NextResponse.json({ order: singleOrder });
  }

  // If tenantSlug is provided from public customer or specific view
  if (!tenantId && tenantSlug) {
    const tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
    tenantId = tenant?.id;
  }

  if (!tenantId) {
    return NextResponse.json({ error: "Tenant context required." }, { status: 400 });
  }

  const whereClause: any = { tenantId };
  if (status) whereClause.status = status;
  if (orderType) whereClause.orderType = orderType;

  const orders = await prisma.order.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      table: true,
      items: {
        include: { addons: true, station: true },
      },
      statusHistory: {
        orderBy: { createdAt: "desc" },
        take: 3,
      },
      invoice: true,
    },
  });

  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      tenantSlug: rawTenantSlug,
      restaurantSlug,
      tableQrSlug,
      tableId,
      customerName,
      customerPhone,
      customerEmail,
      orderType, // DINE_IN, TAKEAWAY, DELIVERY
      items,
      paymentMethod,
      deliveryAddress,
      deliveryNotes,
      orderNotes,
      couponCode,
    } = body;

    const tenantSlug = rawTenantSlug || restaurantSlug;

    // Resolve tenant
    const tenant = await prisma.tenant.findUnique({
      where: { slug: tenantSlug },
      include: {
        restaurants: {
          include: {
            branches: true,
            settings: true,
          },
        },
      },
    });

    if (!tenant || !tenant.restaurants.length) {
      return NextResponse.json({ error: "Invalid restaurant tenant." }, { status: 404 });
    }

    const restaurant = tenant.restaurants[0];
    const branch = restaurant.branches[0];
    const settings = restaurant.settings;

    // Resolve table if dine-in
    let table = null;
    if (tableQrSlug) {
      table = await prisma.restaurantTable.findUnique({
        where: { qrSlug: tableQrSlug },
      });
    } else if (tableId) {
      table = await prisma.restaurantTable.findUnique({
        where: { id: tableId },
      });
    }

    if (!items || !items.length) {
      return NextResponse.json({ error: "Order must contain at least one item." }, { status: 400 });
    }

    // Calculate subtotal from database items to avoid client-side price tampering
    let subtotal = 0;
    const preparedItemsData: any[] = [];

    for (const clientItem of items) {
      const dbItem = await prisma.menuItem.findUnique({
        where: { id: clientItem.menuItemId },
        include: { station: true },
      });

      if (!dbItem) continue;

      const unitPrice = Number(dbItem.discountedPrice || dbItem.basePrice);
      let itemAddonsTotal = 0;
      const addonsData: any[] = [];

      if (clientItem.addons && Array.isArray(clientItem.addons)) {
        for (const addonId of clientItem.addons) {
          const opt = await prisma.addonOption.findUnique({ where: { id: addonId } });
          if (opt) {
            itemAddonsTotal += Number(opt.price);
            addonsData.push({
              addonOptionId: opt.id,
              name: opt.name,
              price: Number(opt.price),
            });
          }
        }
      }

      const itemLineTotal = (unitPrice + itemAddonsTotal) * clientItem.quantity;
      subtotal += itemLineTotal;

      preparedItemsData.push({
        menuItemId: dbItem.id,
        stationId: dbItem.stationId,
        itemName: dbItem.name,
        basePrice: unitPrice + itemAddonsTotal,
        quantity: clientItem.quantity,
        subtotal: itemLineTotal,
        specialInstructions: clientItem.specialInstructions || null,
        itemStatus: "QUEUED",
        addons: addonsData.length ? { create: addonsData } : undefined,
      });
    }

    // Coupon discount calculation
    let discountAmount = 0;
    if (couponCode) {
      const coupon = await prisma.coupon.findFirst({
        where: {
          restaurantId: restaurant.id,
          code: couponCode.toUpperCase().trim(),
          isActive: true,
          validTo: { gte: new Date() },
        },
      });

      if (coupon && subtotal >= Number(coupon.minOrderAmount)) {
        if (coupon.discountType === "PERCENTAGE") {
          discountAmount = (subtotal * Number(coupon.discountValue)) / 100;
          if (coupon.maxDiscount && discountAmount > Number(coupon.maxDiscount)) {
            discountAmount = Number(coupon.maxDiscount);
          }
        } else {
          discountAmount = Number(coupon.discountValue);
        }
      }
    }

    // Tax calculation
    const cgstRate = settings?.isGstEnabled ? Number(settings.cgstRate) : 0;
    const sgstRate = settings?.isGstEnabled ? Number(settings.sgstRate) : 0;
    const taxableAmount = Math.max(0, subtotal - discountAmount);
    const taxAmount = (taxableAmount * (cgstRate + sgstRate)) / 100;

    const deliveryCharge = orderType === "DELIVERY" ? Number(branch?.deliveryFee || 40) : 0;
    const grandTotal = taxableAmount + taxAmount + deliveryCharge;

    // Generate readable order number
    const orderCount = await prisma.order.count({ where: { restaurantId: restaurant.id } });
    const orderNumber = `ORD-${1000 + orderCount + 1}`;

    // Create Order in transaction
    const newOrder = await prisma.order.create({
      data: {
        orderNumber,
        tenantId: tenant.id,
        restaurantId: restaurant.id,
        branchId: branch.id,
        tableId: table?.id || null,
        customerName: customerName || (table ? `Table ${table.tableNumber}` : "Walk-in Guest"),
        customerPhone: customerPhone || "9999999999",
        customerEmail: customerEmail || null,
        orderType: orderType || (table ? "DINE_IN" : "TAKEAWAY"),
        status: settings?.autoAcceptOrders ? "CONFIRMED" : "NEW",
        subtotal,
        taxAmount,
        discountAmount,
        deliveryCharge,
        grandTotal,
        paymentMethod: paymentMethod || "CASH",
        paymentStatus: paymentMethod === "ONLINE" ? "PENDING" : "PENDING",
        deliveryAddress,
        deliveryNotes,
        orderNotes,
        items: {
          create: preparedItemsData,
        },
        statusHistory: {
          create: {
            toStatus: settings?.autoAcceptOrders ? "CONFIRMED" : "NEW",
            actorRole: "CUSTOMER",
            note: table ? `Placed via QR at Table ${table.tableNumber}` : "Customer Online Checkout",
          },
        },
      },
      include: {
        items: { include: { addons: true } },
        table: true,
      },
    });

    // Update table status if occupied
    if (table) {
      await prisma.restaurantTable.update({
        where: { id: table.id },
        data: {
          status: "OCCUPIED",
          currentOrderId: newOrder.id,
        },
      });
    }

    // Trigger Notification for Kitchen & Admin
    await prisma.notification.create({
      data: {
        tenantId: tenant.id,
        restaurantId: restaurant.id,
        role: "KITCHEN_STAFF",
        title: `New ${newOrder.orderType} Order: ${orderNumber}`,
        message: `${newOrder.customerName} - ${newOrder.items.length} items (₹${grandTotal.toFixed(2)})`,
        type: "ORDER_NEW",
        linkUrl: "/kitchen",
      },
    });

    return NextResponse.json({
      success: true,
      order: newOrder,
      orderId: newOrder.id,
      orderNumber: newOrder.orderNumber,
    });
  } catch (error: any) {
    console.error("Order creation error:", error);
    return NextResponse.json({ error: error.message || "Failed to place order." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getSession();
    const body = await request.json();
    const { orderId, status, note, paymentStatus } = body;

    const existingOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: { table: true, items: true },
    });

    if (!existingOrder) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: status || undefined,
        paymentStatus: paymentStatus || undefined,
      },
    });

    // Append to status history
    if (status && status !== existingOrder.status) {
      await prisma.orderStatusHistory.create({
        data: {
          orderId,
          fromStatus: existingOrder.status,
          toStatus: status,
          actorRole: session?.role || "STAFF",
          actorName: session?.name || "Staff Member",
          note: note || `Status updated to ${status}`,
        },
      });

      // Update table if completed or cancelled
      if (existingOrder.tableId && (status === "COMPLETED" || status === "CANCELLED")) {
        await prisma.restaurantTable.update({
          where: { id: existingOrder.tableId },
          data: {
            status: "AVAILABLE",
            currentOrderId: null,
          },
        });
      }
    }

    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getSession();
    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get("orderId");

    if (!orderId) {
      return NextResponse.json({ error: "Order ID required" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { table: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Free table if occupied
    if (order.tableId) {
      await prisma.restaurantTable.update({
        where: { id: order.tableId },
        data: { status: "AVAILABLE", currentOrderId: null },
      });
    }

    // Cascade delete order records
    await prisma.$transaction([
      prisma.orderItemAddon.deleteMany({ where: { orderItem: { orderId } } }),
      prisma.orderItem.deleteMany({ where: { orderId } }),
      prisma.orderStatusHistory.deleteMany({ where: { orderId } }),
      prisma.paymentTransaction.deleteMany({ where: { orderId } }),
      prisma.invoice.deleteMany({ where: { orderId } }),
      prisma.order.delete({ where: { id: orderId } }),
    ]);

    return NextResponse.json({ success: true, message: "Order deleted successfully." });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

