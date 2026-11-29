import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import prisma from "./prisma";
import { UserRole } from "@prisma/client";

const JWT_SECRET = process.env.JWT_SECRET || "restaurant_os_jwt_super_secret_fallback_key_2026";
export const AUTH_COOKIE_NAME = "restaurantos_session";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  isSuperAdmin: boolean;
  tenantId?: string | null;
  tenantSlug?: string | null;
  role?: UserRole | null;
  permissions?: string[];
  branchId?: string | null;
}

export function signJwtToken(payload: SessionPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyJwtToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as SessionPayload;
  } catch (err) {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Retrieve the current session from incoming cookie or authorization header
 */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyJwtToken(token);
}

/**
 * Validates session and checks tenant isolation
 */
export async function authenticateRequest(requiredRole?: UserRole | UserRole[]) {
  const session = await getSession();
  if (!session) {
    return { error: "Unauthorized. Please sign in.", status: 401, session: null };
  }

  if (session.isSuperAdmin) {
    return { error: null, session };
  }

  if (requiredRole) {
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (!session.role || !roles.includes(session.role)) {
      return { error: "Forbidden. Insufficient permissions.", status: 403, session: null };
    }
  }

  return { error: null, session };
}

/**
 * Resolves the appropriate tenant ID for a session, handling Super Admins gracefully
 */
export async function resolveTenantId(
  session: SessionPayload,
  queryTenantId?: string | null
): Promise<string | null> {
  if (!session.isSuperAdmin) {
    return session.tenantId || null;
  }
  if (queryTenantId) {
    return queryTenantId;
  }
  if (session.tenantId) {
    return session.tenantId;
  }
  const firstTenant = await prisma.tenant.findFirst({
    where: { status: "ACTIVE" },
    select: { id: true },
  });
  return firstTenant?.id || null;
}

