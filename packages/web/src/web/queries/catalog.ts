import { useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export type ProductSort = "newest" | "price_asc" | "price_desc" | "popular";

export function useCategories() {
  return useQuery(orpc.catalog.categories.queryOptions({ staleTime: 5 * 60_000 }));
}

export function useProducts(input: {
  categorySlug?: string;
  q?: string;
  sellerSlug?: string;
  sort?: ProductSort;
  featured?: boolean;
  limit?: number;
  offset?: number;
}) {
  return useQuery(orpc.catalog.products.queryOptions({ input }));
}

export function useProduct(slug: string) {
  return useQuery(
    orpc.catalog.product.queryOptions({ input: { slug }, enabled: Boolean(slug) }),
  );
}

export function useShop(slug: string) {
  return useQuery(
    orpc.catalog.seller.queryOptions({ input: { slug }, enabled: Boolean(slug) }),
  );
}

export function useMarketStats() {
  return useQuery(orpc.catalog.stats.queryOptions({ staleTime: 60_000 }));
}
