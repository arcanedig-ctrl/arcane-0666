import { useEffect, useRef, useState } from "react";
import { useLocation, Link } from "wouter";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Layout } from "../components/layout";
import { useConfirmPayment } from "../queries/cart";

export default function CheckoutCompletePage() {
  const [, navigate] = useLocation();
  const confirm = useConfirmPayment();
  const [status, setStatus] = useState<"verifying" | "paid" | "error">("verifying");
  const [message, setMessage] = useState("Confirming your payment with Stripe…");
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const params = new URLSearchParams(window.location.search);
    const orderId = Number(params.get("order"));
    const sessionId = params.get("session_id");
    if (!orderId || !sessionId) {
      setStatus("error");
      setMessage("Missing payment details.");
      return;
    }
    confirm.mutate(
      { orderId, sessionId },
      {
        onSuccess: () => {
          setStatus("paid");
          setTimeout(() => navigate(`/order/${orderId}`), 1200);
        },
        onError: (err) => {
          setStatus("error");
          setMessage(err.message || "We couldn't confirm your payment.");
        },
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Layout>
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-28 text-center">
        {status === "verifying" && (
          <>
            <Loader2 className="size-10 animate-spin text-clay" />
            <h1 className="font-display text-2xl font-semibold text-ink">Just a moment</h1>
            <p className="text-sm text-mutedwarm">{message}</p>
          </>
        )}
        {status === "paid" && (
          <>
            <CheckCircle2 className="size-12 text-olive" />
            <h1 className="font-display text-2xl font-semibold text-ink">Payment successful</h1>
            <p className="text-sm text-mutedwarm">Taking you to your order…</p>
          </>
        )}
        {status === "error" && (
          <>
            <XCircle className="size-12 text-clay" />
            <h1 className="font-display text-2xl font-semibold text-ink">Payment not confirmed</h1>
            <p className="text-sm text-mutedwarm">{message}</p>
            <div className="mt-2 flex gap-3">
              <Link
                to="/cart"
                className="rounded-full border border-warmborder px-5 py-2.5 text-sm font-semibold text-ink hover:bg-secondary"
              >
                Back to cart
              </Link>
              <Link
                to="/orders"
                className="rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                View orders
              </Link>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
