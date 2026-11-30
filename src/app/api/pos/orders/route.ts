import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession, resolveTenantId } from "@/lib/auth";
import { formatThermalReceipt } from "@/lib/receipt-generator";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    const { searchParams } = new URL(request.url);
    const tenantSlug = searchParams.get("tenantSlug");
    const queryTenantId = searchParams.get("tenantId");

    let tenantId = await resolveTenantId(session || ({} as any), queryTenantId);
    if (!tenantId && tenantSlug) {
      const t = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
      tenantId = t?.id || null;
    }

    if (!tenantId) {
      return NextResponse.json({ error: "Tenant context required." }, { status: 400 });
    }

    const orders = await prisma.order.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      take: 40,
      include: {
        table: true,
        items: {
          include: { addons: true },
        },
        invoice: true,
        restaurant: {
          include: { branches: true, settings: true },
        },
      },
    });

    return NextResponse.json({ orders });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getSession();
    const body = await request.json();
    const { orderId, paymentMethod, paymentStatus, tenderedAmount } = body;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        table: true,
        items: { include: { addons: true } },
        restaurant: { include: { branches: true, settings: true } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: paymentStatus || "PAID",
        paymentMethod: paymentMethod || order.paymentMethod,
        status: order.status === "NEW" ? "CONFIRMED" : order.status,
      },
    });

    // Create or update invoice
    const branch = order.restaurant.branches[0];
    const settings = order.restaurant.settings;
    const invoiceNumber = `${settings?.invoicePrefix || "INV"}-${new Date().getFullYear()}-${order.orderNumber.replace(/\D/g, "")}`;

    const invoice = await prisma.invoice.upsert({
      where: { orderId: order.id },
      create: {
        invoiceNumber,
        tenantId: order.tenantId,
        restaurantId: order.restaurantId,
        branchId: branch?.id || order.branchId,
        orderId: order.id,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        subtotal: order.subtotal,
        cgst: Number(order.taxAmount) / 2,
        sgst: Number(order.taxAmount) / 2,
        discount: order.discountAmount,
        grandTotal: order.grandTotal,
        paymentMethod: paymentMethod || order.paymentMethod,
        paymentStatus: paymentStatus || "PAID",
        printedAt: new Date(),
      },
      update: {
        paymentStatus: paymentStatus || "PAID",
        paymentMethod: paymentMethod || order.paymentMethod,
        printedAt: new Date(),
      },
    });

    // Format receipt
    const receiptItems = order.items.map((it) => ({
      name: it.itemName,
      quantity: it.quantity,
      basePrice: Number(it.basePrice),
      subtotal: Number(it.subtotal),
      addons: it.addons.map((a) => a.name),
      specialInstructions: it.specialInstructions || undefined,
    }));

    const cleanPhone =
      order.customerPhone && order.customerPhone !== "Walk-in" && order.customerPhone !== "9999999999"
        ? order.customerPhone
        : undefined;

    const receiptPayload = {
      restaurantName: order.restaurant.name,
      address: branch?.address || "",
      phone: branch?.phone || undefined,
      gstin: settings?.gstNumber || undefined,
      invoiceNumber: invoice.invoiceNumber,
      orderNumber: order.orderNumber,
      date: new Date().toLocaleString(),
      orderType: order.orderType,
      tableNumber: order.table?.tableNumber || undefined,
      customerName: order.customerName,
      customerPhone: cleanPhone,
      items: receiptItems,
      subtotal: Number(order.subtotal),
      cgst: Number(order.taxAmount) / 2,
      sgst: Number(order.taxAmount) / 2,
      discount: Number(order.discountAmount),
      deliveryFee: Number(order.deliveryCharge),
      grandTotal: Number(order.grandTotal),
      paymentMethod: paymentMethod || order.paymentMethod,
      paymentStatus: paymentStatus || "PAID",
      footerNote: settings?.invoiceFooterNote || undefined,
      width: ((settings?.receiptSize as any) || "80mm") as "58mm" | "80mm",
    };

    const receiptText = formatThermalReceipt(receiptPayload);

    return NextResponse.json({
      success: true,
      order: updatedOrder,
      invoice,
      receiptText,
      receiptPayload,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const body = await request.json();
    const {
      tenantSlug,
      tableId,
      customerName,
      customerPhone,
      orderType,
      items,
      paymentMethod,
      paymentStatus,
      discountAmount,
      tenderedAmount,
      notes,
    } = body;

    let tenantId = session?.tenantId;
    if (!tenantId && tenantSlug) {
      const tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
      tenantId = tenant?.id;
    }

    if (!tenantId) {
      return NextResponse.json({ error: "Tenant context required." }, { status: 400 });
    }

    const restaurant = await prisma.restaurant.findFirst({
      where: { tenantId },
      include: {
        branches: true,
        settings: true,
      },
    });

    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    const branch = restaurant.branches[0];
    const settings = restaurant.settings;

    // Calculate item pricing
    let subtotal = 0;
    const preparedItemsData: any[] = [];
    const receiptItems: any[] = [];

    for (const it of items) {
      const qty = Math.max(1, Number(it.quantity) || 1);

      let customExtrasSum = 0;
      const customExtrasNames: string[] = [];
      const customExtrasData: any[] = [];
      if (it.customExtras && Array.isArray(it.customExtras)) {
        for (const ex of it.customExtras) {
          const exName = String(ex?.name || "").trim();
          const exPrice = Math.max(0, Number(ex?.price) || 0);
          if (exName) {
            customExtrasSum += exPrice;
            customExtrasNames.push(exPrice > 0 ? `${exName} (₹${exPrice.toFixed(0)})` : exName);
            customExtrasData.push({
              addonOptionId: null,
              name: exName,
              price: exPrice,
            });
          }
        }
      }

      if (it.isCustom || !it.menuItemId) {
        const customName = String(it.name || "Custom Item").trim();
        const hasManualPrice = it.manualPrice !== undefined && it.manualPrice !== null && !Number.isNaN(Number(it.manualPrice));
        const customBasePrice = hasManualPrice
          ? Math.max(0, Number(it.manualPrice))
          : Math.max(0, Number(it.basePrice) || 0);
        const effectiveUnit = hasManualPrice ? customBasePrice + customExtrasSum : customBasePrice;
        const lineTotal = effectiveUnit * qty;
        subtotal += lineTotal;

        preparedItemsData.push({
          menuItemId: null,
          stationId: null,
          itemName: customName,
          basePrice: effectiveUnit,
          quantity: qty,
          subtotal: lineTotal,
          specialInstructions: it.specialInstructions || null,
          itemStatus: "QUEUED",
          addons: customExtrasData.length ? { create: customExtrasData } : undefined,
        });

        receiptItems.push({
          name: customName,
          quantity: qty,
          basePrice: effectiveUnit,
          subtotal: lineTotal,
          addons: customExtrasNames,
          specialInstructions: it.specialInstructions || undefined,
        });
        continue;
      }

      const dbItem = await prisma.menuItem.findUnique({ where: { id: it.menuItemId } });
      if (!dbItem) continue;

      const hasManualPrice = it.manualPrice !== undefined && it.manualPrice !== null && !Number.isNaN(Number(it.manualPrice));
      const unitPrice = hasManualPrice
        ? Math.max(0, Number(it.manualPrice))
        : Number(dbItem.discountedPrice || dbItem.basePrice);
      let addonsSum = 0;
      const addonsNames: string[] = [];
      const addonsData: any[] = [];

      if (it.addons && Array.isArray(it.addons)) {
        for (const addId of it.addons) {
          const opt = await prisma.addonOption.findUnique({ where: { id: addId } });
          if (opt) {
            addonsSum += Number(opt.price);
            addonsNames.push(opt.name);
            addonsData.push({
              addonOptionId: opt.id,
              name: opt.name,
              price: Number(opt.price),
            });
          }
        }
      }

      const allAddonsData = [...addonsData, ...customExtrasData];
      const allAddonsNames = [...addonsNames, ...customExtrasNames];
      const effectiveUnit = unitPrice + addonsSum + customExtrasSum;
      const lineTotal = effectiveUnit * qty;
      subtotal += lineTotal;

      preparedItemsData.push({
        menuItemId: dbItem.id,
        stationId: dbItem.stationId,
        itemName: dbItem.name,
        basePrice: effectiveUnit,
        quantity: qty,
        subtotal: lineTotal,
        specialInstructions: it.specialInstructions || null,
        itemStatus: "QUEUED",
        addons: allAddonsData.length ? { create: allAddonsData } : undefined,
      });

      receiptItems.push({
        name: dbItem.name,
        quantity: qty,
        basePrice: effectiveUnit,
        subtotal: lineTotal,
        addons: allAddonsNames,
        specialInstructions: it.specialInstructions || undefined,
      });
    }

    if (preparedItemsData.length === 0) {
      return NextResponse.json({ error: "No valid items in order." }, { status: 400 });
    }

    const discount = Number(discountAmount) || 0;
    const taxable = Math.max(0, subtotal - discount);
    const cgstRate = settings?.isGstEnabled ? Number(settings.cgstRate) : 0;
    const sgstRate = settings?.isGstEnabled ? Number(settings.sgstRate) : 0;
    const cgst = (taxable * cgstRate) / 100;
    const sgst = (taxable * sgstRate) / 100;
    const taxTotal = cgst + sgst;
    const grandTotal = taxable + taxTotal;

    const orderCount = await prisma.order.count({ where: { restaurantId: restaurant.id } });
    const orderNumber = `POS-${1000 + orderCount + 1}`;
    const invoiceNumber = `${settings?.invoicePrefix || "INV"}-${new Date().getFullYear()}-${String(orderCount + 1).padStart(5, "0")}`;

    const effectivePaymentStatus = paymentStatus || "PAID";
    const cleanCustomerName = (customerName || "").trim() || "Counter Guest";
    const cleanCustomerPhone = (customerPhone || "").trim();

    // Create Order
    const order = await prisma.order.create({
      data: {
        orderNumber,
        tenantId,
        restaurantId: restaurant.id,
        branchId: branch.id,
        tableId: tableId || null,
        customerName: cleanCustomerName,
        customerPhone: cleanCustomerPhone || "Walk-in",
        orderType: orderType || "DINE_IN",
        status: effectivePaymentStatus === "PAID" ? "CONFIRMED" : "NEW",
        subtotal,
        taxAmount: taxTotal,
        discountAmount: discount,
        deliveryCharge: 0,
        grandTotal,
        paymentMethod: paymentMethod || "CASH",
        paymentStatus: effectivePaymentStatus,
        orderNotes: notes,
        items: {
          create: preparedItemsData,
        },
        statusHistory: {
          create: {
            toStatus: effectivePaymentStatus === "PAID" ? "CONFIRMED" : "NEW",
            actorRole: session?.role || "CASHIER",
            actorName: session?.name || "POS Terminal",
            note: `POS Order created with ${paymentMethod || "CASH"} (₹${grandTotal.toFixed(2)})`,
          },
        },
      },
    });

    // Create Invoice if Paid
    let invoice = null;
    if (effectivePaymentStatus === "PAID") {
      invoice = await prisma.invoice.create({
        data: {
          invoiceNumber,
          tenantId,
          restaurantId: restaurant.id,
          branchId: branch.id,
          orderId: order.id,
          customerName: cleanCustomerName,
          customerPhone: cleanCustomerPhone || null,
          subtotal,
          cgst,
          sgst,
          discount,
          grandTotal,
          paymentMethod: paymentMethod || "CASH",
          paymentStatus: "PAID",
          printedAt: new Date(),
        },
      });

      // Also record payment transaction
      await prisma.paymentTransaction.create({
        data: {
          orderId: order.id,
          tenantId,
          restaurantId: restaurant.id,
          amount: grandTotal,
          currency: "INR",
          gateway: paymentMethod || "CASH",
          status: "PAID",
          signatureVerified: true,
        },
      });
    }

    // Generate formatted thermal receipt
    let tableNum = "";
    if (tableId) {
      const t = await prisma.restaurantTable.findUnique({ where: { id: tableId } });
      tableNum = t?.tableNumber || "";
    }

    const receiptPayload = {
      restaurantName: restaurant.name,
      address: branch.address,
      phone: branch.phone || undefined,
      gstin: settings?.gstNumber || undefined,
      invoiceNumber: invoice?.invoiceNumber || invoiceNumber,
      orderNumber,
      date: new Date().toLocaleString(),
      orderType: orderType || "DINE_IN",
      tableNumber: tableNum || undefined,
      customerName: cleanCustomerName,
      customerPhone: cleanCustomerPhone || undefined,
      items: receiptItems,
      subtotal,
      cgst,
      sgst,
      discount,
      deliveryFee: 0,
      grandTotal,
      paymentMethod: paymentMethod || "CASH",
      paymentStatus: effectivePaymentStatus,
      footerNote: settings?.invoiceFooterNote || undefined,
      width: ((settings?.receiptSize as any) || "80mm") as "58mm" | "80mm",
    };

    const receiptText = formatThermalReceipt(receiptPayload);

    return NextResponse.json({
      success: true,
      order,
      invoice,
      receiptText,
      receiptPayload,
    });
  } catch (error: any) {
    console.error("POS order error:", error);
    return NextResponse.json({ error: error.message || "Failed to process POS bill." }, { status: 500 });
  }
}
