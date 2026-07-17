import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { presignGet } from "../lib/s3";

export const orders = {
  mine: authed.handler(async ({ context }) => {
    const rows = await db
      .select()
      .from(schema.order)
      .where(eq(schema.order.buyerId, context.user.id))
      .orderBy(desc(schema.order.createdAt));
    return Promise.all(
      rows.map(async (o) => {
        const items = await db
          .select()
          .from(schema.orderItem)
          .where(eq(schema.orderItem.orderId, o.id));
        const withUrls = await Promise.all(
          items.map(async (i) => ({ ...i, imageUrl: await presignGet(i.imageKey) })),
        );
        return { ...o, items: withUrls };
      }),
    );
  }),

  get: authed.input(z.object({ id: z.number() })).handler(async ({ context, input }) => {
    const [o] = await db.select().from(schema.order).where(eq(schema.order.id, input.id));
    if (!o || o.buyerId !== context.user.id) throw new ORPCError("NOT_FOUND");
    const items = await db
      .select()
      .from(schema.orderItem)
      .where(eq(schema.orderItem.orderId, o.id));
    const withUrls = await Promise.all(
      items.map(async (i) => ({ ...i, imageUrl: await presignGet(i.imageKey) })),
    );
    return { ...o, items: withUrls };
  }),
};
