/**
 * Thermal Receipt Printer Utility (58mm and 80mm ESC/POS compatible)
 */

export interface ReceiptData {
  restaurantName: string;
  address?: string;
  phone?: string;
  gstin?: string;
  invoiceNumber: string;
  orderNumber: string;
  date: string;
  orderType: string;
  tableNumber?: string;
  customerName?: string;
  customerPhone?: string;
  items: Array<{
    name: string;
    quantity: number;
    basePrice: number;
    subtotal: number;
    addons?: string[];
    specialInstructions?: string;
  }>;
  subtotal: number;
  cgst: number;
  sgst: number;
  discount: number;
  deliveryFee: number;
  grandTotal: number;
  paymentMethod: string;
  paymentStatus: string;
  footerNote?: string;
  width?: "58mm" | "80mm";
}

export function formatThermalReceipt(data: ReceiptData): string {
  const is58 = data.width === "58mm";
  const lineWidth = is58 ? 32 : 48;

  const center = (text: string) => {
    const pad = Math.max(0, Math.floor((lineWidth - text.length) / 2));
    return " ".repeat(pad) + text;
  };

  const line = "━".repeat(lineWidth);
  const dashed = "─".repeat(lineWidth);

  const row = (left: string, right: string) => {
    const space = lineWidth - left.length - right.length;
    if (space < 1) {
      return left.slice(0, lineWidth - right.length - 1) + " " + right;
    }
    return left + " ".repeat(space) + right;
  };

  const lines: string[] = [];

  // Header
  lines.push(center(data.restaurantName.toUpperCase()));
  if (data.address) lines.push(center(data.address.slice(0, lineWidth)));
  if (data.phone) lines.push(center(`Tel: ${data.phone}`));
  if (data.gstin) lines.push(center(`GSTIN: ${data.gstin}`));
  lines.push(line);

  // Meta
  lines.push(row(`INVOICE: ${data.invoiceNumber}`, `ORD: ${data.orderNumber}`));
  lines.push(row(`DATE: ${data.date}`, `TYPE: ${data.orderType}`));
  if (data.tableNumber) {
    lines.push(row(`TABLE: ${data.tableNumber}`, `CUST: ${data.customerName || "Counter Guest"}`));
  } else {
    lines.push(`CUST: ${data.customerName || "Counter Guest"}`);
  }
  if (data.customerPhone) {
    lines.push(`PHONE: ${data.customerPhone}`);
  }
  lines.push(dashed);

  // Item headers
  lines.push(row("ITEM [QTY x RATE]", "AMOUNT (INR)"));
  lines.push(dashed);

  // Items
  for (const item of data.items) {
    const itemTitle = `${item.name}`;
    const qtyRate = `  ${item.quantity} x ${item.basePrice.toFixed(2)}`;
    const amt = item.subtotal.toFixed(2);

    lines.push(itemTitle);
    lines.push(row(qtyRate, amt));

    if (item.addons && item.addons.length > 0) {
      lines.push(`  + ${item.addons.join(", ")}`);
    }
    if (item.specialInstructions) {
      lines.push(`  * ${item.specialInstructions}`);
    }
  }

  lines.push(dashed);

  // Financial summary
  lines.push(row("Subtotal:", `₹${data.subtotal.toFixed(2)}`));
  if (data.cgst > 0) lines.push(row("CGST (2.5%):", `₹${data.cgst.toFixed(2)}`));
  if (data.sgst > 0) lines.push(row("SGST (2.5%):", `₹${data.sgst.toFixed(2)}`));
  if (data.discount > 0) lines.push(row("Discount:", `-₹${data.discount.toFixed(2)}`));
  if (data.deliveryFee > 0) lines.push(row("Delivery Fee:", `₹${data.deliveryFee.toFixed(2)}`));

  lines.push(line);
  lines.push(row("GRAND TOTAL:", `₹${data.grandTotal.toFixed(2)}`));
  lines.push(line);

  // Payment
  lines.push(row(`PAYMENT: ${data.paymentMethod}`, `STATUS: ${data.paymentStatus}`));
  lines.push(line);

  // Footer
  lines.push(center(data.footerNote || "Thank you for dining with us!"));
  lines.push(center("Powered by RestaurantOS SaaS"));
  lines.push("\n\n\n"); // Feed for cutter

  return lines.join("\n");
}
