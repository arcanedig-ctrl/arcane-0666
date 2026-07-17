import { useParams } from "wouter";
import { MapPin, Store } from "lucide-react";
import { Layout } from "../components/layout";
import { Spinner, EmptyState } from "../components/ui-bits";
import { ProductCard } from "../components/product-card";
import { initials } from "../lib/format";
import { useShop } from "../queries/catalog";

export default function StorefrontPage() {
  const { slug } = useParams<{ slug: string }>();
  const shop = useShop(slug);

  if (shop.isLoading) {
    return (
      <Layout>
        <Spinner className="py-32" />
      </Layout>
    );
  }
  if (shop.isError || !shop.data) {
    return (
      <Layout>
        <div className="mx-auto max-w-3xl px-4 py-28 text-center">
          <h1 className="font-display text-2xl text-ink">Shop not found</h1>
        </div>
      </Layout>
    );
  }

  const s = shop.data;

  return (
    <Layout>
      {/* Banner */}
      <div className="relative h-48 w-full overflow-hidden bg-olive sm:h-60">
        {s.banner ? (
          <img src={s.banner} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-olive to-ink" />
        )}
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="-mt-12 flex flex-col items-start gap-4 sm:flex-row sm:items-end">
          <div className="grid size-24 place-items-center overflow-hidden rounded-2xl border-4 border-cream bg-clay text-2xl font-semibold text-white shadow-lg">
            {s.avatar ? (
              <img src={s.avatar} alt="" className="h-full w-full object-cover" />
            ) : (
              initials(s.shopName)
            )}
          </div>
          <div className="pb-1">
            <h1 className="font-display text-3xl font-semibold text-ink">{s.shopName}</h1>
            {s.tagline && <p className="text-mutedwarm">{s.tagline}</p>}
            {s.location && (
              <p className="mt-1 flex items-center gap-1 text-sm text-mutedwarm">
                <MapPin className="size-3.5" /> {s.location}
              </p>
            )}
          </div>
        </div>

        {s.bio && <p className="mt-6 max-w-2xl text-sm leading-relaxed text-ink/80">{s.bio}</p>}

        <div className="mt-10 pb-16">
          <h2 className="mb-5 font-display text-xl font-semibold text-ink">
            {s.products.length} item{s.products.length === 1 ? "" : "s"}
          </h2>
          {s.products.length === 0 ? (
            <EmptyState
              icon={<Store className="size-10" />}
              title="No items yet"
              description="This shop hasn't listed any products."
            />
          ) : (
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
              {s.products.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
