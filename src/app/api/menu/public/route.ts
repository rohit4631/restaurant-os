import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug") || searchParams.get("tenantSlug");

  if (!slug) {
    return NextResponse.json({ error: "Restaurant slug is required." }, { status: 400 });
  }

  const tenant = await prisma.tenant.findUnique({
    where: { slug },
    include: {
      restaurants: {
        include: {
          branches: true,
          settings: true,
          categories: {
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
          },
          menuItems: {
            where: { isAvailable: true },
            orderBy: { sortOrder: "asc" },
            include: {
              category: true,
              addonGroups: {
                include: {
                  addonGroup: {
                    include: {
                      options: {
                        where: { isAvailable: true },
                        orderBy: { sortOrder: "asc" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!tenant || !tenant.restaurants.length) {
    return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
  }

  const restaurant = tenant.restaurants[0];

  return NextResponse.json({
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      slug: restaurant.slug,
      tagline: restaurant.tagline,
      description: restaurant.description,
      logoUrl: restaurant.logoUrl,
      coverImageUrl: restaurant.coverImageUrl,
      primaryColor: restaurant.primaryColor,
      secondaryColor: restaurant.secondaryColor,
      settings: restaurant.settings,
      branches: restaurant.branches,
    },
    categories: restaurant.categories,
    items: restaurant.menuItems,
  });
}
