import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { code, tenantSlug, subtotal } = body;

    if (!code || !tenantSlug) {
      return NextResponse.json({ error: "Coupon code and tenant slug required." }, { status: 400 });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { slug: tenantSlug },
      include: { restaurants: true },
    });

    if (!tenant || !tenant.restaurants.length) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    const restaurant = tenant.restaurants[0];

    const coupon = await prisma.coupon.findFirst({
      where: {
        restaurantId: restaurant.id,
        code: code.toUpperCase().trim(),
        isActive: true,
        validTo: { gte: new Date() },
      },
    });

    if (!coupon) {
      return NextResponse.json({ valid: false, message: "Invalid or expired coupon code." }, { status: 400 });
    }

    const currentSubtotal = Number(subtotal) || 0;
    if (currentSubtotal < Number(coupon.minOrderAmount)) {
      return NextResponse.json({
        valid: false,
        message: `Minimum order amount of ₹${coupon.minOrderAmount} required for this coupon.`,
      }, { status: 400 });
    }

    let discount = 0;
    if (coupon.discountType === "PERCENTAGE") {
      discount = (currentSubtotal * Number(coupon.discountValue)) / 100;
      if (coupon.maxDiscount && discount > Number(coupon.maxDiscount)) {
        discount = Number(coupon.maxDiscount);
      }
    } else {
      discount = Number(coupon.discountValue);
    }

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      discountAmount: Math.round(discount),
      message: `Coupon applied: Saved ₹${Math.round(discount)}!`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
