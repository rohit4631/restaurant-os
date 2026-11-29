import { NextResponse } from "next/server";
import Razorpay from "razorpay";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { amount, currency = "INR", orderId, customerName } = body;

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json({ error: "Razorpay keys not configured." }, { status: 500 });
    }

    const instance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    // Amount in paise
    const amountInPaise = Math.round(Number(amount) * 100);

    const razorpayOrder = await instance.orders.create({
      amount: amountInPaise,
      currency,
      receipt: (orderId || `rcpt_${Date.now()}`).slice(0, 40),
      notes: {
        orderId: orderId || "",
        customerName: customerName || "Guest",
      },
    });

    return NextResponse.json({
      success: true,
      order: razorpayOrder,
      keyId,
    });
  } catch (err: any) {
    console.error("Razorpay order error:", err);
    return NextResponse.json({ error: err.message || "Failed to initialize Razorpay order" }, { status: 500 });
  }
}
