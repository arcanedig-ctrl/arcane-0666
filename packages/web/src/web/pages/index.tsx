import { Link } from "wouter";
import { motion } from "motion/react";
import {
  Gem,
  Lamp,
  Shirt,
  Palette,
  Watch,
  Scissors,
  Coffee,
  Clock,
  ArrowRight,
  Store,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Layout } from "../components/layout";
import { ProductCard } from "../components/product-card";
import { ProductGridSkeleton, Section } from "../components/ui-bits";
import { useProducts, useCategories, useMarketStats } from "../queries/catalog";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  gem: Gem,
  lamp: Lamp,
  shirt: Shirt,
  palette: Palette,
  watch: Watch,
  scissors: Scissors,
  coffee: Coffee,
  clock: Clock,
};

export default function Index() {
  const featured = useProducts({ featured: true, limit: 8 });
  const newest = useProducts({ sort: "newest", limit: 8 });
  const categories = useCategories();
  const stats = useMarketStats();

  const featuredList = featured.data ?? [];
  const showFeatured = featuredList.length > 0 ? featuredList : (newest.data ?? []);

  return (
    <Layout>
      {/* Hero */}
      <section className="relative mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3.5 py-1.5 text-xs font-medium text-olive">
              <Sparkles className="size-3.5" /> Handmade · Vintage · One-of-a-kind
            </span>
            <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-6xl">
              Find things you can't find <span className="text-clay">anywhere else</span>.
            </h1>
            <p className="mt-5 max-w-md text-lg text-mutedwarm">
              A marketplace built for independent makers and the people who love their work. Shop
              directly from small studios around the world.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-clay px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-clay-dark"
              >
                Start shopping <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/sell"
                className="inline-flex items-center gap-2 rounded-full border border-warmborder bg-white px-6 py-3 text-sm font-semibold text-ink transition hover:bg-secondary"
              >
                <Store className="size-4" /> Open your shop
              </Link>
            </div>
            {stats.data && (
              <div className="mt-9 flex gap-8">
                <div>
                  <div className="font-display text-2xl font-semibold text-ink">
                    {stats.data.productCount.toLocaleString()}
                  </div>
                  <div className="text-xs text-mutedwarm">Unique items</div>
                </div>
                <div>
                  <div className="font-display text-2xl font-semibold text-ink">
                    {stats.data.sellerCount.toLocaleString()}
                  </div>
                  <div className="text-xs text-mutedwarm">Independent shops</div>
                </div>
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="relative"
          >
            <div className="overflow-hidden rounded-3xl shadow-2xl">
              <img src="/images/hero.png" alt="Handmade goods" className="aspect-[4/3] w-full object-cover" />
            </div>
            <div className="absolute -bottom-5 -left-5 hidden rounded-2xl border border-warmborder bg-card px-5 py-4 shadow-xl sm:block">
              <div className="flex items-center gap-2 text-sm font-medium text-ink">
                <ShieldCheck className="size-5 text-olive" /> Secure checkout
              </div>
              <p className="text-xs text-mutedwarm">Support makers directly</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Categories */}
      <Section title="Shop by category" subtitle="Browse curated collections from our makers">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {(categories.data ?? []).map((c, i) => {
            const Icon = ICONS[c.icon ?? ""] ?? Gem;
            return (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <Link
                  to={`/shop?category=${c.slug}`}
                  className="flex flex-col items-center gap-2.5 rounded-2xl border border-warmborder bg-card p-5 text-center transition hover:-translate-y-1 hover:border-clay hover:shadow-md"
                >
                  <span className="grid size-11 place-items-center rounded-full bg-secondary text-clay">
                    <Icon className="size-5" />
                  </span>
                  <span className="text-xs font-medium text-ink">{c.name}</span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </Section>

      {/* Featured */}
      <Section
        title="Featured finds"
        subtitle="Hand-picked pieces we love right now"
        action={
          <Link to="/shop" className="inline-flex items-center gap-1 text-sm font-medium text-clay hover:underline">
            View all <ArrowRight className="size-4" />
          </Link>
        }
      >
        {featured.isLoading || newest.isLoading ? (
          <ProductGridSkeleton />
        ) : showFeatured.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-warmborder bg-card/60 py-16 text-center">
            <p className="font-display text-lg text-ink">The marketplace is just getting started.</p>
            <p className="mt-1 text-sm text-mutedwarm">Be one of the first makers to list an item.</p>
            <Link
              to="/sell"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              <Store className="size-4" /> Open your shop
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {showFeatured.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </Section>

      {/* Seller CTA */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-olive px-8 py-14 text-cream sm:px-14">
          <div className="relative z-10 max-w-xl">
            <h2 className="font-display text-3xl font-semibold sm:text-4xl">
              Turn your craft into a shop.
            </h2>
            <p className="mt-3 text-cream/80">
              Join Trendforce Studio for a one-time registration of €4.99 and start listing your
              products today. Auto-share new listings to Facebook, Instagram and X in one click.
            </p>
            <Link
              to="/sell"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-cream px-6 py-3 text-sm font-semibold text-ink transition hover:bg-white"
            >
              Become a seller <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="pointer-events-none absolute -right-10 -top-10 size-56 rounded-full bg-gold/20 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 right-24 size-56 rounded-full bg-clay/30 blur-2xl" />
        </div>
      </section>

      {/* Newest */}
      <Section
        title="Just listed"
        action={
          <Link to="/shop?sort=newest" className="inline-flex items-center gap-1 text-sm font-medium text-clay hover:underline">
            View all <ArrowRight className="size-4" />
          </Link>
        }
      >
        {newest.isLoading ? (
          <ProductGridSkeleton />
        ) : (newest.data ?? []).length === 0 ? null : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {(newest.data ?? []).map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </Section>
    </Layout>
  );
}
