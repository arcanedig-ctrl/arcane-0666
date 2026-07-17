import { z } from "zod";
import { eq } from "drizzle-orm";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";

export const reviews = {
  add: authed
    .input(
      z.object({
        productId: z.number(),
        rating: z.number().min(1).max(5),
        comment: z.string().max(1000).default(""),
      }),
    )
    .handler(async ({ context, input }) => {
      const [row] = await db
        .insert(schema.review)
        .values({
          productId: input.productId,
          buyerId: context.user.id,
          buyerName: context.user.name || "Buyer",
          rating: input.rating,
          comment: input.comment,
        })
        .returning();
      // touch the product so its rating cache re-derives on next read
      await db
        .update(schema.product)
        .set({ updatedAt: new Date() })
        .where(eq(schema.product.id, input.productId));
      return row;
    }),
};
