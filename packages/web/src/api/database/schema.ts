import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export * from "./auth-schema";

// ---------------------------------------------------------------------------
// Seller profiles
// ---------------------------------------------------------------------------
export const sellerProfile = sqliteTable(
  "seller_profile",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").notNull().unique(),
    shopName: text("shop_name").notNull(),
    slug: text("slug").notNull().unique(),
    tagline: text("tagline"),
    bio: text("bio"),
    location: text("location"),
    avatarKey: text("avatar_key"),
    bannerKey: text("banner_key"),
    // one-time 4.99€ registration fee
    isPaid: integer("is_paid", { mode: "boolean" }).notNull().default(false),
    registrationPaidAt: integer("registration_paid_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("seller_profile_user_idx").on(t.userId)],
);

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
export const category = sqliteTable("category", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  icon: text("icon"),
  position: integer("position").notNull().default(0),
});

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------
export const product = sqliteTable(
  "product",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sellerId: text("seller_id").notNull(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull().default(""),
    priceCents: integer("price_cents").notNull().default(0),
    currency: text("currency").notNull().default("EUR"),
    categoryId: integer("category_id"),
    stock: integer("stock").notNull().default(1),
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
    status: text("status").notNull().default("active"), // active | draft | sold_out
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("product_seller_idx").on(t.sellerId),
    index("product_category_idx").on(t.categoryId),
    index("product_status_idx").on(t.status),
  ],
);

export const productImage = sqliteTable(
  "product_image",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: integer("product_id").notNull(),
    key: text("key").notNull(),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("product_image_product_idx").on(t.productId)],
);

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------
export const cartItem = sqliteTable(
  "cart_item",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").notNull(),
    productId: integer("product_id").notNull(),
    qty: integer("qty").notNull().default(1),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("cart_user_idx").on(t.userId)],
);

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
export const order = sqliteTable(
  "order_row",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    buyerId: text("buyer_id").notNull(),
    totalCents: integer("total_cents").notNull().default(0),
    currency: text("currency").notNull().default("EUR"),
    status: text("status").notNull().default("pending"), // pending | paid | shipped | completed | cancelled
    paymentStatus: text("payment_status").notNull().default("unpaid"), // unpaid | paid
    stripeSessionId: text("stripe_session_id"),
    shippingName: text("shipping_name").notNull(),
    shippingEmail: text("shipping_email"),
    shippingAddress: text("shipping_address").notNull(),
    shippingCity: text("shipping_city").notNull(),
    shippingPostal: text("shipping_postal").notNull(),
    shippingCountry: text("shipping_country").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("order_buyer_idx").on(t.buyerId)],
);

export const orderItem = sqliteTable(
  "order_item",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: integer("order_id").notNull(),
    productId: integer("product_id").notNull(),
    sellerId: text("seller_id").notNull(),
    title: text("title").notNull(),
    imageKey: text("image_key"),
    priceCents: integer("price_cents").notNull(),
    qty: integer("qty").notNull().default(1),
    fulfilled: integer("fulfilled", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [
    index("order_item_order_idx").on(t.orderId),
    index("order_item_seller_idx").on(t.sellerId),
  ],
);

// ---------------------------------------------------------------------------
// Reviews & favorites
// ---------------------------------------------------------------------------
export const review = sqliteTable(
  "review",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: integer("product_id").notNull(),
    buyerId: text("buyer_id").notNull(),
    buyerName: text("buyer_name").notNull(),
    rating: integer("rating").notNull().default(5),
    comment: text("comment").notNull().default(""),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("review_product_idx").on(t.productId)],
);

export const favorite = sqliteTable(
  "favorite",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").notNull(),
    productId: integer("product_id").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("favorite_user_idx").on(t.userId)],
);

// ---------------------------------------------------------------------------
// Social media integrations (auto-posting / advertising)
// ---------------------------------------------------------------------------
export const socialConnection = sqliteTable(
  "social_connection",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sellerId: text("seller_id").notNull(),
    platform: text("platform").notNull(), // facebook | instagram | x
    enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
    // credentials/tokens supplied by the seller for their own developer app
    accessToken: text("access_token"),
    accountRef: text("account_ref"), // FB page id / IG business id / X handle
    // X (OAuth 1.0a) extra fields
    apiKey: text("api_key"),
    apiSecret: text("api_secret"),
    accessSecret: text("access_secret"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("social_connection_seller_idx").on(t.sellerId)],
);

export const socialPost = sqliteTable(
  "social_post",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sellerId: text("seller_id").notNull(),
    productId: integer("product_id").notNull(),
    platform: text("platform").notNull(),
    status: text("status").notNull().default("success"), // success | failed
    message: text("message").notNull().default(""),
    externalId: text("external_id"),
    error: text("error"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("social_post_seller_idx").on(t.sellerId)],
);
