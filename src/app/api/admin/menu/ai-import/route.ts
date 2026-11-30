import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest } from "@/lib/auth";
import { parseMenuContent, MediaPart } from "@/lib/ai-menu-parser";

export async function GET() {
  const auth = await authenticateRequest();
  if (auth.error || !auth.session?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const jobs = await prisma.menuImportJob.findMany({
    where: { tenantId: auth.session.tenantId },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return NextResponse.json({
    jobs,
    hasVisionKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
}

export async function POST(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "CASHIER", "SUPER_ADMIN"]);
  if (auth.error || !auth.session?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { fileContent, fileType, fileName, rawText, mediaParts } = body as {
      fileContent?: string;
      fileType?: string;
      fileName?: string;
      rawText?: string;
      mediaParts?: MediaPart[];
    };

    const contentToParse = (rawText || fileContent || "").trim();
    const validMediaParts = Array.isArray(mediaParts)
      ? mediaParts.filter((m) => m && m.mimeType && m.data)
      : [];

    if (!contentToParse && validMediaParts.length === 0) {
      return NextResponse.json(
        { error: "Please upload a menu photo/PDF/video or paste menu text to process." },
        { status: 400 }
      );
    }

    const restaurant = await prisma.restaurant.findFirst({
      where: { tenantId: auth.session.tenantId },
    });

    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    // Process OCR / AI parsing
    const parsedResult = await parseMenuContent(
      contentToParse,
      fileType || "IMAGE",
      fileName,
      validMediaParts
    );

    if (!parsedResult.items || parsedResult.items.length === 0) {
      return NextResponse.json(
        {
          error:
            "No menu items with prices could be detected. Try a clearer image/video or paste/edit the extracted text below.",
          rawText: parsedResult.rawText || contentToParse,
        },
        { status: 422 }
      );
    }

    // Save Import Job with REVIEW_READY status (Never auto-publish!)
    const job = await prisma.menuImportJob.create({
      data: {
        restaurantId: restaurant.id,
        tenantId: auth.session.tenantId,
        fileUrl: fileName || "manual-upload",
        fileType: fileType || "IMAGE",
        status: "REVIEW_READY",
        languageDetected: parsedResult.languageDetected,
        totalExtracted: parsedResult.totalItems,
        rawOcrText: (parsedResult.rawText || contentToParse).slice(0, 5000),
        extractedData: parsedResult.items as any,
      },
    });

    return NextResponse.json({
      success: true,
      jobId: job.id,
      languageDetected: parsedResult.languageDetected,
      categoriesDetected: parsedResult.categoriesDetected,
      totalItems: parsedResult.totalItems,
      items: parsedResult.items,
      engineUsed: parsedResult.engineUsed,
      rawText: parsedResult.rawText,
    });
  } catch (error: any) {
    console.error("AI Menu import error:", error);
    return NextResponse.json({ error: error.message || "Failed to process menu AI." }, { status: 500 });
  }
}

/**
 * PUT: Restaurant Owner Confirms and Publishes Reviewed Items
 */
export async function PUT(request: Request) {
  const auth = await authenticateRequest(["RESTAURANT_ADMIN", "MANAGER", "CASHIER", "SUPER_ADMIN"]);
  if (auth.error || !auth.session?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { jobId, confirmedItems } = body;

    if (!Array.isArray(confirmedItems) || confirmedItems.length === 0) {
      return NextResponse.json({ error: "No confirmed items to publish." }, { status: 400 });
    }

    const restaurant = await prisma.restaurant.findFirst({
      where: { tenantId: auth.session.tenantId },
      include: { categories: true },
    });

    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    }

    // Group items by category to ensure categories exist
    const categoryMap = new Map<string, string>();
    restaurant.categories.forEach((cat) => {
      categoryMap.set(cat.name.toLowerCase().trim(), cat.id);
    });

    let publishedCount = 0;

    for (const item of confirmedItems) {
      const catName = (item.category || "General").trim();
      let categoryId = categoryMap.get(catName.toLowerCase());

      // Create category if it doesn't exist
      if (!categoryId) {
        const newCat = await prisma.menuCategory.create({
          data: {
            restaurantId: restaurant.id,
            tenantId: auth.session.tenantId,
            name: catName,
            sortOrder: restaurant.categories.length + categoryMap.size + 1,
          },
        });
        categoryId = newCat.id;
        categoryMap.set(catName.toLowerCase(), categoryId);
      }

      // Create MenuItem
      await prisma.menuItem.create({
        data: {
          restaurantId: restaurant.id,
          tenantId: auth.session.tenantId,
          categoryId: categoryId,
          name: item.name,
          description: item.description || "",
          basePrice: Number(item.basePrice) || 0,
          foodType: item.foodType || "VEG",
          isSpicy: !!item.isSpicy,
          isAvailable: true,
          labels: ["AI Digitized"],
        },
      });

      publishedCount++;
    }

    // Mark job as published
    if (jobId) {
      await prisma.menuImportJob.update({
        where: { id: jobId },
        data: { status: "PUBLISHED" },
      });
    }

    return NextResponse.json({
      success: true,
      message: `Successfully published ${publishedCount} menu items to your live menu!`,
      publishedCount,
    });
  } catch (error: any) {
    console.error("Publish AI menu error:", error);
    return NextResponse.json({ error: error.message || "Failed to publish menu." }, { status: 500 });
  }
}
