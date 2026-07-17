import { z } from "zod";
import { and, eq, inArray } from "drizzle-orm";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { enrichProducts } from "../lib/products";

export const favorites = {
  list: authed.handler(async ({ context }) => {
    const favs = await db
      .select()
      .from(schema.favorite)
      .where(eq(schema.favorite.userId, context.user.id));
    if (favs.length === 0) return [];
    const products = await db
      .select()
      .from(schema.product)
      .where(inArray(schema.product.id, favs.map((f) => f.productId)));
    return enrichProducts(products);
  }),

  ids: authed.handler(async ({ context }) => {
    const favs = await db
      .select({ productId: schema.favorite.productId })
      .from(schema.favorite)
      .where(eq(schema.favorite.userId, context.user.id));
    return favs.map((f) => f.productId);
  }),

  toggle: authed.input(z.object({ productId: z.number() })).handler(async ({ context, input }) => {
    const [existing] = await db
      .select()
      .from(schema.favorite)
      .where(
        and(
          eq(schema.favorite.userId, context.user.id),
          eq(schema.favorite.productId, input.productId),
        ),
      );
    if (existing) {
      await db.delete(schema.favorite).where(eq(schema.favorite.id, existing.id));
      return { favorited: false };
    }
    await db
      .insert(schema.favorite)
      .values({ userId: context.user.id, productId: input.productId });
    return { favorited: true };
  }),
};
