import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Loader2, Lock, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Layout } from "../components/layout";
import { Spinner, EmptyState } from "../components/ui-bits";
import { money } from "../lib/format";
import { useCart, useCheckout } from "../queries/cart";
import { useSession } from "../hooks/use-session";

export default function CheckoutPage() {
  const { user, isAuthed } = useSession();
  const cart = useCart();
  const checkout = useCheckout();

  const [form, setForm] = useState({
    shippingName: "",
    shippingEmail: "",
    shippingAddress: "",
    shippingCity: "",
    shippingPostal: "",
    shippingCountry: "",
  });

  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("cancelled")) {
      toast.info("Payment cancelled — your cart is still saved.");
    }
  }, []);

  if (!isAuthed) {
    return (
      <Layout>
        <div className="mx-auto max-w-3xl px-4 py-16">
          <EmptyState title="Please sign in to check out" />
        </div>
      </Layout>
    );
  }
  if (cart.isLoading) {
    return (
      <Layout>
        <Spinner className="py-32" />
      </Layout>
    );
  }

  const items = cart.data?.items ?? [];
  const subtotal = cart.data?.subtotalCents ?? 0;

  if (items.length === 0) {
    return (
      <Layout>
        <div className="mx-auto max-w-3xl px-4 py-16">
          <EmptyState
            icon={<ShoppingBag className="size-10" />}
            title="Your cart is empty"
            action={
              <Link to="/shop" className="rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground">
                Browse items
              </Link>
            }
          />
        </div>
      </Layout>
    );
  }

  function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    checkout.mutate(
      { ...form, shippingEmail: form.shippingEmail || user?.email || undefined },
      {
        onSuccess: (res) => {
          if (res.checkoutUrl) {
            // Hand off to Stripe's hosted, PCI-compliant payment page.
            window.location.href = res.checkoutUrl;
          } else {
            toast.error("Could not start payment. Please try again.");
          }
        },
        onError: (err) => toast.error(err.message || "Checkout failed"),
      },
    );
  }

  const input =
    "w-full rounded-xl border border-warmborder bg-white px-4 py-2.5 text-sm outline-none focus:border-clay";

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="mb-6 font-display text-3xl font-semibold text-ink">Checkout</h1>
        <form onSubmit={placeOrder} className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <div className="rounded-2xl border border-warmborder bg-card p-6">
              <h2 className="mb-4 font-display text-lg font-semibold text-ink">Shipping details</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  aria-label="Full name"
                  placeholder="Full name"
                  value={form.shippingName}
                  onChange={(e) => set("shippingName", e.target.value)}
                  className={`sm:col-span-2 ${input}`}
                />
                <input
                  type="email"
                  aria-label="Email"
                  placeholder="Email"
                  value={form.shippingEmail}
                  onChange={(e) => set("shippingEmail", e.target.value)}
                  className={`sm:col-span-2 ${input}`}
                />
                <input
                  required
                  aria-label="Address"
                  placeholder="Address"
                  value={form.shippingAddress}
                  onChange={(e) => set("shippingAddress", e.target.value)}
                  className={`sm:col-span-2 ${input}`}
                />
                <input
                  required
                  aria-label="City"
                  placeholder="City"
                  value={form.shippingCity}
                  onChange={(e) => set("shippingCity", e.target.value)}
                  className={input}
                />
                <input
                  required
                  aria-label="Postal code"
                  placeholder="Postal code"
                  value={form.shippingPostal}
                  onChange={(e) => set("shippingPostal", e.target.value)}
                  className={input}
                />
                <input
                  required
                  aria-label="Country"
                  placeholder="Country"
                  value={form.shippingCountry}
                  onChange={(e) => set("shippingCountry", e.target.value)}
                  className={`sm:col-span-2 ${input}`}
                />
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-secondary p-4 text-xs text-mutedwarm">
              <Lock className="mt-0.5 size-4 shrink-0 text-olive" />
              <span>
                You'll be taken to Stripe's secure checkout to pay by card. Your order is confirmed
                and each maker is notified as soon as payment succeeds.
              </span>
            </div>
          </div>

          <aside className="h-fit rounded-2xl border border-warmborder bg-card p-6">
            <h2 className="font-display text-lg font-semibold text-ink">Your order</h2>
            <div className="mt-4 space-y-3">
              {items.map((i) => (
                <div key={i.id} className="flex justify-between gap-2 text-sm">
                  <span className="text-mutedwarm">
                    {i.title} <span className="text-ink">× {i.qty}</span>
                  </span>
                  <span className="shrink-0 text-ink">{money(i.priceCents * i.qty)}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-between border-t border-warmborder pt-4 font-display text-lg font-semibold text-ink">
              <span>Total</span>
              <span>{money(subtotal)}</span>
            </div>
            <button
              type="submit"
              disabled={checkout.isPending}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-clay py-3.5 text-sm font-semibold text-primary-foreground transition hover:bg-clay-dark disabled:opacity-60"
            >
              {checkout.isPending && <Loader2 className="size-4 animate-spin" />}
              {checkout.isPending ? "Redirecting to payment…" : `Pay ${money(subtotal)}`}
            </button>
          </aside>
        </form>
      </div>
    </Layout>
  );
}
