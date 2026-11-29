import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest } from "@/lib/auth";

export async function GET() {
  const auth = await authenticateRequest();
  if (auth.error || !auth.session?.isSuperAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const logs = await prisma.platformAuditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      tenant: {
        select: { name: true, slug: true },
      },
    },
  });

  return NextResponse.json({ logs });
}
