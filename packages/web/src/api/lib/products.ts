import { inArray, eq, and } from "drizzle-orm";
import { db } from "../database";
import * as schema from "../database/schema";
import { presignGet } from "./s3";

export type EnrichedProduct = Awaited<ReturnType<typeof enrichProducts>>[number];

/** Attach images (presigned urls), seller shop info, and rating to product rows. */
export async function enrichProducts(rows: (typeof schema.product.$inferSelect)[]) {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const sellerIds = [...new Set(rows.map((r) => r.sellerId))];

  const images = await db
    .select()
    .from(schema.productImage)
    .where(inArray(schema.productImage.productId, ids));

  const sellers = await db
    .select()
    .from(schema.sellerProfile)
    .where(inArray(schema.sellerProfile.userId, sellerIds));

  const reviews = await db
    .select()
    .from(schema.review)
    .where(inArray(schema.review.productId, ids));

  const imagesByProduct = new Map<number, (typeof schema.productImage.$inferSelect)[]>();
  for (const img of images) {
    const arr = imagesByProduct.get(img.productId) ?? [];
    arr.push(img);
    imagesByProduct.set(img.productId, arr);
  }

  const sellerByUser = new Map(sellers.map((s) => [s.userId, s]));

  const ratingByProduct = new Map<number, { avg: number; count: number }>();
  for (const r of reviews) {
    const cur = ratingByProduct.get(r.productId) ?? { avg: 0, count: 0 };
    const total = cur.avg * cur.count + r.rating;
    cur.count += 1;
    cur.avg = total / cur.count;
    ratingByProduct.set(r.productId, cur);
  }

  return Promise.all(
    rows.map(async (p) => {
      const imgs = (imagesByProduct.get(p.id) ?? []).sort((a, b) => a.position - b.position);
      const seller = sellerByUser.get(p.sellerId);
      const rating = ratingByProduct.get(p.id) ?? { avg: 0, count: 0 };
      const imageUrls = await Promise.all(imgs.map((i) => presignGet(i.key)));
      return {
        ...p,
        images: imgs.map((i, idx) => ({ id: i.id, key: i.key, url: imageUrls[idx] })),
        primaryImage: imageUrls[0] ?? null,
        seller: seller
          ? { shopName: seller.shopName, slug: seller.slug, location: seller.location }
          : null,
        rating: Math.round(rating.avg * 10) / 10,
        reviewCount: rating.count,
      };
    }),
  );
}

export async function getSellerProfile(userId: string) {
  const [row] = await db
    .select()
    .from(schema.sellerProfile)
    .where(eq(schema.sellerProfile.userId, userId));
  return row ?? null;
}

export async function assertActiveSeller(userId: string) {
  const profile = await getSellerProfile(userId);
  return profile && profile.isPaid ? profile : null;
}

export function slugify(input: string) {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "item"
  );
}

export async function uniqueProductSlug(base: string) {
  let slug = slugify(base);
  const existing = await db
    .select({ slug: schema.product.slug })
    .from(schema.product)
    .where(eq(schema.product.slug, slug));
  if (existing.length === 0) return slug;
  return `${slug}-${Math.random().toString(36).slice(2, 6)}`;
}

export { and };
