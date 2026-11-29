import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { formatThermalReceipt } from "@/lib/receipt-generator";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("orderId");
  const invoiceNumber = searchParams.get("invoiceNumber");

  if (!orderId && !invoiceNumber) {
    return NextResponse.json({ error: "orderId or invoiceNumber is required." }, { status: 400 });
  }

  const invoice = await prisma.invoice.findFirst({
    where: {
      orderId: orderId || undefined,
      invoiceNumber: invoiceNumber || undefined,
    },
    include: {
      restaurant: {
        include: { settings: true },
      },
      branch: true,
      order: {
        include: {
          table: true,
          items: {
            include: { addons: true },
          },
        },
      },
    },
  });

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }

  const receiptText = formatThermalReceipt({
    restaurantName: invoice.restaurant.name,
    address: invoice.branch.address,
    phone: invoice.branch.phone || undefined,
    gstin: invoice.restaurant.settings?.gstNumber || undefined,
    invoiceNumber: invoice.invoiceNumber,
    orderNumber: invoice.order.orderNumber,
    date: new Date(invoice.createdAt).toLocaleString(),
    orderType: invoice.order.orderType,
    tableNumber: invoice.order.table?.tableNumber || undefined,
    customerName: invoice.customerName,
    items: invoice.order.items.map((it) => ({
      name: it.itemName,
      quantity: it.quantity,
      basePrice: Number(it.basePrice),
      subtotal: Number(it.subtotal),
      addons: it.addons.map((a) => a.name),
    })),
    subtotal: Number(invoice.subtotal),
    cgst: Number(invoice.cgst),
    sgst: Number(invoice.sgst),
    discount: Number(invoice.discount),
    deliveryFee: Number(invoice.deliveryFee),
    grandTotal: Number(invoice.grandTotal),
    paymentMethod: invoice.paymentMethod,
    paymentStatus: invoice.paymentStatus,
    footerNote: invoice.restaurant.settings?.invoiceFooterNote || undefined,
    width: (invoice.restaurant.settings?.receiptSize as any) || "80mm",
  });

  return NextResponse.json({ invoice, receiptText });
}
