import { useParams, Link } from "wouter";
import { CheckCircle2, Package, ImageOff } from "lucide-react";
import { Layout } from "../components/layout";
import { Spinner } from "../components/ui-bits";
import { money, formatDate } from "../lib/format";
import { useOrder } from "../queries/orders";

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const order = useOrder(Number(id));

  if (order.isLoading) {
    return (
      <Layout>
        <Spinner className="py-32" />
      </Layout>
    );
  }
  if (order.isError || !order.data) {
    return (
      <Layout>
        <div className="mx-auto max-w-3xl px-4 py-28 text-center">
          <h1 className="font-display text-2xl text-ink">Order not found</h1>
          <Link to="/orders" className="mt-4 inline-block text-clay hover:underline">
            View your orders
          </Link>
        </div>
      </Layout>
    );
  }

  const o = order.data;

  return (
    <Layout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-warmborder bg-card p-8 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-olive/10 text-olive">
            <CheckCircle2 className="size-8" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Thank you for your order!</h1>
          <p className="mt-1 text-sm text-mutedwarm">
            Order #{o.id} · placed {formatDate(o.createdAt)}
          </p>
        </div>

        <div className="mt-6 rounded-2xl border border-warmborder bg-card p-6">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold text-ink">
            <Package className="size-5" /> Items
          </h2>
          <div className="space-y-4">
            {o.items.map((i) => (
              <div key={i.id} className="flex gap-4">
                <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-secondary">
                  {i.imageUrl ? (
                    <img src={i.imageUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-warmborder">
                      <ImageOff className="size-5" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 items-center justify-between">
                  <div>
                    <p className="font-medium text-ink">{i.title}</p>
                    <p className="text-sm text-mutedwarm">Qty {i.qty}</p>
                  </div>
                  <span className="font-semibold text-ink">{money(i.priceCents * i.qty)}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 flex justify-between border-t border-warmborder pt-4 font-display text-lg font-semibold text-ink">
            <span>Total</span>
            <span>{money(o.totalCents)}</span>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-warmborder bg-card p-6">
          <h2 className="mb-2 font-display text-lg font-semibold text-ink">Shipping to</h2>
          <p className="text-sm text-ink/80">
            {o.shippingName}
            <br />
            {o.shippingAddress}
            <br />
            {o.shippingCity}, {o.shippingPostal}
            <br />
            {o.shippingCountry}
          </p>
        </div>

        <div className="mt-6 flex justify-center gap-3">
          <Link to="/orders" className="rounded-full border border-warmborder bg-white px-5 py-2.5 text-sm font-medium text-ink hover:bg-secondary">
            My orders
          </Link>
          <Link to="/shop" className="rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground">
            Keep shopping
          </Link>
        </div>
      </div>
    </Layout>
  );
}
