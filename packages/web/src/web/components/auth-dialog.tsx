import { createContext, useContext, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Loader2 } from "lucide-react";
import { authClient } from "../lib/auth";
import { useSession } from "../hooks/use-session";

type AuthContextValue = {
  open: (mode?: "signin" | "signup") => void;
  close: () => void;
  /** Runs the action if authed, otherwise opens the dialog. */
  requireAuth: (action: () => void) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuthDialog() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthDialog must be used within AuthDialogProvider");
  return ctx;
}

export function AuthDialogProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const { isAuthed } = useSession();

  const open = useCallback((m: "signin" | "signup" = "signin") => {
    setMode(m);
    setIsOpen(true);
  }, []);
  const close = useCallback(() => setIsOpen(false), []);
  const requireAuth = useCallback(
    (action: () => void) => {
      if (isAuthed) action();
      else open("signin");
    },
    [isAuthed, open],
  );

  return (
    <AuthContext.Provider value={{ open, close, requireAuth }}>
      {children}
      <AnimatePresence>{isOpen && <AuthModal mode={mode} setMode={setMode} onClose={close} />}</AnimatePresence>
    </AuthContext.Provider>
  );
}

function AuthModal({
  mode,
  setMode,
  onClose,
}: {
  mode: "signin" | "signup";
  setMode: (m: "signin" | "signup") => void;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleGoogle() {
    setError(null);
    const result = await authClient.managedAuth.signIn({ provider: "google" });
    if (result.error && result.error.code !== "POPUP_CLOSED") {
      setError(result.error.message ?? "Sign-in failed");
    } else if (!result.error) {
      onClose();
    }
  }

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "signup") {
        const res = await authClient.signUp.email({ name: name || email.split("@")[0], email, password });
        if (res.error) throw new Error(res.error.message);
      } else {
        const res = await authClient.signIn.email({ email, password });
        if (res.error) throw new Error(res.error.message);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        className="relative w-full max-w-md rounded-2xl bg-card p-8 shadow-2xl"
        initial={{ scale: 0.94, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ type: "spring", damping: 24, stiffness: 300 }}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-mutedwarm transition hover:bg-secondary"
        >
          <X className="size-5" />
        </button>

        <div className="mb-6 text-center">
          <div className="font-display text-2xl font-semibold text-ink">
            {mode === "signin" ? "Welcome back" : "Join Trendforce"}
          </div>
          <p className="mt-1 text-sm text-mutedwarm">
            {mode === "signin"
              ? "Sign in to shop, favourite and sell."
              : "Create an account to start shopping and selling."}
          </p>
        </div>

        <button
          onClick={handleGoogle}
          className="mb-5 flex w-full items-center justify-center gap-3 rounded-xl border border-warmborder bg-white py-2.5 text-sm font-medium text-ink transition hover:bg-secondary"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        <div className="mb-5 flex items-center gap-3 text-xs text-mutedwarm">
          <span className="h-px flex-1 bg-warmborder" />
          or
          <span className="h-px flex-1 bg-warmborder" />
        </div>

        <form onSubmit={handleEmail} className="space-y-3">
          {mode === "signup" && (
            <input
              type="text"
              aria-label="Your name"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-warmborder bg-white px-4 py-2.5 text-sm outline-none focus:border-clay"
            />
          )}
          <input
            type="email"
            required
            aria-label="Email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-warmborder bg-white px-4 py-2.5 text-sm outline-none focus:border-clay"
          />
          <input
            type="password"
            required
            minLength={8}
            aria-label="Password"
            placeholder="Password (min 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-warmborder bg-white px-4 py-2.5 text-sm outline-none focus:border-clay"
          />
          {error && <p className="text-sm text-clay">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-clay py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-clay-dark disabled:opacity-60"
          >
            {loading && <Loader2 className="size-4 animate-spin" />}
            {mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-mutedwarm">
          {mode === "signin" ? "New here? " : "Already have an account? "}
          <button
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="font-semibold text-clay hover:underline"
          >
            {mode === "signin" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </motion.div>
    </motion.div>
  );
}

function GoogleIcon() {
  return (
    <svg className="size-5" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}
