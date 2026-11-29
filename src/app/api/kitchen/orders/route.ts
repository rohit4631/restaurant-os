import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getSession();
  const { searchParams } = new URL(request.url);
  const tenantSlug = searchParams.get("tenantSlug");
  const stationId = searchParams.get("stationId");

  let tenantId = session?.tenantId;
  if (!tenantId && tenantSlug) {
    const tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
    tenantId = tenant?.id;
  }

  if (!tenantId) {
    return NextResponse.json({ error: "Tenant context required." }, { status: 400 });
  }

  const [orders, stations, branch] = await Promise.all([
    prisma.order.findMany({
      where: {
        tenantId,
        status: { in: ["NEW", "CONFIRMED", "PREPARING", "READY"] },
      },
      orderBy: { createdAt: "asc" },
      include: {
        table: true,
        items: {
          include: {
            addons: true,
            station: true,
          },
        },
      },
    }),
    prisma.kitchenStation.findMany({
      where: { tenantId },
      orderBy: { displayOrder: "asc" },
    }),
    prisma.restaurantBranch.findFirst({
      where: { tenantId },
      select: { openingTime: true, closingTime: true },
    }),
  ]);

  // Filter items by station if specified
  const now = Date.now();
  const ordersWithMeta = orders.map((order) => {
    const elapsedMinutes = Math.floor((now - new Date(order.createdAt).getTime()) / 60000);
    const isOverdue = elapsedMinutes > (order.estimatedPrepTime || 20);

    // Filter items if specific station requested
    let relevantItems = order.items;
    if (stationId && stationId !== "ALL") {
      relevantItems = order.items.filter((it) => it.stationId === stationId);
    }

    return {
      ...order,
      elapsedMinutes,
      isOverdue,
      items: relevantItems,
    };
  }).filter((o) => o.items.length > 0);

  return NextResponse.json({
    orders: ordersWithMeta,
    stations,
    operatingHours: {
      open: branch?.openingTime || "11:00",
      close: branch?.closingTime || "23:30",
    },
  });
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const body = await request.json();
    const { orderId, orderItemId, newStatus, action } = body;

    if (action === "ITEM_STATUS" && orderItemId) {
      const updatedItem = await prisma.orderItem.update({
        where: { id: orderItemId },
        data: {
          itemStatus: newStatus,
          startedPrepAt: newStatus === "PREPARING" ? new Date() : undefined,
          completedPrepAt: newStatus === "READY" ? new Date() : undefined,
        },
      });

      return NextResponse.json({ success: true, item: updatedItem });
    }

    if (action === "ORDER_READY" && orderId) {
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: { status: "READY" },
      });

      // Update all item statuses
      await prisma.orderItem.updateMany({
        where: { orderId },
        data: { itemStatus: "READY", completedPrepAt: new Date() },
      });

      await prisma.orderStatusHistory.create({
        data: {
          orderId,
          toStatus: "READY",
          actorRole: session?.role || "KITCHEN_STAFF",
          actorName: session?.name || "Kitchen Chef",
          note: "Order prepared and marked READY by Chef",
        },
      });

      return NextResponse.json({ success: true, order: updatedOrder });
    }

    if (action === "ORDER_START" && orderId) {
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: { status: "PREPARING" },
      });

      await prisma.orderItem.updateMany({
        where: { orderId },
        data: { itemStatus: "PREPARING", startedPrepAt: new Date() },
      });

      await prisma.orderStatusHistory.create({
        data: {
          orderId,
          toStatus: "PREPARING",
          actorRole: session?.role || "KITCHEN_STAFF",
          actorName: session?.name || "Kitchen Chef",
          note: "Cooking started by Kitchen Staff",
        },
      });

      return NextResponse.json({ success: true, order: updatedOrder });
    }

    if (action === "ORDER_COMPLETE" && orderId) {
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: { status: "COMPLETED" },
      });

      await prisma.orderItem.updateMany({
        where: { orderId },
        data: { itemStatus: "COMPLETED" },
      });

      await prisma.orderStatusHistory.create({
        data: {
          orderId,
          toStatus: "COMPLETED",
          actorRole: session?.role || "KITCHEN_STAFF",
          actorName: session?.name || "Kitchen Chef",
          note: "Order marked SERVED & COMPLETED",
        },
      });

      // If dining table was attached, mark table available
      if (updatedOrder.tableId) {
        await prisma.restaurantTable.update({
          where: { id: updatedOrder.tableId },
          data: { status: "AVAILABLE", currentOrderId: null },
        });
      }

      return NextResponse.json({ success: true, order: updatedOrder });
    }

    return NextResponse.json({ error: "Invalid kitchen action." }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
