import { z } from "zod";
import { and, desc, asc, eq, like, or, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { db } from "../database";
import * as schema from "../database/schema";
import { enrichProducts } from "../lib/products";
import { presignGet } from "../lib/s3";

const DEFAULT_CATEGORIES = [
  { name: "Jewelry", slug: "jewelry", icon: "gem", position: 1 },
  { name: "Home & Living", slug: "home-living", icon: "lamp", position: 2 },
  { name: "Clothing", slug: "clothing", icon: "shirt", position: 3 },
  { name: "Art & Prints", slug: "art-prints", icon: "palette", position: 4 },
  { name: "Accessories", slug: "accessories", icon: "watch", position: 5 },
  { name: "Craft Supplies", slug: "craft-supplies", icon: "scissors", position: 6 },
  { name: "Ceramics", slug: "ceramics", icon: "coffee", position: 7 },
  { name: "Vintage", slug: "vintage", icon: "clock", position: 8 },
];

export const catalog = {
  categories: base.handler(async () => {
    let rows = await db.select().from(schema.category).orderBy(asc(schema.category.position));
    if (rows.length === 0) {
      await db.insert(schema.category).values(DEFAULT_CATEGORIES);
      rows = await db.select().from(schema.category).orderBy(asc(schema.category.position));
    }
    return rows;
  }),

  products: base
    .input(
      z.object({
        categorySlug: z.string().optional(),
        q: z.string().optional(),
        sellerSlug: z.string().optional(),
        sort: z.enum(["newest", "price_asc", "price_desc", "popular"]).default("newest"),
        featured: z.boolean().optional(),
        limit: z.number().min(1).max(60).default(24),
        offset: z.number().min(0).default(0),
      }),
    )
    .handler(async ({ input }) => {
      const conds = [eq(schema.product.status, "active")];

      if (input.categorySlug) {
        const [cat] = await db
          .select()
          .from(schema.category)
          .where(eq(schema.category.slug, input.categorySlug));
        if (cat) conds.push(eq(schema.product.categoryId, cat.id));
      }
      if (input.sellerSlug) {
        const [seller] = await db
          .select()
          .from(schema.sellerProfile)
          .where(eq(schema.sellerProfile.slug, input.sellerSlug));
        if (seller) conds.push(eq(schema.product.sellerId, seller.userId));
      }
      if (input.q) {
        const term = `%${input.q}%`;
        conds.push(
          or(like(schema.product.title, term), like(schema.product.description, term))!,
        );
      }
      if (input.featured) conds.push(eq(schema.product.featured, true));

      const orderBy =
        input.sort === "price_asc"
          ? asc(schema.product.priceCents)
          : input.sort === "price_desc"
            ? desc(schema.product.priceCents)
            : desc(schema.product.createdAt);

      const rows = await db
        .select()
        .from(schema.product)
        .where(and(...conds))
        .orderBy(orderBy)
        .limit(input.limit)
        .offset(input.offset);

      return enrichProducts(rows);
    }),

  product: base
    .input(z.object({ id: z.number().optional(), slug: z.string().optional() }))
    .handler(async ({ input }) => {
      const cond = input.id
        ? eq(schema.product.id, input.id)
        : input.slug
          ? eq(schema.product.slug, input.slug)
          : undefined;
      if (!cond) throw new ORPCError("BAD_REQUEST", { message: "id or slug required" });
      const [row] = await db.select().from(schema.product).where(cond);
      if (!row) throw new ORPCError("NOT_FOUND", { message: "Product not found" });
      const [enriched] = await enrichProducts([row]);

      const reviews = await db
        .select()
        .from(schema.review)
        .where(eq(schema.review.productId, row.id))
        .orderBy(desc(schema.review.createdAt));

      // seller shop details + banner/avatar urls
      const [seller] = await db
        .select()
        .from(schema.sellerProfile)
        .where(eq(schema.sellerProfile.userId, row.sellerId));

      const sellerCard = seller
        ? {
            shopName: seller.shopName,
            slug: seller.slug,
            tagline: seller.tagline,
            location: seller.location,
            avatar: await presignGet(seller.avatarKey),
          }
        : null;

      return { ...enriched, reviews, sellerCard };
    }),

  seller: base.input(z.object({ slug: z.string() })).handler(async ({ input }) => {
    const [seller] = await db
      .select()
      .from(schema.sellerProfile)
      .where(eq(schema.sellerProfile.slug, input.slug));
    if (!seller) throw new ORPCError("NOT_FOUND", { message: "Shop not found" });

    const products = await db
      .select()
      .from(schema.product)
      .where(and(eq(schema.product.sellerId, seller.userId), eq(schema.product.status, "active")))
      .orderBy(desc(schema.product.createdAt));

    return {
      shopName: seller.shopName,
      slug: seller.slug,
      tagline: seller.tagline,
      bio: seller.bio,
      location: seller.location,
      avatar: await presignGet(seller.avatarKey),
      banner: await presignGet(seller.bannerKey),
      products: await enrichProducts(products),
    };
  }),

  stats: base.handler(async () => {
    const [{ count: productCount } = { count: 0 }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(schema.product)
      .where(eq(schema.product.status, "active"));
    const [{ count: sellerCount } = { count: 0 }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(schema.sellerProfile)
      .where(eq(schema.sellerProfile.isPaid, true));
    return { productCount: Number(productCount), sellerCount: Number(sellerCount) };
  }),
};
