import { useMemo, useState, useEffect } from "react";
import { useSearch, useLocation } from "wouter";
import { SlidersHorizontal, Search, PackageSearch } from "lucide-react";
import { Layout } from "../components/layout";
import { ProductCard } from "../components/product-card";
import { ProductGridSkeleton, EmptyState } from "../components/ui-bits";
import { useProducts, useCategories, type ProductSort } from "../queries/catalog";

const SORTS: { value: ProductSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

export default function ShopPage() {
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = useMemo(() => new URLSearchParams(search), [search]);

  const category = params.get("category") ?? undefined;
  const q = params.get("q") ?? undefined;
  const sort = (params.get("sort") as ProductSort) ?? "newest";

  const [searchInput, setSearchInput] = useState(q ?? "");
  useEffect(() => setSearchInput(q ?? ""), [q]);

  const categories = useCategories();
  const products = useProducts({ categorySlug: category, q, sort, limit: 60 });

  function setParam(key: string, value?: string) {
    const next = new URLSearchParams(search);
    if (value) next.set(key, value);
    else next.delete(key);
    navigate(`/shop?${next.toString()}`);
  }

  const activeCat = categories.data?.find((c) => c.slug === category);
  const title = activeCat ? activeCat.name : q ? `Results for “${q}”` : "All items";

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="font-display text-3xl font-semibold text-ink">{title}</h1>
          <p className="mt-1 text-sm text-mutedwarm">
            {products.data ? `${products.data.length} item${products.data.length === 1 ? "" : "s"}` : "Loading…"}
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
          {/* Sidebar */}
          <aside className="space-y-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setParam("q", searchInput.trim() || undefined);
              }}
              className="relative"
            >
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mutedwarm" />
              <input
                aria-label="Search items"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search items…"
                className="w-full rounded-full border border-warmborder bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-clay"
              />
            </form>

            <div>
              <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
                <SlidersHorizontal className="size-4" /> Categories
              </h3>
              <div className="flex flex-col gap-0.5">
                <button
                  onClick={() => setParam("category", undefined)}
                  className={`rounded-lg px-3 py-2 text-left text-sm transition ${!category ? "bg-clay text-primary-foreground" : "text-ink hover:bg-secondary"}`}
                >
                  All categories
                </button>
                {(categories.data ?? []).map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setParam("category", c.slug)}
                    className={`rounded-lg px-3 py-2 text-left text-sm transition ${category === c.slug ? "bg-clay text-primary-foreground" : "text-ink hover:bg-secondary"}`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Results */}
          <div>
            <div className="mb-5 flex items-center justify-end">
              <label className="flex items-center gap-2 text-sm text-mutedwarm">
                Sort
                <select
                  value={sort}
                  onChange={(e) => setParam("sort", e.target.value)}
                  className="rounded-lg border border-warmborder bg-white px-3 py-2 text-sm text-ink outline-none focus:border-clay"
                >
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {products.isLoading ? (
              <ProductGridSkeleton count={9} />
            ) : (products.data ?? []).length === 0 ? (
              <EmptyState
                icon={<PackageSearch className="size-10" />}
                title="No items found"
                description="Try a different category or search term."
              />
            ) : (
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
                {(products.data ?? []).map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
