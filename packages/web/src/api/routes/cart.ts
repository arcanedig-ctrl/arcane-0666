import { z } from "zod";
import { and, eq, inArray } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { presignGet } from "../lib/s3";
import { getStripe, siteUrl } from "../lib/stripe";

async function loadCart(userId: string) {
  const items = await db
    .select()
    .from(schema.cartItem)
    .where(eq(schema.cartItem.userId, userId));
  if (items.length === 0) return { items: [], subtotalCents: 0 };
  const productIds = items.map((i) => i.productId);
  const products = await db
    .select()
    .from(schema.product)
    .where(inArray(schema.product.id, productIds));
  const productMap = new Map(products.map((p) => [p.id, p]));
  const images = await db
    .select()
    .from(schema.productImage)
    .where(inArray(schema.productImage.productId, productIds));
  const firstImage = new Map<number, string>();
  for (const img of images) if (!firstImage.has(img.productId)) firstImage.set(img.productId, img.key);

  const enriched = await Promise.all(
    items
      .filter((i) => productMap.has(i.productId))
      .map(async (i) => {
        const p = productMap.get(i.productId)!;
        return {
          id: i.id,
          productId: i.productId,
          qty: i.qty,
          title: p.title,
          slug: p.slug,
          priceCents: p.priceCents,
          stock: p.stock,
          sellerId: p.sellerId,
          imageUrl: await presignGet(firstImage.get(i.productId)),
          imageKey: firstImage.get(i.productId) ?? null,
        };
      }),
  );
  const subtotalCents = enriched.reduce((s, i) => s + i.priceCents * i.qty, 0);
  return { items: enriched, subtotalCents };
}

export const cart = {
  get: authed.handler(({ context }) => loadCart(context.user.id)),

  count: authed.handler(async ({ context }) => {
    const items = await db
      .select({ qty: schema.cartItem.qty })
      .from(schema.cartItem)
      .where(eq(schema.cartItem.userId, context.user.id));
    return items.reduce((s, i) => s + i.qty, 0);
  }),

  add: authed
    .input(z.object({ productId: z.number(), qty: z.number().min(1).default(1) }))
    .handler(async ({ context, input }) => {
      const [existing] = await db
        .select()
        .from(schema.cartItem)
        .where(
          and(
            eq(schema.cartItem.userId, context.user.id),
            eq(schema.cartItem.productId, input.productId),
          ),
        );
      if (existing) {
        await db
          .update(schema.cartItem)
          .set({ qty: existing.qty + input.qty })
          .where(eq(schema.cartItem.id, existing.id));
      } else {
        await db
          .insert(schema.cartItem)
          .values({ userId: context.user.id, productId: input.productId, qty: input.qty });
      }
      return loadCart(context.user.id);
    }),

  setQty: authed
    .input(z.object({ id: z.number(), qty: z.number().min(0) }))
    .handler(async ({ context, input }) => {
      if (input.qty <= 0) {
        await db
          .delete(schema.cartItem)
          .where(
            and(eq(schema.cartItem.id, input.id), eq(schema.cartItem.userId, context.user.id)),
          );
      } else {
        await db
          .update(schema.cartItem)
          .set({ qty: input.qty })
          .where(
            and(eq(schema.cartItem.id, input.id), eq(schema.cartItem.userId, context.user.id)),
          );
      }
      return loadCart(context.user.id);
    }),

  remove: authed.input(z.object({ id: z.number() })).handler(async ({ context, input }) => {
    await db
      .delete(schema.cartItem)
      .where(and(eq(schema.cartItem.id, input.id), eq(schema.cartItem.userId, context.user.id)));
    return loadCart(context.user.id);
  }),

  checkout: authed
    .input(
      z.object({
        shippingName: z.string().min(2),
        shippingEmail: z.string().email().optional(),
        shippingAddress: z.string().min(3),
        shippingCity: z.string().min(1),
        shippingPostal: z.string().min(1),
        shippingCountry: z.string().min(1),
      }),
    )
    .handler(async ({ context, input }) => {
      const { items, subtotalCents } = await loadCart(context.user.id);
      if (items.length === 0)
        throw new ORPCError("BAD_REQUEST", { message: "Your cart is empty." });

      // Create the order in a pending/unpaid state. Stock is only decremented and
      // the cart cleared once Stripe confirms the payment (see confirmPayment).
      const [newOrder] = await db
        .insert(schema.order)
        .values({
          buyerId: context.user.id,
          totalCents: subtotalCents,
          status: "pending",
          paymentStatus: "unpaid",
          shippingName: input.shippingName,
          shippingEmail: input.shippingEmail,
          shippingAddress: input.shippingAddress,
          shippingCity: input.shippingCity,
          shippingPostal: input.shippingPostal,
          shippingCountry: input.shippingCountry,
        })
        .returning();

      await db.insert(schema.orderItem).values(
        items.map((i) => ({
          orderId: newOrder.id,
          productId: i.productId,
          sellerId: i.sellerId,
          title: i.title,
          imageKey: i.imageKey,
          priceCents: i.priceCents,
          qty: i.qty,
        })),
      );

      // Create a Stripe Checkout Session for the real card payment.
      let stripe;
      try {
        stripe = getStripe();
      } catch (err) {
        // Roll back the pending order if payments aren't configured.
        await db.delete(schema.orderItem).where(eq(schema.orderItem.orderId, newOrder.id));
        await db.delete(schema.order).where(eq(schema.order.id, newOrder.id));
        throw new ORPCError("INTERNAL_SERVER_ERROR", {
          message: (err as Error).message || "Payments are not configured.",
        });
      }

      const base = siteUrl();
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        payment_method_types: ["card"],
        customer_email: input.shippingEmail || context.user.email || undefined,
        line_items: items.map((i) => ({
          quantity: i.qty,
          price_data: {
            currency: "eur",
            unit_amount: i.priceCents,
            product_data: {
              name: i.title,
              ...(i.imageUrl ? { images: [i.imageUrl] } : {}),
            },
          },
        })),
        client_reference_id: String(newOrder.id),
        metadata: { orderId: String(newOrder.id), buyerId: context.user.id },
        success_url: `${base}/checkout/complete?order=${newOrder.id}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${base}/checkout?cancelled=1`,
      });

      await db
        .update(schema.order)
        .set({ stripeSessionId: session.id })
        .where(eq(schema.order.id, newOrder.id));

      return { orderId: newOrder.id, checkoutUrl: session.url };
    }),

  // Verify a Stripe Checkout Session on return and finalize the order.
  confirmPayment: authed
    .input(z.object({ orderId: z.number(), sessionId: z.string() }))
    .handler(async ({ context, input }) => {
      const [o] = await db.select().from(schema.order).where(eq(schema.order.id, input.orderId));
      if (!o || o.buyerId !== context.user.id) throw new ORPCError("NOT_FOUND");

      // Already finalized — idempotent success.
      if (o.paymentStatus === "paid") return { orderId: o.id, status: "paid" as const };

      if (o.stripeSessionId !== input.sessionId)
        throw new ORPCError("BAD_REQUEST", { message: "Session mismatch." });

      const stripe = getStripe();
      const session = await stripe.checkout.sessions.retrieve(input.sessionId);
      if (session.payment_status !== "paid")
        throw new ORPCError("BAD_REQUEST", { message: "Payment not completed." });

      // Mark paid, decrement stock, clear the cart. Guard against double-processing.
      await db
        .update(schema.order)
        .set({ status: "paid", paymentStatus: "paid" })
        .where(eq(schema.order.id, o.id));

      const orderItems = await db
        .select()
        .from(schema.orderItem)
        .where(eq(schema.orderItem.orderId, o.id));

      for (const i of orderItems) {
        const [p] = await db
          .select()
          .from(schema.product)
          .where(eq(schema.product.id, i.productId));
        if (!p) continue;
        const newStock = Math.max(0, p.stock - i.qty);
        await db
          .update(schema.product)
          .set({ stock: newStock, status: newStock === 0 ? "sold_out" : "active" })
          .where(eq(schema.product.id, i.productId));
      }

      await db.delete(schema.cartItem).where(eq(schema.cartItem.userId, context.user.id));
      return { orderId: o.id, status: "paid" as const };
    }),
};
