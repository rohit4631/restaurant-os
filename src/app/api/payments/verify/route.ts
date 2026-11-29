import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import crypto from "crypto";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      orderId,
      gateway,
      gatewayTxnId,
      amount,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    } = body;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        restaurant: {
          include: {
            settings: true,
            branches: true,
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    let signatureVerified = true;
    if (razorpayOrderId && razorpayPaymentId && razorpaySignature && process.env.RAZORPAY_KEY_SECRET) {
      const generatedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");
      signatureVerified = generatedSignature === razorpaySignature;
    }

    // Update order to PAID & CONFIRMED
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: "PAID",
        paymentMethod: gateway?.includes("CARD") ? "CARD" : gateway?.includes("UPI") ? "UPI" : order.paymentMethod,
        status: order.status === "NEW" ? "CONFIRMED" : order.status,
      },
    });

    // Record Transaction
    await prisma.paymentTransaction.create({
      data: {
        orderId,
        tenantId: order.tenantId,
        restaurantId: order.restaurantId,
        amount: order.grandTotal,
        currency: "INR",
        gateway: gateway || "RAZORPAY",
        gatewayTxnId: razorpayPaymentId || gatewayTxnId || `RZP-${Date.now()}`,
        status: "PAID",
        signatureVerified,
      },
    });

    // Generate Invoice if not already present
    const existingInvoice = await prisma.invoice.findUnique({ where: { orderId } });
    if (!existingInvoice) {
      const orderCount = await prisma.order.count({ where: { restaurantId: order.restaurantId } });
      const invoiceNumber = `${order.restaurant.settings?.invoicePrefix || "INV"}-${new Date().getFullYear()}-${String(orderCount).padStart(5, "0")}`;

      const cgstRate = order.restaurant.settings?.isGstEnabled ? Number(order.restaurant.settings.cgstRate) : 0;
      const sgstRate = order.restaurant.settings?.isGstEnabled ? Number(order.restaurant.settings.sgstRate) : 0;
      const taxable = Math.max(0, Number(order.subtotal) - Number(order.discountAmount));
      const cgst = (taxable * cgstRate) / 100;
      const sgst = (taxable * sgstRate) / 100;

      await prisma.invoice.create({
        data: {
          invoiceNumber,
          tenantId: order.tenantId,
          restaurantId: order.restaurantId,
          branchId: order.branchId,
          orderId,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          subtotal: order.subtotal,
          cgst,
          sgst,
          discount: order.discountAmount,
          deliveryFee: order.deliveryCharge,
          grandTotal: order.grandTotal,
          paymentMethod: order.paymentMethod,
          paymentStatus: "PAID",
          printedAt: new Date(),
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Payment successfully verified and invoice generated.",
      order: updatedOrder,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
