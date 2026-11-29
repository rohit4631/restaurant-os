import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest, hashPassword } from "@/lib/auth";

export async function GET(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "SUPER_ADMIN"]);
  if (auth.error || (!auth.session?.tenantId && !auth.session?.isSuperAdmin)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const tenantId = (auth.session.isSuperAdmin && searchParams.get("tenantId")) || auth.session.tenantId;

  const staff = await prisma.tenantUser.findMany({
    where: { tenantId: tenantId! },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatarUrl: true,
        },
      },
    },
  });

  return NextResponse.json({ staff });
}

export async function POST(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "SUPER_ADMIN"]);
  if (auth.error || !auth.session?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { name, email, phone, role, password, permissions } = body;

    if (!name || !email || !role || !password) {
      return NextResponse.json({ error: "Name, email, role and password are required." }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);

    // Find or create User
    let user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name,
          email: email.toLowerCase().trim(),
          phone,
          passwordHash,
        },
      });
    }

    // Check if already assigned to this tenant
    const existingAssignment = await prisma.tenantUser.findUnique({
      where: {
        tenantId_userId: {
          tenantId: auth.session.tenantId,
          userId: user.id,
        },
      },
    });

    if (existingAssignment) {
      return NextResponse.json({ error: "User is already an employee in this restaurant." }, { status: 400 });
    }

    const tenantUser = await prisma.tenantUser.create({
      data: {
        tenantId: auth.session.tenantId,
        userId: user.id,
        role,
        permissions: permissions || ["STANDARD"],
        isActive: true,
      },
      include: {
        user: true,
      },
    });

    return NextResponse.json({ success: true, staff: tenantUser });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "SUPER_ADMIN"]);
  if (auth.error || !auth.session?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, role, isActive, permissions } = body;

    const updated = await prisma.tenantUser.update({
      where: { id },
      data: {
        role: role || undefined,
        isActive: isActive !== undefined ? isActive : undefined,
        permissions: permissions !== undefined ? permissions : undefined,
      },
      include: { user: true },
    });

    return NextResponse.json({ success: true, staff: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "SUPER_ADMIN"]);
  if (auth.error || !auth.session?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  await prisma.tenantUser.deleteMany({
    where: { id, tenantId: auth.session.tenantId },
  });

  return NextResponse.json({ success: true });
}
