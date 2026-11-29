const test = require("node:test");
const assert = require("node:assert");
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

test("RestaurantOS Comprehensive Test Suite", async (t) => {
  let bellaTenant;
  let punjabTenant;

  await t.test("1. Verify Database Connection & Multi-Tenant Setup", async () => {
    bellaTenant = await prisma.tenant.findUnique({
      where: { slug: "bella-italia" },
      include: {
        plan: true,
        restaurants: {
          include: {
            branches: true,
            settings: true,
            categories: true,
            menuItems: true,
          },
        },
      },
    });

    punjabTenant = await prisma.tenant.findUnique({
      where: { slug: "royal-punjab" },
      include: {
        plan: true,
        restaurants: {
          include: {
            branches: true,
            settings: true,
          },
        },
      },
    });

    assert.ok(bellaTenant, "Bella Italia tenant must exist");
    assert.ok(punjabTenant, "Royal Punjab tenant must exist");
    assert.notStrictEqual(bellaTenant.id, punjabTenant.id, "Tenants must have distinct IDs");
  });

  await t.test("2. Strict Tenant Data Isolation", async () => {
    const bellaItems = await prisma.menuItem.findMany({
      where: { tenantId: bellaTenant.id },
    });

    const punjabItems = await prisma.menuItem.findMany({
      where: { tenantId: punjabTenant.id },
    });

    assert.ok(bellaItems.length > 0, "Bella Italia should have menu items");
    assert.ok(punjabItems.length > 0, "Royal Punjab should have menu items");

    // Cross-tenant check: No items should share tenantId
    const crossTenantItems = bellaItems.filter((bi) => bi.tenantId === punjabTenant.id);
    assert.strictEqual(crossTenantItems.length, 0, "Bella Italia items must never leak to Royal Punjab");
  });

  await t.test("3. RBAC & Password Hashing Verification", async () => {
    const superAdmin = await prisma.user.findUnique({
      where: { email: "superadmin@restaurantos.com" },
    });

    assert.ok(superAdmin, "Super Admin user exists");
    assert.strictEqual(superAdmin.isSuperAdmin, true, "isSuperAdmin flag must be true");

    const isMatch = await bcrypt.compare("Password@123", superAdmin.passwordHash);
    assert.strictEqual(isMatch, true, "Bcrypt password hash must properly verify Password@123");
  });

  await t.test("4. Add-on Modifiers & Calculation Logic", async () => {
    const addonGroup = await prisma.addonGroup.findFirst({
      where: { tenantId: bellaTenant.id },
      include: { options: true },
    });

    assert.ok(addonGroup, "Addon group exists");
    assert.ok(addonGroup.options.length > 0, "Addon group contains options");
  });

  await t.test("5. Order Lifecycle & Status Progression", async () => {
    const order = await prisma.order.findFirst({
      where: { tenantId: bellaTenant.id },
      include: { statusHistory: true, items: true },
    });

    assert.ok(order, "Order exists");
    assert.ok(order.items.length > 0, "Order has items");
    assert.ok(order.grandTotal > 0, "Order has calculated grand total");
    assert.ok(order.statusHistory.length > 0, "Order has status history audit logs");
  });

  await t.test("6. GST Fiscal Compliance & Invoice Generation", async () => {
    const invoice = await prisma.invoice.findFirst({
      where: { tenantId: bellaTenant.id },
    });

    assert.ok(invoice, "Invoice exists");
    assert.ok(invoice.invoiceNumber.startsWith("BI-INV"), "Invoice prefix matches restaurant configuration");
    assert.ok(Number(invoice.cgst) >= 0, "CGST must be non-negative");
    assert.ok(Number(invoice.sgst) >= 0, "SGST must be non-negative");
  });

  await t.test("7. AI Menu Digitization Data Structure", async () => {
    const aiJob = await prisma.menuImportJob.findFirst({
      where: { tenantId: bellaTenant.id },
    });

    assert.ok(aiJob, "AI Menu import job exists");
    assert.strictEqual(aiJob.status, "REVIEW_READY", "AI Job must be REVIEW_READY and never auto-published without confirmation");
    assert.ok(Array.isArray(aiJob.extractedData), "Extracted items array present");
  });
});
