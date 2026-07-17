import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AutumnProvider } from "autumn-js/react";
import { Toaster } from "sonner";
import { AuthDialogProvider } from "./auth-dialog";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } },
});

interface ProviderProps {
  children: React.ReactNode;
}

export function Provider({ children }: ProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AutumnProvider useBetterAuth>
        <AuthDialogProvider>{children}</AuthDialogProvider>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#fff",
              color: "#2a2320",
              border: "1px solid #e9dfd2",
              fontFamily: "Plus Jakarta Sans, sans-serif",
            },
          }}
        />
      </AutumnProvider>
    </QueryClientProvider>
  );
}
