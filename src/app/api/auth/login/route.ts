import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { comparePassword, signJwtToken, AUTH_COOKIE_NAME } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, tenantSlug } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: {
        tenantUsers: {
          include: {
            tenant: {
              include: {
                restaurants: true,
                plan: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const isValidPassword = await comparePassword(password, user.passwordHash);
    if (!isValidPassword) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // Determine target tenant & role
    let activeTenantUser = null;
    if (tenantSlug) {
      activeTenantUser = user.tenantUsers.find((tu) => tu.tenant.slug === tenantSlug);
    } else if (user.tenantUsers.length > 0) {
      activeTenantUser = user.tenantUsers[0];
    }

    const sessionPayload = {
      userId: user.id,
      email: user.email,
      name: user.name,
      isSuperAdmin: user.isSuperAdmin,
      tenantId: activeTenantUser?.tenantId || null,
      tenantSlug: activeTenantUser?.tenant?.slug || null,
      role: user.isSuperAdmin ? ("SUPER_ADMIN" as const) : activeTenantUser?.role || null,
      permissions: (activeTenantUser?.permissions as string[]) || (user.isSuperAdmin ? ["ALL"] : []),
      branchId: activeTenantUser?.branchId || null,
    };

    const token = signJwtToken(sessionPayload);

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isSuperAdmin: user.isSuperAdmin,
        role: sessionPayload.role,
        tenantSlug: sessionPayload.tenantSlug,
        tenantName: activeTenantUser?.tenant?.name || null,
        restaurant: activeTenantUser?.tenant?.restaurants?.[0] || null,
      },
      token,
    });

    // Set secure HTTP-only cookie
    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;
  } catch (error: any) {
    console.error("Login API error:", error);
    return NextResponse.json(
      { error: "Authentication server error." },
      { status: 500 }
    );
  }
}
