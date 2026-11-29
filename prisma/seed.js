const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting RestaurantOS Database Seeding...");

  // 1. Clean existing records in correct relation order
  await prisma.notification.deleteMany();
  await prisma.inventoryTransaction.deleteMany();
  await prisma.recipeItem.deleteMany();
  await prisma.ingredient.deleteMany();
  await prisma.paymentTransaction.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.orderStatusHistory.deleteMany();
  await prisma.orderItemAddon.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.menuImportJob.deleteMany();
  await prisma.menuItemAddonGroup.deleteMany();
  await prisma.addonOption.deleteMany();
  await prisma.addonGroup.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.menuCategory.deleteMany();
  await prisma.restaurantTable.deleteMany();
  await prisma.tableSection.deleteMany();
  await prisma.kitchenStation.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.restaurantSettings.deleteMany();
  await prisma.restaurantBranch.deleteMany();
  await prisma.restaurant.deleteMany();
  await prisma.tenantUser.deleteMany();
  await prisma.platformAuditLog.deleteMany();
  await prisma.platformTransaction.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.subscriptionPlan.deleteMany();
  await prisma.user.deleteMany();
  await prisma.platformSetting.deleteMany();

  console.log("🧹 Cleaned database tables.");

  const defaultPasswordHash = await bcrypt.hash("Password@123", 10);

  // 2. Platform Settings
  await prisma.platformSetting.createMany({
    data: [
      {
        key: "PLATFORM_INFO",
        value: {
          platformName: "RestaurantOS",
          supportEmail: "support@restaurantos.com",
          currency: "INR",
          defaultGstRate: 5.0,
          version: "1.0.0",
        },
        description: "Core platform system metadata",
      },
      {
        key: "PAYMENT_GATEWAYS",
        value: {
          razorpay: { enabled: true, mode: "test" },
          cashfree: { enabled: true, mode: "test" },
          payu: { enabled: false },
          upi: { enabled: true },
        },
        description: "Enabled payment gateways for SaaS and restaurant collections",
      },
    ],
  });

  // 3. Subscription Plans
  const freePlan = await prisma.subscriptionPlan.create({
    data: {
      tier: "FREE",
      name: "Starter Trial",
      description: "For new cloud kitchens and trial pop-ups",
      priceMonthly: 0,
      priceYearly: 0,
      maxBranches: 1,
      maxStaff: 3,
      maxMenuItems: 30,
      aiScanLimit: 5,
      hasCustomDomain: false,
      hasInventory: false,
      hasAdvancedKds: false,
      features: ["QR Menu", "Basic POS", "Online Dine-in Ordering", "Standard Reports"],
    },
  });

  const basicPlan = await prisma.subscriptionPlan.create({
    data: {
      tier: "BASIC",
      name: "Growth Dine-in",
      description: "For established standalone cafes and dining bistros",
      priceMonthly: 1999,
      priceYearly: 19990,
      maxBranches: 1,
      maxStaff: 8,
      maxMenuItems: 150,
      aiScanLimit: 30,
      hasCustomDomain: false,
      hasInventory: true,
      hasAdvancedKds: true,
      features: [
        "QR Digital Menu",
        "Cloud POS Billing",
        "Kitchen Display (KDS)",
        "Basic Inventory & Recipe costing",
        "Thermal Bill Printing",
        "Online Delivery & Takeaway",
      ],
    },
  });

  const proPlan = await prisma.subscriptionPlan.create({
    data: {
      tier: "PROFESSIONAL",
      name: "Multi-Station Pro",
      description: "Full-scale dining restaurants with multiple kitchen stations",
      priceMonthly: 4999,
      priceYearly: 49990,
      maxBranches: 3,
      maxStaff: 25,
      maxMenuItems: 500,
      aiScanLimit: 100,
      hasCustomDomain: true,
      hasInventory: true,
      hasAdvancedKds: true,
      features: [
        "Everything in Basic",
        "Multi-Station KDS Routing",
        "Advanced Recipe Inventory",
        "Custom Domain & SSL",
        "Split & Merge Bills",
        "Staff Attendance & Audit Trail",
        "Multi-Gateway UPI / Razorpay Direct",
      ],
    },
  });

  const enterprisePlan = await prisma.subscriptionPlan.create({
    data: {
      tier: "ENTERPRISE",
      name: "Enterprise Restaurant Chain",
      description: "For multi-outlet franchises and enterprise hospitality brands",
      priceMonthly: 12999,
      priceYearly: 129990,
      maxBranches: 20,
      maxStaff: 100,
      maxMenuItems: 2000,
      aiScanLimit: 500,
      hasCustomDomain: true,
      hasInventory: true,
      hasAdvancedKds: true,
      features: [
        "Everything in Pro",
        "Unlimited Multi-Branch Management",
        "Franchise Royalty & Centralized Menus",
        "Dedicated Account Architect",
        "SLA 99.9% Uptime",
        "Unlimited AI Menu Scans",
      ],
    },
  });

  console.log("✅ Subscription Plans created.");

  // 4. Create Super Admin User
  const superAdminUser = await prisma.user.create({
    data: {
      name: "Platform Architect",
      email: "superadmin@restaurantos.com",
      phone: "+919876500001",
      passwordHash: defaultPasswordHash,
      isSuperAdmin: true,
      avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop",
    },
  });

  console.log("👑 Super Admin created: superadmin@restaurantos.com");

  // ====================================================
  // TENANT 1: Bella Italia Pizzeria & Trattoria
  // ====================================================
  const bellaTenant = await prisma.tenant.create({
    data: {
      slug: "bella-italia",
      name: "Bella Italia Hospitality Group",
      businessEmail: "hello@bellaitalia.com",
      phone: "+919876543210",
      customDomain: "bellaitalia.com",
      status: "ACTIVE",
      planId: proPlan.id,
      billingCycle: "MONTHLY",
      isApproved: true,
      subscriptionEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  // Tenant 1 Users
  const bellaAdminUser = await prisma.user.create({
    data: {
      name: "Marco Rossi",
      email: "admin@bellaitalia.com",
      phone: "+919876543211",
      passwordHash: defaultPasswordHash,
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop",
    },
  });

  const bellaManagerUser = await prisma.user.create({
    data: {
      name: "Sofia Romano",
      email: "manager@bellaitalia.com",
      phone: "+919876543212",
      passwordHash: defaultPasswordHash,
      avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop",
    },
  });

  const bellaChefUser = await prisma.user.create({
    data: {
      name: "Chef Antonio Luciani",
      email: "chef@bellaitalia.com",
      phone: "+919876543213",
      passwordHash: defaultPasswordHash,
      avatarUrl: "https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=150&auto=format&fit=crop",
    },
  });

  const bellaCashierUser = await prisma.user.create({
    data: {
      name: "Luca Bianchi",
      email: "cashier@bellaitalia.com",
      phone: "+919876543214",
      passwordHash: defaultPasswordHash,
      avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop",
    },
  });

  // Link to Tenant Users with RBAC roles
  await prisma.tenantUser.createMany({
    data: [
      {
        tenantId: bellaTenant.id,
        userId: bellaAdminUser.id,
        role: "RESTAURANT_ADMIN",
        permissions: ["ALL"],
      },
      {
        tenantId: bellaTenant.id,
        userId: bellaManagerUser.id,
        role: "MANAGER",
        permissions: ["ORDERS", "MENU", "TABLES", "REPORTS", "STAFF"],
      },
      {
        tenantId: bellaTenant.id,
        userId: bellaChefUser.id,
        role: "KITCHEN_STAFF",
        permissions: ["KDS_VIEW", "KDS_UPDATE_STATUS"],
      },
      {
        tenantId: bellaTenant.id,
        userId: bellaCashierUser.id,
        role: "CASHIER",
        permissions: ["POS_BILLING", "INVOICE_PRINT", "ORDER_TAKE"],
      },
    ],
  });

  // Restaurant profile
  const bellaRestaurant = await prisma.restaurant.create({
    data: {
      tenantId: bellaTenant.id,
      name: "Bella Italia Pizzeria & Trattoria",
      slug: "bella-italia",
      tagline: "Authentic Wood-Fired Neapolitan Pizza & Artisan Pasta",
      description:
        "Handcrafted sourdough pizzas fermented for 48 hours, imported San Marzano DOP tomatoes, and creamy burrata made fresh daily.",
      logoUrl: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=300&auto=format&fit=crop",
      coverImageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200&auto=format&fit=crop",
      phone: "+91 98765 43210",
      email: "contact@bellaitalia.com",
      address: "14 Lavelle Road, Richmond Town, Bengaluru, Karnataka 560001",
      cuisineTypes: ["Wood-Fired Pizza", "Italian", "Pasta", "Beverages", "Desserts"],
      primaryColor: "#167C5A",
      secondaryColor: "#D6A85F",
      fontFamily: "Inter",
      cmsSettings: {
        bannerTitle: "Artisanal Italian Dining, Crafted with Passion",
        bannerSubtitle: "Dine-in at our lush open terrace or order hot pizzas to your doorstep.",
        aboutHeading: "Our 48-Hour Fermentation Story",
        aboutText:
          "Founded in 2021 by Master Pizzaiolo Antonio, we honor the centuries-old culinary tradition of Naples with zero compromise on raw ingredients.",
        showGallery: true,
        socialLinks: {
          instagram: "https://instagram.com/bellaitalia",
          facebook: "https://facebook.com/bellaitalia",
        },
      },
    },
  });

  // Restaurant Settings
  await prisma.restaurantSettings.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      isGstEnabled: true,
      cgstRate: 2.5,
      sgstRate: 2.5,
      serviceTaxRate: 0.0,
      gstNumber: "29AABCU9603R1ZM",
      invoicePrefix: "BI-INV",
      receiptSize: "80mm",
      invoiceFooterNote: "Grazie Mille! Visit us again soon for the finest Italian experience.",
      autoAcceptOrders: false,
      allowSpecialNotes: true,
      qrOrderingEnabled: true,
      cashEnabled: true,
      upiEnabled: true,
      cardEnabled: true,
      onlineEnabled: true,
      upiQrVpa: "bellaitalia@upi",
      upiMerchantName: "Bella Italia Trattoria",
    },
  });

  // Branches
  const bellaBranch1 = await prisma.restaurantBranch.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      name: "Downtown Flagship (Lavelle Road)",
      address: "14 Lavelle Road, Richmond Town, Bengaluru",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560001",
      phone: "+91 98765 43210",
      email: "lavelle@bellaitalia.com",
      gstin: "29AABCU9603R1ZM",
      currency: "INR",
      openingTime: "11:30",
      closingTime: "23:30",
      weeklyHolidays: [],
      deliveryRadiusKm: 8.0,
      minOrderAmount: 299,
      deliveryFee: 49,
      isOnlineOrdering: true,
      isDineInActive: true,
      isTakeawayActive: true,
      isDeliveryActive: true,
    },
  });

  const bellaBranch2 = await prisma.restaurantBranch.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      name: "Indiranagar Bistro",
      address: "820 12th Main Rd, Indiranagar, Bengaluru",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560038",
      phone: "+91 98765 43215",
      email: "indiranagar@bellaitalia.com",
      gstin: "29AABCU9603R1ZM",
      currency: "INR",
      openingTime: "12:00",
      closingTime: "23:00",
      weeklyHolidays: [],
      deliveryRadiusKm: 6.0,
      minOrderAmount: 299,
      deliveryFee: 49,
    },
  });

  // Kitchen Stations
  const stationPizza = await prisma.kitchenStation.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      name: "Pizza Wood-Fired Oven",
      code: "PIZZA",
      colorHex: "#DC5252",
      displayOrder: 1,
    },
  });

  const stationPasta = await prisma.kitchenStation.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      name: "Pasta & Appetizers Station",
      code: "PASTA",
      colorHex: "#167C5A",
      displayOrder: 2,
    },
  });

  const stationBar = await prisma.kitchenStation.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      name: "Bar & Artisan Beverages",
      code: "BAR",
      colorHex: "#D6A85F",
      displayOrder: 3,
    },
  });

  // Table Sections & Tables
  const sectionIndoor = await prisma.tableSection.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      name: "Ground Floor Main Dining",
      displayOrder: 1,
    },
  });

  const sectionTerrace = await prisma.tableSection.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      name: "Terrace Garden",
      displayOrder: 2,
    },
  });

  const sectionVIP = await prisma.tableSection.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      name: "Private Wine Cellar Lounge",
      displayOrder: 3,
    },
  });

  const tableT1 = await prisma.restaurantTable.create({
    data: {
      restaurantId: bellaRestaurant.id,
      branchId: bellaBranch1.id,
      sectionId: sectionIndoor.id,
      tenantId: bellaTenant.id,
      tableNumber: "T-01",
      capacity: 4,
      status: "OCCUPIED",
      qrSlug: "bi-t01-qr",
    },
  });

  const tableT2 = await prisma.restaurantTable.create({
    data: {
      restaurantId: bellaRestaurant.id,
      branchId: bellaBranch1.id,
      sectionId: sectionIndoor.id,
      tenantId: bellaTenant.id,
      tableNumber: "T-02",
      capacity: 2,
      status: "AVAILABLE",
      qrSlug: "bi-t02-qr",
    },
  });

  const tableT3 = await prisma.restaurantTable.create({
    data: {
      restaurantId: bellaRestaurant.id,
      branchId: bellaBranch1.id,
      sectionId: sectionIndoor.id,
      tenantId: bellaTenant.id,
      tableNumber: "T-03",
      capacity: 6,
      status: "PAYMENT_PENDING",
      qrSlug: "bi-t03-qr",
    },
  });

  const tableR1 = await prisma.restaurantTable.create({
    data: {
      restaurantId: bellaRestaurant.id,
      branchId: bellaBranch1.id,
      sectionId: sectionTerrace.id,
      tenantId: bellaTenant.id,
      tableNumber: "R-01",
      capacity: 4,
      status: "AVAILABLE",
      qrSlug: "bi-r01-qr",
    },
  });

  const tableVIP1 = await prisma.restaurantTable.create({
    data: {
      restaurantId: bellaRestaurant.id,
      branchId: bellaBranch1.id,
      sectionId: sectionVIP.id,
      tenantId: bellaTenant.id,
      tableNumber: "VIP-1",
      capacity: 8,
      status: "RESERVED",
      qrSlug: "bi-vip1-qr",
    },
  });

  // Menu Categories
  const catPizza = await prisma.menuCategory.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      stationId: stationPizza.id,
      name: "Wood-Fired Neapolitan Pizza",
      description: "Baked at 450°C in our imported volcanic stone oven with fermented sourdough",
      imageUrl: "https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=600&auto=format&fit=crop",
      sortOrder: 1,
    },
  });

  const catPasta = await prisma.menuCategory.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      stationId: stationPasta.id,
      name: "Artisanal Handmade Pasta",
      description: "Crafted fresh every morning with semolina and organic farm egg yolk",
      imageUrl: "https://images.unsplash.com/photo-1621996346565-e3d5d6281745?w=600&auto=format&fit=crop",
      sortOrder: 2,
    },
  });

  const catAntipasti = await prisma.menuCategory.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      stationId: stationPasta.id,
      name: "Antipasti & Starters",
      description: "Crispy bruschetta, creamy burrata bowls, and truffle polenta bites",
      imageUrl: "https://images.unsplash.com/photo-1541529086526-db283c563270?w=600&auto=format&fit=crop",
      sortOrder: 3,
    },
  });

  const catDrinks = await prisma.menuCategory.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      stationId: stationBar.id,
      name: "Artisan Beverages & Mocktails",
      description: "Italian sodas, cold pressed sparklers, and handcrafted espresso drinks",
      imageUrl: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=600&auto=format&fit=crop",
      sortOrder: 4,
    },
  });

  const catDesserts = await prisma.menuCategory.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      stationId: stationPasta.id,
      name: "Dolci & Gelato",
      description: "Traditional coffee-soaked Tiramisu and artisanal Pistachio Gelato",
      imageUrl: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600&auto=format&fit=crop",
      sortOrder: 5,
    },
  });

  // Add-on Groups
  const crustGroup = await prisma.addonGroup.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      name: "Select Crust",
      minSelect: 1,
      maxSelect: 1,
      isRequired: true,
      isMultiple: false,
      options: {
        create: [
          { name: "Classic Neapolitan Sourdough", price: 0, sortOrder: 1 },
          { name: "Crispy Thin Roman Crust", price: 40, sortOrder: 2 },
          { name: "Stuffed Mozzarella Cheese Burst", price: 95, sortOrder: 3 },
        ],
      },
    },
  });

  const extraToppingsGroup = await prisma.addonGroup.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      name: "Extra Toppings & Gourmet Dips",
      minSelect: 0,
      maxSelect: 4,
      isRequired: false,
      isMultiple: true,
      options: {
        create: [
          { name: "Fresh Fior Di Latte Mozzarella (50g)", price: 80, sortOrder: 1 },
          { name: "Truffle Oil Drizzle", price: 65, sortOrder: 2 },
          { name: "Spicy Calabrian Chili Oil", price: 35, sortOrder: 3 },
          { name: "Herb Garlic Parmesan Dip", price: 45, sortOrder: 4 },
        ],
      },
    },
  });

  // Menu Items
  const itemMargherita = await prisma.menuItem.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      categoryId: catPizza.id,
      stationId: stationPizza.id,
      name: "Classic Margherita DOP",
      sku: "PIZ-MARG-01",
      description: "San Marzano tomatoes, fresh mozzarella fior di latte, extra virgin olive oil, and sweet organic basil.",
      imageUrl: "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=600&auto=format&fit=crop",
      basePrice: 445,
      discountedPrice: 395,
      prepTimeMinutes: 12,
      foodType: "VEG",
      isBestseller: true,
      labels: ["Chef Special", "Award Winning"],
      addonGroups: {
        create: [
          { addonGroupId: crustGroup.id },
          { addonGroupId: extraToppingsGroup.id },
        ],
      },
    },
  });

  const itemBurrataPizza = await prisma.menuItem.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      categoryId: catPizza.id,
      stationId: stationPizza.id,
      name: "Truffle Wild Mushroom & Burrata Pizza",
      sku: "PIZ-BURR-02",
      description: "Porcini and cremini mushrooms, white truffle cream, caramelized onions, crowned with whole artisanal burrata.",
      imageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&auto=format&fit=crop",
      basePrice: 625,
      discountedPrice: null,
      prepTimeMinutes: 16,
      foodType: "VEG",
      isBestseller: true,
      labels: ["Vegetarian Gourmet", "Truffle Infused"],
      addonGroups: {
        create: [
          { addonGroupId: crustGroup.id },
          { addonGroupId: extraToppingsGroup.id },
        ],
      },
    },
  });

  const itemDiavola = await prisma.menuItem.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      categoryId: catPizza.id,
      stationId: stationPizza.id,
      name: "Spicy Pepperoni & Hot Honey Diavola",
      sku: "PIZ-DIAV-03",
      description: "Smoked cured pepperoni slices, spicy Calabrian chili flakes, hot honey drizzle, and fresh oregano.",
      imageUrl: "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600&auto=format&fit=crop",
      basePrice: 585,
      prepTimeMinutes: 14,
      foodType: "NON_VEG",
      isSpicy: true,
      labels: ["Spicy Favorite"],
      addonGroups: {
        create: [
          { addonGroupId: crustGroup.id },
          { addonGroupId: extraToppingsGroup.id },
        ],
      },
    },
  });

  const itemFettuccine = await prisma.menuItem.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      categoryId: catPasta.id,
      stationId: stationPasta.id,
      name: "Fettuccine Alfredo with Charred Chicken",
      sku: "PAS-ALFR-01",
      description: "Silky fettuccine ribbons tossed in 24-month aged Parmigiano Reggiano, European butter, and herb grilled chicken.",
      imageUrl: "https://images.unsplash.com/photo-1645112411341-6c4fd023714a?w=600&auto=format&fit=crop",
      basePrice: 495,
      prepTimeMinutes: 15,
      foodType: "NON_VEG",
      labels: ["Popular"],
    },
  });

  const itemBruschetta = await prisma.menuItem.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      categoryId: catAntipasti.id,
      stationId: stationPasta.id,
      name: "Heirloom Tomato & Basil Bruschetta",
      sku: "ANT-BRUS-01",
      description: "Toasted sourdough ciabatta rubbed with garlic, topped with marinated heirloom tomatoes, basil, and balsamic glaze.",
      imageUrl: "https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?w=600&auto=format&fit=crop",
      basePrice: 325,
      prepTimeMinutes: 10,
      foodType: "VEGAN",
      labels: ["Vegan Friendly"],
    },
  });

  const itemBurrataCaprese = await prisma.menuItem.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      categoryId: catAntipasti.id,
      stationId: stationPasta.id,
      name: "Artisanal Burrata Pugliese & Pesto",
      sku: "ANT-BURR-02",
      description: "Whole fresh 150g pugliese burrata ball, marinated cherry tomatoes, roasted pine nuts, cold pressed basil oil.",
      imageUrl: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop",
      basePrice: 485,
      prepTimeMinutes: 8,
      foodType: "VEG",
      isBestseller: true,
      labels: ["Chef Signature", "Gluten Free"],
    },
  });

  const itemGnocchi = await prisma.menuItem.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      categoryId: catPasta.id,
      stationId: stationPasta.id,
      name: "Truffle Ricotta Gnocchi al Forno",
      sku: "PAS-GNOC-02",
      description: "Pillow-soft hand-rolled potato gnocchi baked in velvety white truffle cream, fontina cheese, and fresh sage.",
      imageUrl: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=600&auto=format&fit=crop",
      basePrice: 545,
      prepTimeMinutes: 14,
      foodType: "VEG",
      isBestseller: true,
      labels: ["Truffle Infused"],
    },
  });

  const itemSpritz = await prisma.menuItem.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      categoryId: catDrinks.id,
      stationId: stationBar.id,
      name: "Venetian Blood Orange Spritzer",
      sku: "BEV-SPRT-01",
      description: "Sicilian blood orange reduction, sparkling botanical soda, rosemary sprig, and dehydrated citrus wheel.",
      imageUrl: "https://images.unsplash.com/photo-1560512823-829485b8bf24?w=600&auto=format&fit=crop",
      basePrice: 245,
      prepTimeMinutes: 5,
      foodType: "VEG",
      labels: ["Refreshing"],
    },
  });

  const itemTiramisu = await prisma.menuItem.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      categoryId: catDesserts.id,
      stationId: stationPasta.id,
      name: "Traditional Venetian Tiramisu",
      sku: "DES-TIRA-01",
      description: "Savoiardi ladyfingers steeped in single-origin espresso and Marsala, layered with mascarpone mousse and cocoa dust.",
      imageUrl: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600&auto=format&fit=crop",
      basePrice: 375,
      prepTimeMinutes: 5,
      foodType: "CONTAINS_EGG",
      isBestseller: true,
      labels: ["Must Try"],
    },
  });

  // Coupons
  await prisma.coupon.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      code: "BELLA15",
      discountType: "PERCENTAGE",
      discountValue: 15,
      minOrderAmount: 499,
      maxDiscount: 150,
      validFrom: new Date(),
      validTo: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      usageLimit: 500,
      isActive: true,
    },
  });

  // Inventory & Ingredients
  const ingMozzarella = await prisma.ingredient.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      name: "Fresh Fior Di Latte Mozzarella",
      unit: "KG",
      currentStock: 24.5,
      minAlertStock: 10.0,
      unitCost: 450,
      supplierName: "Bella Dairy Artisans Ltd",
    },
  });

  const ingFlour = await prisma.ingredient.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      name: "Caputo '00' Sourdough Flour",
      unit: "KG",
      currentStock: 120.0,
      minAlertStock: 30.0,
      unitCost: 110,
      supplierName: "Euro Foods Import Corp",
    },
  });

  // Recipe linking
  await prisma.recipeItem.create({
    data: {
      menuItemId: itemMargherita.id,
      ingredientId: ingMozzarella.id,
      quantity: 0.12, // 120g mozzarella per pizza
    },
  });

  await prisma.recipeItem.create({
    data: {
      menuItemId: itemMargherita.id,
      ingredientId: ingFlour.id,
      quantity: 0.22, // 220g dough ball per pizza
    },
  });

  // Orders for Bella Italia
  // Order 1: Table T-01 Dine-in (PREPARING)
  const order1 = await prisma.order.create({
    data: {
      orderNumber: "ORD-1001",
      tenantId: bellaTenant.id,
      restaurantId: bellaRestaurant.id,
      branchId: bellaBranch1.id,
      tableId: tableT1.id,
      customerName: "Rohan Verma",
      customerPhone: "+91 98450 12345",
      customerEmail: "rohan@example.com",
      orderType: "DINE_IN",
      status: "PREPARING",
      subtotal: 1070,
      taxAmount: 53.5, // 5% total GST
      discountAmount: 0,
      deliveryCharge: 0,
      grandTotal: 1123.5,
      paymentMethod: "UPI",
      paymentStatus: "PENDING",
      estimatedPrepTime: 15,
      orderNotes: "Birthday table, please make everything fresh!",
      items: {
        create: [
          {
            menuItemId: itemMargherita.id,
            stationId: stationPizza.id,
            itemName: "Classic Margherita DOP",
            basePrice: 395,
            quantity: 1,
            subtotal: 395,
            specialInstructions: "Extra crispy crust, well done",
            itemStatus: "PREPARING",
          },
          {
            menuItemId: itemBurrataPizza.id,
            stationId: stationPizza.id,
            itemName: "Truffle Wild Mushroom & Burrata Pizza",
            basePrice: 625,
            quantity: 1,
            subtotal: 625,
            specialInstructions: "Burrata served extra chilled on top",
            itemStatus: "PREPARING",
          },
          {
            menuItemId: itemSpritz.id,
            stationId: stationBar.id,
            itemName: "Venetian Blood Orange Spritzer",
            basePrice: 245,
            quantity: 2,
            subtotal: 490,
            itemStatus: "READY",
          },
        ],
      },
      statusHistory: {
        create: [
          { toStatus: "NEW", actorRole: "CUSTOMER", note: "Customer placed via Table T-01 QR" },
          { fromStatus: "NEW", toStatus: "CONFIRMED", actorRole: "CASHIER", note: "Auto-confirmed by POS" },
          { fromStatus: "CONFIRMED", toStatus: "PREPARING", actorRole: "CHEF", note: "Chef Antonio fired wood oven" },
        ],
      },
    },
  });

  // Order 2: Table T-03 (PAYMENT_PENDING / READY)
  const order2 = await prisma.order.create({
    data: {
      orderNumber: "ORD-1002",
      tenantId: bellaTenant.id,
      restaurantId: bellaRestaurant.id,
      branchId: bellaBranch1.id,
      tableId: tableT3.id,
      customerName: "Priya Sharma",
      customerPhone: "+91 97410 56789",
      orderType: "DINE_IN",
      status: "READY",
      subtotal: 870,
      taxAmount: 43.5,
      discountAmount: 100,
      grandTotal: 813.5,
      paymentMethod: "CARD",
      paymentStatus: "PENDING",
      items: {
        create: [
          {
            menuItemId: itemFettuccine.id,
            stationId: stationPasta.id,
            itemName: "Fettuccine Alfredo with Charred Chicken",
            basePrice: 495,
            quantity: 1,
            subtotal: 495,
            itemStatus: "READY",
          },
          {
            menuItemId: itemTiramisu.id,
            stationId: stationPasta.id,
            itemName: "Traditional Venetian Tiramisu",
            basePrice: 375,
            quantity: 1,
            subtotal: 375,
            itemStatus: "READY",
          },
        ],
      },
      statusHistory: {
        create: [
          { toStatus: "NEW", actorRole: "WAITER" },
          { fromStatus: "NEW", toStatus: "CONFIRMED", actorRole: "CASHIER" },
          { fromStatus: "CONFIRMED", toStatus: "PREPARING", actorRole: "CHEF" },
          { fromStatus: "PREPARING", toStatus: "READY", actorRole: "CHEF", note: "Plated and ready to serve" },
        ],
      },
    },
  });

  // Order 3: Completed Delivery Order with Invoice
  const order3 = await prisma.order.create({
    data: {
      orderNumber: "ORD-1003",
      tenantId: bellaTenant.id,
      restaurantId: bellaRestaurant.id,
      branchId: bellaBranch1.id,
      customerName: "Ananya Iyer",
      customerPhone: "+91 98860 99887",
      customerEmail: "ananya@gmail.com",
      orderType: "DELIVERY",
      status: "COMPLETED",
      deliveryAddress: "Flat 402, Prestige Hermitage, Kensington Road, Ulsoor, Bengaluru",
      subtotal: 1030,
      taxAmount: 51.5,
      discountAmount: 50,
      deliveryCharge: 49,
      grandTotal: 1080.5,
      paymentMethod: "ONLINE",
      paymentStatus: "PAID",
      items: {
        create: [
          {
            menuItemId: itemDiavola.id,
            stationId: stationPizza.id,
            itemName: "Spicy Pepperoni & Hot Honey Diavola",
            basePrice: 585,
            quantity: 1,
            subtotal: 585,
            itemStatus: "READY",
          },
          {
            menuItemId: itemFettuccine.id,
            stationId: stationPasta.id,
            itemName: "Fettuccine Alfredo with Charred Chicken",
            basePrice: 495,
            quantity: 1,
            subtotal: 495,
            itemStatus: "READY",
          },
        ],
      },
    },
  });

  // Create Invoice for Order 3
  await prisma.invoice.create({
    data: {
      invoiceNumber: "BI-INV-2026-0001",
      tenantId: bellaTenant.id,
      restaurantId: bellaRestaurant.id,
      branchId: bellaBranch1.id,
      orderId: order3.id,
      customerName: "Ananya Iyer",
      customerPhone: "+91 98860 99887",
      subtotal: 1030,
      cgst: 25.75,
      sgst: 25.75,
      discount: 50,
      deliveryFee: 49,
      grandTotal: 1080.5,
      paymentMethod: "ONLINE",
      paymentStatus: "PAID",
      printedAt: new Date(),
    },
  });

  // AI Import Job Sample
  await prisma.menuImportJob.create({
    data: {
      restaurantId: bellaRestaurant.id,
      tenantId: bellaTenant.id,
      fileUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?w=800&auto=format&fit=crop",
      fileType: "IMAGE",
      status: "REVIEW_READY",
      languageDetected: "English & Italian",
      totalExtracted: 6,
      extractedData: [
        {
          id: "ext-1",
          name: "Risotto ai Funghi Porcini",
          category: "Handcrafted Pasta & Risotto",
          basePrice: 520,
          description: "Arborio rice slowly simmered in wild porcini mushroom broth with aged parmesan",
          foodType: "VEG",
          confidenceScore: 0.96,
          needsReview: false,
        },
        {
          id: "ext-2",
          name: "Calzone Farcito al Forno",
          category: "Wood-Fired Neapolitan Pizza",
          basePrice: 480,
          description: "Folded pizza pocket stuffed with ricotta, smoked provolone, and tomato sauce",
          foodType: "VEG",
          confidenceScore: 0.94,
          needsReview: false,
        },
        {
          id: "ext-3",
          name: "Insalata Caprese di Bufala",
          category: "Antipasti & Starters",
          basePrice: 380,
          description: "Water buffalo mozzarella, vine ripened tomatoes, pesto oil, and wild rocket",
          foodType: "VEG",
          confidenceScore: 0.88,
          needsReview: false,
        },
        {
          id: "ext-4",
          name: "Gnocchi Sorrentina Tradizionale",
          category: "Handcrafted Pasta & Risotto",
          basePrice: 460,
          description: "Hand-rolled potato gnocchi baked with melted mozzarella and sweet basil pomodoro",
          foodType: "VEG",
          confidenceScore: 0.91,
          needsReview: false,
        },
        {
          id: "ext-5",
          name: "Pollo alla Cacciatore",
          category: "Secondi Piatti",
          basePrice: 590,
          description: "Hunter style chicken stew with rosemary, capers, kalamata olives, and red wine reduction",
          foodType: "NON_VEG",
          confidenceScore: 0.72,
          needsReview: true, // Marked for human review
        },
      ],
    },
  });

  // Notifications
  await prisma.notification.createMany({
    data: [
      {
        tenantId: bellaTenant.id,
        restaurantId: bellaRestaurant.id,
        role: "RESTAURANT_ADMIN",
        title: "New Dine-in Order ORD-1001",
        message: "Table T-01 placed order for ₹1,123.50",
        type: "ORDER_NEW",
        linkUrl: "/admin/orders",
      },
      {
        tenantId: bellaTenant.id,
        restaurantId: bellaRestaurant.id,
        role: "KITCHEN_STAFF",
        title: "2 Pizzas queued for Wood-Fired Station",
        message: "Order ORD-1001 requires Neapolitan Margherita and Truffle Burrata",
        type: "ORDER_NEW",
        linkUrl: "/kitchen",
      },
      {
        tenantId: bellaTenant.id,
        restaurantId: bellaRestaurant.id,
        role: "RESTAURANT_ADMIN",
        title: "Low Stock Warning: Mozzarella Cheese",
        message: "Current stock is at 24.5 KG. Threshold is 10 KG.",
        type: "LOW_STOCK",
        linkUrl: "/admin/inventory",
      },
    ],
  });

  console.log("✅ Tenant 1 (Bella Italia) seeded successfully!");

  // ====================================================
  // TENANT 2: Royal Punjab Heritage Kitchen
  // ====================================================
  const punjabTenant = await prisma.tenant.create({
    data: {
      slug: "royal-punjab",
      name: "Royal Punjab Heritage Hospitality",
      businessEmail: "info@royalpunjab.com",
      phone: "+919811122233",
      customDomain: "royalpunjabheritage.com",
      status: "ACTIVE",
      planId: basicPlan.id,
      billingCycle: "YEARLY",
      isApproved: true,
      subscriptionEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    },
  });

  const punjabAdminUser = await prisma.user.create({
    data: {
      name: "Harpreet Singh Dhillon",
      email: "admin@royalpunjab.com",
      phone: "+919811122234",
      passwordHash: defaultPasswordHash,
      avatarUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop",
    },
  });

  await prisma.tenantUser.create({
    data: {
      tenantId: punjabTenant.id,
      userId: punjabAdminUser.id,
      role: "RESTAURANT_ADMIN",
      permissions: ["ALL"],
    },
  });

  const punjabRestaurant = await prisma.restaurant.create({
    data: {
      tenantId: punjabTenant.id,
      name: "Royal Punjab Heritage Kitchen",
      slug: "royal-punjab",
      tagline: "Slow-Cooked Dal Makhani, Clay Tandoori Delicacies & Rich Curries",
      description: "Authentic North Indian royal recipes passed down through generations.",
      logoUrl: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=300&auto=format&fit=crop",
      coverImageUrl: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=1200&auto=format&fit=crop",
      phone: "+91 98111 22233",
      email: "contact@royalpunjab.com",
      address: "M-Block, Outer Circle, Connaught Place, New Delhi 110001",
      cuisineTypes: ["North Indian", "Mughlai", "Tandoori", "Punjabi Thalis"],
      primaryColor: "#B91C1C", // Rich royal crimson
      secondaryColor: "#D97706", // Amber gold
      cmsSettings: {
        bannerTitle: "Flavors of Undivided Punjab & The Royal Courts",
        bannerSubtitle: "Charcoal roasted kebabs, slow-simmered handis, and golden buttery naans.",
      },
    },
  });

  await prisma.restaurantSettings.create({
    data: {
      restaurantId: punjabRestaurant.id,
      tenantId: punjabTenant.id,
      isGstEnabled: true,
      cgstRate: 2.5,
      sgstRate: 2.5,
      gstNumber: "07AAACR4091M1Z1",
      invoicePrefix: "RP-INV",
      receiptSize: "80mm",
      invoiceFooterNote: "Shukriya! Visit Royal Punjab again.",
    },
  });

  const punjabBranch = await prisma.restaurantBranch.create({
    data: {
      restaurantId: punjabRestaurant.id,
      tenantId: punjabTenant.id,
      name: "Connaught Place Heritage Flagship",
      address: "M-42, Outer Circle, CP, New Delhi",
      city: "New Delhi",
      state: "Delhi",
      postalCode: "110001",
      phone: "+91 98111 22233",
      email: "cp@royalpunjab.com",
      gstin: "07AAACR4091M1Z1",
      currency: "INR",
      openingTime: "12:00",
      closingTime: "00:00",
    },
  });

  const catTandoor = await prisma.menuCategory.create({
    data: {
      restaurantId: punjabRestaurant.id,
      tenantId: punjabTenant.id,
      name: "Charcoal Tandoori Kebabs & Tikka",
      description: "Marinated overnight in hung curd and aromatic spices, roasted over charcoal",
      imageUrl: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=600&auto=format&fit=crop",
      sortOrder: 1,
    },
  });

  const catCurry = await prisma.menuCategory.create({
    data: {
      restaurantId: punjabRestaurant.id,
      tenantId: punjabTenant.id,
      name: "Handi Curries & Dal Makhani",
      description: "Slow-simmered signature curries with white makhan and pure saffron",
      imageUrl: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop",
      sortOrder: 2,
    },
  });

  const catBreads = await prisma.menuCategory.create({
    data: {
      restaurantId: punjabRestaurant.id,
      tenantId: punjabTenant.id,
      name: "Tandoori Breads & Naans",
      description: "Clay-slapped artisan breads with butter and roasted spices",
      imageUrl: "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=600&auto=format&fit=crop",
      sortOrder: 3,
    },
  });

  await prisma.menuItem.create({
    data: {
      restaurantId: punjabRestaurant.id,
      tenantId: punjabTenant.id,
      categoryId: catBreads.id,
      name: "Amritsari Garlic Chur-Chur Naan",
      sku: "PUN-NAAN-01",
      description: "Layered crispy tandoori naan crushed with desi ghee, roasted garlic cloves, and fresh green coriander.",
      imageUrl: "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=600&auto=format&fit=crop",
      basePrice: 120,
      prepTimeMinutes: 8,
      foodType: "VEG",
      isBestseller: true,
      labels: ["Desi Ghee", "Crispy"],
    },
  });

  await prisma.menuItem.create({
    data: {
      restaurantId: punjabRestaurant.id,
      tenantId: punjabTenant.id,
      categoryId: catCurry.id,
      name: "Grand Trunk 24-Hour Dal Makhani",
      sku: "PUN-DAL-01",
      description: "Whole black urad lentils slow-cooked overnight on charcoal embers, finished with white churned butter and dairy cream.",
      imageUrl: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop",
      basePrice: 380,
      discountedPrice: 340,
      prepTimeMinutes: 10,
      foodType: "VEG",
      isBestseller: true,
      labels: ["Signature Legend", "Must Order"],
    },
  });

  await prisma.menuItem.create({
    data: {
      restaurantId: punjabRestaurant.id,
      tenantId: punjabTenant.id,
      categoryId: catTandoor.id,
      name: "Murgh Malai Tikka Shahi",
      sku: "PUN-TIK-02",
      description: "Tender boneless chicken morsels marinated in cardamom, cashew cream, and cheese, charbroiled to perfection.",
      imageUrl: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=600&auto=format&fit=crop",
      basePrice: 460,
      prepTimeMinutes: 18,
      foodType: "NON_VEG",
      isBestseller: true,
      labels: ["Chef Special"],
    },
  });

  console.log("✅ Tenant 2 (Royal Punjab) seeded successfully!");
  console.log("\n🚀 Seeding Complete! Credentials Summary:");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("👑 Super Admin: superadmin@restaurantos.com / Password@123");
  console.log("🍕 Bella Italia Admin: admin@bellaitalia.com / Password@123");
  console.log("👔 Bella Manager: manager@bellaitalia.com / Password@123");
  console.log("👨‍🍳 Bella Chef: chef@bellaitalia.com / Password@123");
  console.log("💵 Bella Cashier: cashier@bellaitalia.com / Password@123");
  console.log("🍛 Royal Punjab Admin: admin@royalpunjab.com / Password@123");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
