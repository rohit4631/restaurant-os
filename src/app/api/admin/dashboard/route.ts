import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest, resolveTenantId } from "@/lib/auth";

export async function GET(request: Request) {
  const auth = await authenticateRequest();
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: "Access denied. Restaurant Admin required." }, { status: 403 });
  }

  // Support super admin viewing specific tenant or tenant user viewing their own
  const { searchParams } = new URL(request.url);
  const queryTenantId = searchParams.get("tenantId");
  const tenantId = await resolveTenantId(auth.session, queryTenantId);

  if (!tenantId) {
    return NextResponse.json({ error: "No restaurant tenant associated with this session." }, { status: 400 });
  }

  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      restaurant,
      todayOrders,
      activeOrdersCount,
      completedOrdersCount,
      allOrders,
      topItemsData,
      tables,
    ] = await Promise.all([
      prisma.restaurant.findFirst({
        where: { tenantId },
        include: {
          branches: true,
          settings: true,
        },
      }),
      prisma.order.findMany({
        where: {
          tenantId,
          createdAt: { gte: todayStart },
        },
      }),
      prisma.order.count({
        where: {
          tenantId,
          status: { in: ["NEW", "CONFIRMED", "PREPARING", "READY"] },
        },
      }),
      prisma.order.count({
        where: {
          tenantId,
          status: "COMPLETED",
        },
      }),
      prisma.order.findMany({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          table: true,
          items: true,
        },
      }),
      prisma.orderItem.groupBy({
        by: ["itemName"],
        where: {
          order: { tenantId },
        },
        _sum: {
          quantity: true,
          subtotal: true,
        },
        orderBy: {
          _sum: {
            quantity: "desc",
          },
        },
        take: 5,
      }),
      prisma.restaurantTable.findMany({
        where: { tenantId },
        include: { section: true },
      }),
    ]);

    // Financial aggregates for today
    const todaySales = todayOrders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((acc, curr) => acc + Number(curr.grandTotal), 0);

    const avgOrderValue = todayOrders.length > 0 ? todaySales / todayOrders.length : 0;

    // Status breakdown
    const statusCounts = {
      NEW: todayOrders.filter((o) => o.status === "NEW").length,
      PREPARING: todayOrders.filter((o) => o.status === "PREPARING").length,
      READY: todayOrders.filter((o) => o.status === "READY").length,
      COMPLETED: todayOrders.filter((o) => o.status === "COMPLETED").length,
      CANCELLED: todayOrders.filter((o) => o.status === "CANCELLED").length,
    };

    // 7-day revenue trend
    const last7Days: { date: string; sales: number; orders: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStart = new Date(d);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(d);
      dayEnd.setHours(23, 59, 59, 999);

      const dayOrders = await prisma.order.findMany({
        where: {
          tenantId,
          createdAt: { gte: dayStart, lte: dayEnd },
          status: { not: "CANCELLED" },
        },
      });

      const daySales = dayOrders.reduce((sum, o) => sum + Number(o.grandTotal), 0);
      last7Days.push({
        date: dayStart.toLocaleDateString("en-US", { weekday: "short" }),
        sales: daySales,
        orders: dayOrders.length,
      });
    }

    return NextResponse.json({
      restaurant,
      kpis: {
        todaySales,
        todayOrdersCount: todayOrders.length,
        activeOrdersCount,
        completedOrdersCount,
        avgOrderValue: Math.round(avgOrderValue),
      },
      statusCounts,
      recentOrders: allOrders,
      topSellingItems: topItemsData.map((it) => ({
        name: it.itemName,
        soldQuantity: it._sum.quantity || 0,
        revenue: Number(it._sum.subtotal || 0),
      })),
      revenueTrend: last7Days,
      tables,
    });
  } catch (error: any) {
    console.error("Restaurant Dashboard error:", error);
    return NextResponse.json({ error: error.message || "Failed to load dashboard." }, { status: 500 });
  }
}
