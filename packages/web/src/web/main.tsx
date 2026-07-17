// Entry point referenced by index.html — composition only, real bootstrap
// lives in __main.tsx (template-managed).
import { authClient } from "./lib/auth";
import "./__main";

// Complete a returning managed sign-in on startup (web redirect leg; no-op on desktop).
// The plugin refreshes the reactive session, so useSession() updates without a reload.
void authClient.managedAuth.handleRedirect();
