import { z } from "zod";
import { desc, eq, inArray } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { Autumn } from "autumn-js";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { enrichProducts, getSellerProfile, slugify, uniqueProductSlug } from "../lib/products";
import { presignGet } from "../lib/s3";

const autumn = new Autumn();

async function hasSellerAccess(userId: string) {
  try {
    const { allowed } = await autumn.check({ customerId: userId, featureId: "seller_access" });
    return Boolean(allowed);
  } catch {
    return false;
  }
}

const profileInput = z.object({
  shopName: z.string().min(2).max(60),
  tagline: z.string().max(120).optional(),
  bio: z.string().max(1000).optional(),
  location: z.string().max(80).optional(),
  avatarKey: z.string().optional(),
  bannerKey: z.string().optional(),
});

const productInput = z.object({
  title: z.string().min(2).max(120),
  description: z.string().max(4000).default(""),
  priceCents: z.number().min(0).max(100_000_00),
  categoryId: z.number().optional(),
  stock: z.number().min(0).max(100000).default(1),
  tags: z.array(z.string()).default([]),
  status: z.enum(["active", "draft"]).default("active"),
  imageKeys: z.array(z.string()).default([]),
});

export const seller = {
  // Current seller status for the logged-in user.
  me: authed.handler(async ({ context }) => {
    const profile = await getSellerProfile(context.user.id);
    const access = await hasSellerAccess(context.user.id);
    return {
      profile: profile
        ? {
            ...profile,
            avatar: await presignGet(profile.avatarKey),
            banner: await presignGet(profile.bannerKey),
          }
        : null,
      hasAccess: access,
      isActive: Boolean(profile?.isPaid),
    };
  }),

  // Create or update the shop profile (before or after payment).
  saveProfile: authed.input(profileInput).handler(async ({ context, input }) => {
    const existing = await getSellerProfile(context.user.id);
    if (existing) {
      const [row] = await db
        .update(schema.sellerProfile)
        .set({
          shopName: input.shopName,
          tagline: input.tagline,
          bio: input.bio,
          location: input.location,
          avatarKey: input.avatarKey ?? existing.avatarKey,
          bannerKey: input.bannerKey ?? existing.bannerKey,
        })
        .where(eq(schema.sellerProfile.userId, context.user.id))
        .returning();
      return row;
    }
    let slug = slugify(input.shopName);
    const clash = await db
      .select({ id: schema.sellerProfile.id })
      .from(schema.sellerProfile)
      .where(eq(schema.sellerProfile.slug, slug));
    if (clash.length) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    const [row] = await db
      .insert(schema.sellerProfile)
      .values({
        userId: context.user.id,
        shopName: input.shopName,
        slug,
        tagline: input.tagline,
        bio: input.bio,
        location: input.location,
        avatarKey: input.avatarKey,
        bannerKey: input.bannerKey,
        isPaid: false,
      })
      .returning();
    return row;
  }),

  // Called after returning from the Autumn/Stripe checkout — verifies payment
  // and activates the shop.
  activate: authed.handler(async ({ context }) => {
    const access = await hasSellerAccess(context.user.id);
    if (!access)
      throw new ORPCError("PAYMENT_REQUIRED", {
        message: "Registration fee not yet paid.",
      });
    const profile = await getSellerProfile(context.user.id);
    if (!profile)
      throw new ORPCError("BAD_REQUEST", { message: "Create your shop profile first." });
    if (!profile.isPaid) {
      await db
        .update(schema.sellerProfile)
        .set({ isPaid: true, registrationPaidAt: new Date() })
        .where(eq(schema.sellerProfile.userId, context.user.id));
    }
    return { activated: true };
  }),

  // Seller's own products (any status).
  myProducts: authed.handler(async ({ context }) => {
    const rows = await db
      .select()
      .from(schema.product)
      .where(eq(schema.product.sellerId, context.user.id))
      .orderBy(desc(schema.product.createdAt));
    return enrichProducts(rows);
  }),

  createProduct: authed.input(productInput).handler(async ({ context, input }) => {
    const profile = await getSellerProfile(context.user.id);
    if (!profile?.isPaid)
      throw new ORPCError("PAYMENT_REQUIRED", {
        message: "Pay the seller registration fee to list products.",
      });
    const slug = await uniqueProductSlug(input.title);
    const [row] = await db
      .insert(schema.product)
      .values({
        sellerId: context.user.id,
        title: input.title,
        slug,
        description: input.description,
        priceCents: input.priceCents,
        categoryId: input.categoryId,
        stock: input.stock,
        tags: input.tags,
        status: input.status,
      })
      .returning();
    if (input.imageKeys.length) {
      await db.insert(schema.productImage).values(
        input.imageKeys.map((key, i) => ({ productId: row.id, key, position: i })),
      );
    }
    return row;
  }),

  updateProduct: authed
    .input(productInput.partial().extend({ id: z.number() }))
    .handler(async ({ context, input }) => {
      const [existing] = await db
        .select()
        .from(schema.product)
        .where(eq(schema.product.id, input.id));
      if (!existing || existing.sellerId !== context.user.id)
        throw new ORPCError("FORBIDDEN");
      const [row] = await db
        .update(schema.product)
        .set({
          title: input.title ?? existing.title,
          description: input.description ?? existing.description,
          priceCents: input.priceCents ?? existing.priceCents,
          categoryId: input.categoryId ?? existing.categoryId,
          stock: input.stock ?? existing.stock,
          tags: input.tags ?? existing.tags,
          status: input.status ?? existing.status,
          updatedAt: new Date(),
        })
        .where(eq(schema.product.id, input.id))
        .returning();
      if (input.imageKeys) {
        await db.delete(schema.productImage).where(eq(schema.productImage.productId, input.id));
        if (input.imageKeys.length)
          await db.insert(schema.productImage).values(
            input.imageKeys.map((key, i) => ({ productId: input.id, key, position: i })),
          );
      }
      return row;
    }),

  deleteProduct: authed
    .input(z.object({ id: z.number() }))
    .handler(async ({ context, input }) => {
      const [existing] = await db
        .select()
        .from(schema.product)
        .where(eq(schema.product.id, input.id));
      if (!existing || existing.sellerId !== context.user.id)
        throw new ORPCError("FORBIDDEN");
      await db.delete(schema.productImage).where(eq(schema.productImage.productId, input.id));
      await db.delete(schema.product).where(eq(schema.product.id, input.id));
      return { deleted: true };
    }),

  // Orders that include this seller's products.
  myOrders: authed.handler(async ({ context }) => {
    const items = await db
      .select()
      .from(schema.orderItem)
      .where(eq(schema.orderItem.sellerId, context.user.id))
      .orderBy(desc(schema.orderItem.id));
    if (items.length === 0) return [];
    const orderIds = [...new Set(items.map((i) => i.orderId))];
    const orders = await db
      .select()
      .from(schema.order)
      .where(inArray(schema.order.id, orderIds));
    const orderMap = new Map(orders.map((o) => [o.id, o]));
    const withUrls = await Promise.all(
      items.map(async (i) => ({ ...i, imageUrl: await presignGet(i.imageKey) })),
    );
    return withUrls.map((i) => ({ ...i, order: orderMap.get(i.orderId) ?? null }));
  }),

  fulfillItem: authed
    .input(z.object({ itemId: z.number(), fulfilled: z.boolean() }))
    .handler(async ({ context, input }) => {
      const [item] = await db
        .select()
        .from(schema.orderItem)
        .where(eq(schema.orderItem.id, input.itemId));
      if (!item || item.sellerId !== context.user.id) throw new ORPCError("FORBIDDEN");
      await db
        .update(schema.orderItem)
        .set({ fulfilled: input.fulfilled })
        .where(eq(schema.orderItem.id, input.itemId));
      return { ok: true };
    }),
};
