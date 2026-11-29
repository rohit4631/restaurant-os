import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const plans = await prisma.subscriptionPlan.findMany({
    orderBy: { priceMonthly: "asc" },
    include: {
      _count: {
        select: { tenants: true },
      },
    },
  });

  return NextResponse.json({ plans });
}

export async function PUT(request: Request) {
  const auth = await authenticateRequest();
  if (auth.error || !auth.session?.isSuperAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, priceMonthly, priceYearly, maxBranches, maxStaff, maxMenuItems, aiScanLimit } = body;

    const updated = await prisma.subscriptionPlan.update({
      where: { id },
      data: {
        priceMonthly: priceMonthly !== undefined ? priceMonthly : undefined,
        priceYearly: priceYearly !== undefined ? priceYearly : undefined,
        maxBranches: maxBranches !== undefined ? maxBranches : undefined,
        maxStaff: maxStaff !== undefined ? maxStaff : undefined,
        maxMenuItems: maxMenuItems !== undefined ? maxMenuItems : undefined,
        aiScanLimit: aiScanLimit !== undefined ? aiScanLimit : undefined,
      },
    });

    return NextResponse.json({ success: true, plan: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
