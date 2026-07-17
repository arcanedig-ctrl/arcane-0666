import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { auth } from "../auth";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: string | null;
};

/** Optional auth — `context.user` is the session user or null. */
export const withUser = base.use(async ({ context, next }) => {
  const session = await auth.api.getSession({ headers: context.headers });
  return next({
    context: {
      user: (session?.user as SessionUser | undefined) ?? null,
      session: session?.session ?? null,
    },
  });
});

/** Protected procedures — rejects unauthenticated calls; `context.user` is non-null. */
export const authed = base.use(async ({ context, next }) => {
  const session = await auth.api.getSession({ headers: context.headers });
  if (!session) throw new ORPCError("UNAUTHORIZED");
  return next({
    context: {
      user: session.user as SessionUser,
      session: session.session,
    },
  });
});

/** Admin-only procedures. */
export const adminOnly = base.use(async ({ context, next }) => {
  const session = await auth.api.getSession({ headers: context.headers });
  if (!session) throw new ORPCError("UNAUTHORIZED");
  const user = session.user as SessionUser;
  if (user.role !== "admin") throw new ORPCError("FORBIDDEN");
  return next({ context: { user, session: session.session } });
});
