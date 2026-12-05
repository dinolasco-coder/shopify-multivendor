import prisma from "../db.server";
import type { VendorStatus } from "../constants";

export function slugifyVendorName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "seller";
}

export async function allocateVendorSlug(shop: string, name: string, excludeId?: string) {
  const base = slugifyVendorName(name);
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? base : `${base}-${i + 1}`;
    const existing = await prisma.vendor.findFirst({
      where: {
        shop,
        slug: candidate,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (!existing) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

/** Ensure older rows have a usable human slug. */
export async function ensureVendorSlug(vendor: {
  id: string;
  shop: string;
  name: string;
  slug: string;
}) {
  // Keep nice slugs; upgrade placeholder ids from migration backfill.
  if (vendor.slug?.trim() && vendor.slug !== vendor.id) return vendor.slug;
  const slug = await allocateVendorSlug(vendor.shop, vendor.name, vendor.id);
  await prisma.vendor.update({ where: { id: vendor.id }, data: { slug } });
  return slug;
}

export async function listVendors(shop: string) {
  return prisma.vendor.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
  });
}

export async function getVendorById(id: string) {
  return prisma.vendor.findUnique({ where: { id } });
}

export async function getVendorBySlug(shop: string, slug: string) {
  return prisma.vendor.findFirst({
    where: { shop, slug: slug.toLowerCase() },
  });
}

export async function getVendorByEmail(shop: string, email: string) {
  return prisma.vendor.findUnique({
    where: { shop_email: { shop, email: email.toLowerCase() } },
  });
}

export async function getVendorByEmailAnyShop(email: string) {
  return prisma.vendor.findFirst({
    where: { email: email.toLowerCase() },
    orderBy: { createdAt: "desc" },
  });
}

/** Same email on a different shop (misconfigured portal / old registration). */
export async function findVendorsByEmail(email: string) {
  return prisma.vendor.findMany({
    where: { email: email.toLowerCase() },
    select: { shop: true, status: true, googleId: true, passwordHash: true },
  });
}

export async function getVendorByGoogleId(shop: string, googleId: string) {
  return prisma.vendor.findFirst({
    where: { shop, googleId },
  });
}

export async function createVendor(data: {
  shop: string;
  name: string;
  email: string;
  passwordHash: string;
  googleId?: string | null;
  contactName?: string | null;
  address?: string | null;
  commissionPercent?: number;
  commissionFlat?: number;
  status?: VendorStatus;
}) {
  const slug = await allocateVendorSlug(data.shop, data.name);
  return prisma.vendor.create({
    data: {
      shop: data.shop,
      name: data.name,
      slug,
      email: data.email.toLowerCase(),
      passwordHash: data.passwordHash,
      googleId: data.googleId ?? null,
      contactName: data.contactName?.trim() || null,
      address: data.address?.trim() || null,
      commissionPercent: data.commissionPercent ?? 10,
      commissionFlat: data.commissionFlat ?? 0,
      status: data.status ?? "pending",
    },
  });
}

export async function updateVendor(
  id: string,
  data: {
    name?: string;
    status?: VendorStatus;
    commissionPercent?: number;
    commissionFlat?: number;
    shopifyCollectionId?: string | null;
    shopifyCollectionHandle?: string | null;
    bio?: string | null;
    contactName?: string | null;
    address?: string | null;
    passwordHash?: string;
    slug?: string;
    email?: string;
    payoutMethod?: string | null;
    payoutAccountName?: string | null;
    payoutAccountNumber?: string | null;
    payoutBankBic?: string | null;
    payoutNotes?: string | null;
    googleId?: string | null;
    shop?: string;
  },
) {
  return prisma.vendor.update({ where: { id }, data });
}

export async function deleteVendor(id: string) {
  // Sessions, attributions, and payouts cascade via Prisma relations.
  return prisma.vendor.delete({ where: { id } });
}

export async function countVendorsByStatus(shop: string) {
  const groups = await prisma.vendor.groupBy({
    by: ["status"],
    where: { shop },
    _count: { _all: true },
  });
  return Object.fromEntries(
    groups.map((g) => [g.status, g._count._all]),
  ) as Record<string, number>;
}
