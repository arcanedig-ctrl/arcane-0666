import { Link } from "wouter";
import { Package, ImageOff } from "lucide-react";
import { Layout } from "../components/layout";
import { Spinner, EmptyState } from "../components/ui-bits";
import { money, formatDate } from "../lib/format";
import { useMyOrders } from "../queries/orders";
import { useSession } from "../hooks/use-session";
import { useAuthDialog } from "../components/auth-dialog";

const STATUS_STYLES: Record<string, string> = {
  paid: "bg-olive/10 text-olive",
  pending: "bg-gold/15 text-gold",
  shipped: "bg-clay/10 text-clay",
  completed: "bg-olive/10 text-olive",
  cancelled: "bg-destructive/10 text-destructive",
};

export default function OrdersPage() {
  const { isAuthed } = useSession();
  const { open } = useAuthDialog();
  const orders = useMyOrders();

  return (
    <Layout>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="mb-6 font-display text-3xl font-semibold text-ink">My orders</h1>

        {!isAuthed ? (
          <EmptyState
            icon={<Package className="size-10" />}
            title="Sign in to view your orders"
            action={
              <button
                onClick={() => open("signin")}
                className="rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                Sign in
              </button>
            }
          />
        ) : orders.isLoading ? (
          <Spinner />
        ) : (orders.data ?? []).length === 0 ? (
          <EmptyState
            icon={<Package className="size-10" />}
            title="No orders yet"
            description="When you place an order it will appear here."
            action={
              <Link to="/shop" className="rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground">
                Start shopping
              </Link>
            }
          />
        ) : (
          <div className="space-y-5">
            {(orders.data ?? []).map((o) => (
              <div key={o.id} className="rounded-2xl border border-warmborder bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warmborder pb-3">
                  <div>
                    <span className="font-medium text-ink">Order #{o.id}</span>
                    <span className="ml-2 text-sm text-mutedwarm">{formatDate(o.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${STATUS_STYLES[o.status] ?? "bg-secondary text-mutedwarm"}`}>
                      {o.status}
                    </span>
                    <span className="font-semibold text-ink">{money(o.totalCents)}</span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-3">
                  {o.items.map((i) => (
                    <div key={i.id} className="flex items-center gap-2.5">
                      <div className="size-12 overflow-hidden rounded-lg bg-secondary">
                        {i.imageUrl ? (
                          <img src={i.imageUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-warmborder">
                            <ImageOff className="size-4" />
                          </div>
                        )}
                      </div>
                      <span className="text-sm text-ink">
                        {i.title} <span className="text-mutedwarm">× {i.qty}</span>
                      </span>
                    </div>
                  ))}
                </div>
                <Link
                  to={`/order/${o.id}`}
                  className="mt-4 inline-block text-sm font-medium text-clay hover:underline"
                >
                  View details
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
