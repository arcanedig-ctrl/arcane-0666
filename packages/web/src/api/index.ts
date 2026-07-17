import type { RouterClient } from "@orpc/server";
import { createApp } from "./__core/app";
import { auth } from "./auth";
import { ping } from "./routes/ping";
import { catalog } from "./routes/catalog";
import { seller } from "./routes/seller";
import { cart } from "./routes/cart";
import { orders } from "./routes/orders";
import { reviews } from "./routes/reviews";
import { favorites } from "./routes/favorites";
import { social } from "./routes/social";
import { admin } from "./routes/admin";
import { upload } from "./routes/upload";

export const router = {
  ping,
  catalog,
  seller,
  cart,
  orders,
  reviews,
  favorites,
  social,
  admin,
  upload,
};

export type AppRouter = typeof router;
/** Typed client for the router — used by the web and mobile api clients. */
export type AppRouterClient = RouterClient<AppRouter>;

const app = createApp(router);

// Better Auth handler (email/password + managed Google + Autumn plugin endpoints)
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

export default app;
