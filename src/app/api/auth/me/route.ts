import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        isSuperAdmin: true,
      },
    });

    if (!user) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
    }

    let tenant = null;
    let restaurant = null;

    if (session.tenantId) {
      tenant = await prisma.tenant.findUnique({
        where: { id: session.tenantId },
        include: {
          plan: true,
          restaurants: {
            include: {
              settings: true,
              branches: true,
            },
          },
        },
      });
      restaurant = tenant?.restaurants?.[0] || null;
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        ...user,
        role: session.role,
        tenantId: session.tenantId,
        tenantSlug: session.tenantSlug,
        permissions: session.permissions,
        branchId: session.branchId,
        tenant,
        restaurant,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: "Session validation error" }, { status: 500 });
  }
}
