import { z } from "zod";
import crypto from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { getSellerProfile } from "../lib/products";
import { presignGet } from "../lib/s3";

type PostResult = { ok: boolean; externalId?: string; error?: string };

async function postFacebook(
  conn: typeof schema.socialConnection.$inferSelect,
  message: string,
  imageUrl: string | null,
): Promise<PostResult> {
  try {
    const pageId = conn.accountRef;
    if (!pageId || !conn.accessToken) return { ok: false, error: "Missing page id or token" };
    const endpoint = imageUrl
      ? `https://graph.facebook.com/${pageId}/photos`
      : `https://graph.facebook.com/${pageId}/feed`;
    const body = new URLSearchParams();
    if (imageUrl) {
      body.set("url", imageUrl);
      body.set("caption", message);
    } else {
      body.set("message", message);
    }
    body.set("access_token", conn.accessToken);
    const res = await fetch(endpoint, { method: "POST", body });
    const json = (await res.json()) as { id?: string; post_id?: string; error?: { message: string } };
    if (!res.ok || json.error) return { ok: false, error: json.error?.message ?? "Facebook error" };
    return { ok: true, externalId: json.post_id ?? json.id };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

async function postInstagram(
  conn: typeof schema.socialConnection.$inferSelect,
  message: string,
  imageUrl: string | null,
): Promise<PostResult> {
  try {
    const igId = conn.accountRef;
    if (!igId || !conn.accessToken) return { ok: false, error: "Missing IG account id or token" };
    if (!imageUrl) return { ok: false, error: "Instagram requires an image" };
    const createRes = await fetch(`https://graph.facebook.com/v19.0/${igId}/media`, {
      method: "POST",
      body: new URLSearchParams({
        image_url: imageUrl,
        caption: message,
        access_token: conn.accessToken,
      }),
    });
    const createJson = (await createRes.json()) as { id?: string; error?: { message: string } };
    if (!createRes.ok || !createJson.id)
      return { ok: false, error: createJson.error?.message ?? "IG container error" };
    const pubRes = await fetch(`https://graph.facebook.com/v19.0/${igId}/media_publish`, {
      method: "POST",
      body: new URLSearchParams({ creation_id: createJson.id, access_token: conn.accessToken }),
    });
    const pubJson = (await pubRes.json()) as { id?: string; error?: { message: string } };
    if (!pubRes.ok || !pubJson.id)
      return { ok: false, error: pubJson.error?.message ?? "IG publish error" };
    return { ok: true, externalId: pubJson.id };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

function oauthHeader(
  conn: typeof schema.socialConnection.$inferSelect,
  method: string,
  url: string,
  extraParams: Record<string, string>,
) {
  const oauth: Record<string, string> = {
    oauth_consumer_key: conn.apiKey!,
    oauth_nonce: crypto.randomBytes(16).toString("hex"),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: conn.accessToken!,
    oauth_version: "1.0",
  };
  const allParams = { ...oauth, ...extraParams };
  const paramString = Object.keys(allParams)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(allParams[k])}`)
    .join("&");
  const baseString = `${method.toUpperCase()}&${encodeURIComponent(url)}&${encodeURIComponent(paramString)}`;
  const signingKey = `${encodeURIComponent(conn.apiSecret!)}&${encodeURIComponent(conn.accessSecret!)}`;
  const signature = crypto.createHmac("sha1", signingKey).update(baseString).digest("base64");
  oauth.oauth_signature = signature;
  return (
    "OAuth " +
    Object.keys(oauth)
      .sort()
      .map((k) => `${encodeURIComponent(k)}="${encodeURIComponent(oauth[k])}"`)
      .join(", ")
  );
}

async function postX(
  conn: typeof schema.socialConnection.$inferSelect,
  message: string,
): Promise<PostResult> {
  try {
    if (!conn.apiKey || !conn.apiSecret || !conn.accessToken || !conn.accessSecret)
      return { ok: false, error: "Missing X API credentials" };
    const url = "https://api.twitter.com/2/tweets";
    const header = oauthHeader(conn, "POST", url, {});
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: header, "Content-Type": "application/json" },
      body: JSON.stringify({ text: message.slice(0, 280) }),
    });
    const json = (await res.json()) as { data?: { id: string }; detail?: string; title?: string };
    if (!res.ok || !json.data)
      return { ok: false, error: json.detail ?? json.title ?? "X post error" };
    return { ok: true, externalId: json.data.id };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

function publicConn(c: typeof schema.socialConnection.$inferSelect) {
  return {
    id: c.id,
    platform: c.platform,
    enabled: c.enabled,
    accountRef: c.accountRef,
    connected: Boolean(c.accessToken),
    hasApiKeys: Boolean(c.apiKey && c.apiSecret),
  };
}

export const social = {
  connections: authed.handler(async ({ context }) => {
    const rows = await db
      .select()
      .from(schema.socialConnection)
      .where(eq(schema.socialConnection.sellerId, context.user.id));
    return rows.map(publicConn);
  }),

  saveConnection: authed
    .input(
      z.object({
        platform: z.enum(["facebook", "instagram", "x"]),
        enabled: z.boolean().default(true),
        accessToken: z.string().optional(),
        accountRef: z.string().optional(),
        apiKey: z.string().optional(),
        apiSecret: z.string().optional(),
        accessSecret: z.string().optional(),
      }),
    )
    .handler(async ({ context, input }) => {
      const [existing] = await db
        .select()
        .from(schema.socialConnection)
        .where(
          and(
            eq(schema.socialConnection.sellerId, context.user.id),
            eq(schema.socialConnection.platform, input.platform),
          ),
        );
      const values = {
        enabled: input.enabled,
        accessToken: input.accessToken,
        accountRef: input.accountRef,
        apiKey: input.apiKey,
        apiSecret: input.apiSecret,
        accessSecret: input.accessSecret,
        updatedAt: new Date(),
      };
      if (existing) {
        // keep old secret values when a field is left blank on re-save
        const [row] = await db
          .update(schema.socialConnection)
          .set({
            ...values,
            accessToken: input.accessToken || existing.accessToken,
            apiSecret: input.apiSecret || existing.apiSecret,
            accessSecret: input.accessSecret || existing.accessSecret,
          })
          .where(eq(schema.socialConnection.id, existing.id))
          .returning();
        return publicConn(row);
      }
      const [row] = await db
        .insert(schema.socialConnection)
        .values({ sellerId: context.user.id, platform: input.platform, ...values })
        .returning();
      return publicConn(row);
    }),

  deleteConnection: authed
    .input(z.object({ platform: z.enum(["facebook", "instagram", "x"]) }))
    .handler(async ({ context, input }) => {
      await db
        .delete(schema.socialConnection)
        .where(
          and(
            eq(schema.socialConnection.sellerId, context.user.id),
            eq(schema.socialConnection.platform, input.platform),
          ),
        );
      return { deleted: true };
    }),

  publish: authed
    .input(
      z.object({
        productId: z.number(),
        message: z.string().min(1).max(2000),
        platforms: z.array(z.enum(["facebook", "instagram", "x"])).min(1),
      }),
    )
    .handler(async ({ context, input }) => {
      const profile = await getSellerProfile(context.user.id);
      if (!profile?.isPaid) throw new ORPCError("PAYMENT_REQUIRED");

      const [product] = await db
        .select()
        .from(schema.product)
        .where(eq(schema.product.id, input.productId));
      if (!product || product.sellerId !== context.user.id) throw new ORPCError("FORBIDDEN");

      const [firstImage] = await db
        .select()
        .from(schema.productImage)
        .where(eq(schema.productImage.productId, product.id))
        .orderBy(schema.productImage.position);
      const imageUrl = await presignGet(firstImage?.key);

      const conns = await db
        .select()
        .from(schema.socialConnection)
        .where(eq(schema.socialConnection.sellerId, context.user.id));
      const connByPlatform = new Map(conns.map((c) => [c.platform, c]));

      const results: { platform: string; ok: boolean; error?: string }[] = [];
      for (const platform of input.platforms) {
        const conn = connByPlatform.get(platform);
        if (!conn || !conn.enabled) {
          results.push({ platform, ok: false, error: "Not connected" });
          continue;
        }
        let res: PostResult;
        if (platform === "facebook") res = await postFacebook(conn, input.message, imageUrl);
        else if (platform === "instagram") res = await postInstagram(conn, input.message, imageUrl);
        else res = await postX(conn, input.message);

        await db.insert(schema.socialPost).values({
          sellerId: context.user.id,
          productId: product.id,
          platform,
          status: res.ok ? "success" : "failed",
          message: input.message,
          externalId: res.externalId,
          error: res.error,
        });
        results.push({ platform, ok: res.ok, error: res.error });
      }
      return { results };
    }),

  history: authed.handler(async ({ context }) => {
    return db
      .select()
      .from(schema.socialPost)
      .where(eq(schema.socialPost.sellerId, context.user.id))
      .orderBy(desc(schema.socialPost.createdAt))
      .limit(50);
  }),
};
