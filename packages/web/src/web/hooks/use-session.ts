import { authClient } from "../lib/auth";

export function useSession() {
  const { data, isPending } = authClient.useSession();
  const user = data?.user as
    | { id: string; name: string; email: string; image?: string | null; role?: string | null }
    | undefined;
  return {
    user: user ?? null,
    isAuthed: Boolean(user),
    isAdmin: user?.role === "admin",
    isPending,
  };
}
