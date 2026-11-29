import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest } from "@/lib/auth";

export async function GET() {
  const auth = await authenticateRequest();
  if (auth.error || !auth.session?.isSuperAdmin) {
    return NextResponse.json({ error: "Access denied. Super Admin required." }, { status: 403 });
  }

  try {
    const [
      totalRestaurants,
      activeRestaurants,
      pendingApprovals,
      totalBranches,
      totalOrders,
      orderMetrics,
      tenants,
      plans,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.tenant.count(),
      prisma.tenant.count({ where: { status: "ACTIVE" } }),
      prisma.tenant.count({ where: { isApproved: false } }),
      prisma.restaurantBranch.count(),
      prisma.order.count(),
      prisma.order.aggregate({
        _sum: {
          grandTotal: true,
        },
      }),
      prisma.tenant.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          plan: true,
          restaurants: {
            include: {
              branches: true,
              _count: {
                select: {
                  orders: true,
                  menuItems: true,
                },
              },
            },
          },
        },
      }),
      prisma.subscriptionPlan.findMany({
        include: {
          _count: {
            select: { tenants: true },
          },
        },
      }),
      prisma.platformAuditLog.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    // Calculate platform SaaS subscription MRR
    let monthlySubscriptionRevenue = 0;
    for (const plan of plans) {
      monthlySubscriptionRevenue += Number(plan.priceMonthly) * plan._count.tenants;
    }

    const totalRestaurantSalesRevenue = Number(orderMetrics._sum.grandTotal || 0);

    // Calculate revenue for each individual restaurant tenant
    const tenantRevenues = await prisma.order.groupBy({
      by: ["tenantId"],
      _sum: {
        grandTotal: true,
      },
    });

    const revenueMap = new Map<string, number>();
    for (const tr of tenantRevenues) {
      if (tr.tenantId) revenueMap.set(tr.tenantId, Number(tr._sum.grandTotal || 0));
    }

    const enrichedTenants = tenants.map((t) => ({
      ...t,
      totalSalesRevenue: revenueMap.get(t.id) || 0,
    }));

    return NextResponse.json({
      metrics: {
        totalRestaurants,
        activeRestaurants,
        pendingApprovals,
        totalBranches,
        totalOrders,
        totalRestaurantSalesRevenue,
        monthlySubscriptionRevenue,
      },
      tenants: enrichedTenants,
      plans,
      recentAuditLogs,
    });
  } catch (error: any) {
    console.error("Super Admin Dashboard error:", error);
    return NextResponse.json({ error: "Failed to load super admin data." }, { status: 500 });
  }
}
