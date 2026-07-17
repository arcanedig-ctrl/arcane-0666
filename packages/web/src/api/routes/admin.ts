import { z } from "zod";
import { desc, eq, sql, inArray } from "drizzle-orm";
import { adminOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { presignGet } from "../lib/s3";

const REGISTRATION_FEE_CENTS = 499;

export const admin = {
  stats: adminOnly.handler(async () => {
    const [{ c: userCount } = { c: 0 }] = await db
      .select({ c: sql<number>`count(*)` })
      .from(schema.user);
    const paidSellers = await db
      .select()
      .from(schema.sellerProfile)
      .where(eq(schema.sellerProfile.isPaid, true));
    const [{ c: productCount } = { c: 0 }] = await db
      .select({ c: sql<number>`count(*)` })
      .from(schema.product);
    const allOrders = await db.select().from(schema.order);
    const gmvCents = allOrders.reduce((s, o) => s + o.totalCents, 0);
    return {
      userCount: Number(userCount),
      sellerCount: paidSellers.length,
      productCount: Number(productCount),
      orderCount: allOrders.length,
      gmvCents,
      registrationRevenueCents: paidSellers.length * REGISTRATION_FEE_CENTS,
    };
  }),

  users: adminOnly.handler(async () => {
    const users = await db.select().from(schema.user).orderBy(desc(schema.user.createdAt));
    const sellers = await db.select().from(schema.sellerProfile);
    const sellerByUser = new Map(sellers.map((s) => [s.userId, s]));
    return users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt,
      shop: sellerByUser.get(u.id)
        ? {
            shopName: sellerByUser.get(u.id)!.shopName,
            slug: sellerByUser.get(u.id)!.slug,
            isPaid: sellerByUser.get(u.id)!.isPaid,
          }
        : null,
    }));
  }),

  setRole: adminOnly
    .input(z.object({ userId: z.string(), role: z.enum(["buyer", "seller", "admin"]) }))
    .handler(async ({ input }) => {
      await db
        .update(schema.user)
        .set({ role: input.role })
        .where(eq(schema.user.id, input.userId));
      return { ok: true };
    }),

  sellers: adminOnly.handler(async () => {
    const sellers = await db
      .select()
      .from(schema.sellerProfile)
      .orderBy(desc(schema.sellerProfile.createdAt));
    return Promise.all(
      sellers.map(async (s) => ({
        ...s,
        avatar: await presignGet(s.avatarKey),
      })),
    );
  }),

  products: adminOnly.handler(async () => {
    const products = await db
      .select()
      .from(schema.product)
      .orderBy(desc(schema.product.createdAt));
    if (products.length === 0) return [];
    const images = await db
      .select()
      .from(schema.productImage)
      .where(inArray(schema.productImage.productId, products.map((p) => p.id)));
    const first = new Map<number, string>();
    for (const i of images) if (!first.has(i.productId)) first.set(i.productId, i.key);
    return Promise.all(
      products.map(async (p) => ({
        ...p,
        imageUrl: await presignGet(first.get(p.id)),
      })),
    );
  }),

  setFeatured: adminOnly
    .input(z.object({ productId: z.number(), featured: z.boolean() }))
    .handler(async ({ input }) => {
      await db
        .update(schema.product)
        .set({ featured: input.featured })
        .where(eq(schema.product.id, input.productId));
      return { ok: true };
    }),

  removeProduct: adminOnly
    .input(z.object({ productId: z.number() }))
    .handler(async ({ input }) => {
      await db
        .delete(schema.productImage)
        .where(eq(schema.productImage.productId, input.productId));
      await db.delete(schema.product).where(eq(schema.product.id, input.productId));
      return { ok: true };
    }),

  orders: adminOnly.handler(async () => {
    const rows = await db.select().from(schema.order).orderBy(desc(schema.order.createdAt));
    return Promise.all(
      rows.map(async (o) => {
        const items = await db
          .select()
          .from(schema.orderItem)
          .where(eq(schema.orderItem.orderId, o.id));
        return { ...o, itemCount: items.reduce((s, i) => s + i.qty, 0) };
      }),
    );
  }),
};
