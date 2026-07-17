import { Link, useLocation } from "wouter";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, ImageOff } from "lucide-react";
import { Layout } from "../components/layout";
import { Spinner, EmptyState } from "../components/ui-bits";
import { money } from "../lib/format";
import { useCart, useSetCartQty, useRemoveCartItem } from "../queries/cart";
import { useSession } from "../hooks/use-session";
import { useAuthDialog } from "../components/auth-dialog";

export default function CartPage() {
  const { isAuthed } = useSession();
  const { open } = useAuthDialog();
  const [, navigate] = useLocation();
  const cart = useCart();
  const setQty = useSetCartQty();
  const removeItem = useRemoveCartItem();

  if (!isAuthed) {
    return (
      <Layout>
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <EmptyState
            icon={<ShoppingBag className="size-10" />}
            title="Your cart awaits"
            description="Sign in to view your cart and check out."
            action={
              <button
                onClick={() => open("signin")}
                className="rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                Sign in
              </button>
            }
          />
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

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="mb-6 font-display text-3xl font-semibold text-ink">Your cart</h1>

        {items.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="size-10" />}
            title="Your cart is empty"
            description="Discover handmade goods from independent makers."
            action={
              <Link to="/shop" className="rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground">
                Start shopping
              </Link>
            }
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-4 rounded-2xl border border-warmborder bg-card p-4"
                >
                  <Link
                    to={`/product/${item.slug}`}
                    className="size-24 shrink-0 overflow-hidden rounded-xl bg-secondary"
                  >
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-warmborder">
                        <ImageOff className="size-6" />
                      </div>
                    )}
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/product/${item.slug}`} className="font-medium text-ink hover:text-clay">
                        {item.title}
                      </Link>
                      <button
                        onClick={() => removeItem.mutate({ id: item.id })}
                        className="rounded-lg p-1.5 text-mutedwarm transition hover:bg-secondary hover:text-clay"
                        aria-label="Remove"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <span className="text-sm text-mutedwarm">{money(item.priceCents)}</span>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center rounded-full border border-warmborder">
                        <button
                          onClick={() => setQty.mutate({ id: item.id, qty: item.qty - 1 })}
                          className="grid size-8 place-items-center text-ink"
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm">{item.qty}</span>
                        <button
                          onClick={() => setQty.mutate({ id: item.id, qty: Math.min(item.stock, item.qty + 1) })}
                          disabled={item.qty >= item.stock}
                          className="grid size-8 place-items-center text-ink disabled:opacity-40"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <span className="font-semibold text-ink">
                        {money(item.priceCents * item.qty)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <aside className="h-fit rounded-2xl border border-warmborder bg-card p-6">
              <h2 className="font-display text-lg font-semibold text-ink">Order summary</h2>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between text-mutedwarm">
                  <span>Subtotal</span>
                  <span className="text-ink">{money(subtotal)}</span>
                </div>
                <div className="flex justify-between text-mutedwarm">
                  <span>Shipping</span>
                  <span className="text-olive">Calculated at checkout</span>
                </div>
              </div>
              <div className="mt-4 flex justify-between border-t border-warmborder pt-4 font-display text-lg font-semibold text-ink">
                <span>Total</span>
                <span>{money(subtotal)}</span>
              </div>
              <button
                onClick={() => navigate("/checkout")}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-clay py-3.5 text-sm font-semibold text-primary-foreground transition hover:bg-clay-dark"
              >
                Checkout <ArrowRight className="size-4" />
              </button>
              <Link
                to="/shop"
                className="mt-3 block text-center text-sm text-mutedwarm hover:text-ink"
              >
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </div>
    </Layout>
  );
}
