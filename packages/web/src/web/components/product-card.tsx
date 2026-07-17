import { Link } from "wouter";
import { Heart, ImageOff } from "lucide-react";
import { motion } from "motion/react";
import { money } from "../lib/format";
import { Stars } from "./stars";
import { useFavoriteIds, useToggleFavorite } from "../queries/engagement";
import { useAuthDialog } from "./auth-dialog";
import { useSession } from "../hooks/use-session";

type CardProduct = {
  id: number;
  title: string;
  slug: string;
  priceCents: number;
  currency: string;
  primaryImage: string | null;
  rating: number;
  reviewCount: number;
  seller: { shopName: string; slug: string; location: string | null } | null;
};

export function ProductCard({ product, index = 0 }: { product: CardProduct; index?: number }) {
  const { isAuthed } = useSession();
  const { requireAuth } = useAuthDialog();
  const favIds = useFavoriteIds();
  const toggleFav = useToggleFavorite();
  const isFav = (favIds.data ?? []).includes(product.id);

  function onFav(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    requireAuth(() => toggleFav.mutate({ productId: product.id }));
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.4) }}
    >
      <Link to={`/product/${product.slug}`} className="group block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-secondary">
          {product.primaryImage ? (
            <img
              src={product.primaryImage}
              alt={product.title}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-warmborder">
              <ImageOff className="size-10" />
            </div>
          )}
          <button
            onClick={onFav}
            aria-label="Toggle favourite"
            className="absolute right-3 top-3 rounded-full bg-white/90 p-2 shadow-sm backdrop-blur transition hover:scale-110"
          >
            <Heart
              className={`size-4 ${isFav && isAuthed ? "fill-clay text-clay" : "text-ink"}`}
            />
          </button>
        </div>
        <div className="mt-3 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-sm font-medium text-ink group-hover:text-clay">
              {product.title}
            </h3>
            <span className="shrink-0 text-sm font-semibold text-ink">
              {money(product.priceCents, product.currency)}
            </span>
          </div>
          {product.seller && (
            <p className="line-clamp-1 text-xs text-mutedwarm">{product.seller.shopName}</p>
          )}
          {product.reviewCount > 0 && (
            <div className="flex items-center gap-1.5">
              <Stars value={product.rating} size={12} />
              <span className="text-xs text-mutedwarm">({product.reviewCount})</span>
            </div>
          )}
        </div>
      </Link>
    </motion.div>
  );
}
