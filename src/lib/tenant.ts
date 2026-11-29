import prisma from "./prisma";
import { headers } from "next/headers";

/**
 * Resolves tenant based on subdomain, custom domain, header, or URL slug
 */
export async function getTenantFromContext(slugParam?: string) {
  // 1. If explicit slug parameter passed
  if (slugParam) {
    const tenant = await prisma.tenant.findUnique({
      where: { slug: slugParam },
      include: {
        plan: true,
        restaurants: {
          include: {
            settings: true,
            branches: true,
          },
        },
      },
    });
    if (tenant) return tenant;
  }

  // 2. Read headers for hostname or x-tenant-slug
  const headersList = headers();
  const tenantSlugHeader = headersList.get("x-tenant-slug");
  if (tenantSlugHeader) {
    const tenant = await prisma.tenant.findUnique({
      where: { slug: tenantSlugHeader },
      include: {
        plan: true,
        restaurants: {
          include: {
            settings: true,
            branches: true,
          },
        },
      },
    });
    if (tenant) return tenant;
  }

  // 3. Fallback: Hostname extraction (e.g. bella-italia.restaurantos.com or custom domain)
  const host = headersList.get("host") || "";
  const cleanHost = host.split(":")[0].toLowerCase();

  // Check if custom domain matches
  const customDomainTenant = await prisma.tenant.findUnique({
    where: { customDomain: cleanHost },
    include: {
      plan: true,
      restaurants: {
        include: {
          settings: true,
          branches: true,
        },
      },
    },
  });
  if (customDomainTenant) return customDomainTenant;

  // Check if subdomain (e.g., bella-italia.localhost:3000 or bella-italia.restaurantos.com)
  const parts = cleanHost.split(".");
  if (parts.length >= 2 && parts[0] !== "www" && parts[0] !== "app" && parts[0] !== "api") {
    const subdomain = parts[0];
    const subTenant = await prisma.tenant.findUnique({
      where: { slug: subdomain },
      include: {
        plan: true,
        restaurants: {
          include: {
            settings: true,
            branches: true,
          },
        },
      },
    });
    if (subTenant) return subTenant;
  }

  return null;
}
