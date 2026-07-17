import { useState } from "react";
import { useParams, Link, useLocation } from "wouter";
import { motion } from "motion/react";
import {
  Heart,
  ShoppingBag,
  Minus,
  Plus,
  MapPin,
  ChevronLeft,
  Star,
  ImageOff,
  Loader2,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { Layout } from "../components/layout";
import { Spinner } from "../components/ui-bits";
import { Stars } from "../components/stars";
import { money, formatDate, initials } from "../lib/format";
import { useProduct } from "../queries/catalog";
import { useAddToCart } from "../queries/cart";
import { useFavoriteIds, useToggleFavorite, useAddReview } from "../queries/engagement";
import { useAuthDialog } from "../components/auth-dialog";
import { useSession } from "../hooks/use-session";

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const [, navigate] = useLocation();
  const product = useProduct(slug);
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const addToCart = useAddToCart();
  const favIds = useFavoriteIds();
  const toggleFav = useToggleFavorite();
  const { requireAuth } = useAuthDialog();
  const { isAuthed } = useSession();

  if (product.isLoading) {
    return (
      <Layout>
        <Spinner className="py-32" />
      </Layout>
    );
  }
  if (product.isError || !product.data) {
    return (
      <Layout>
        <div className="mx-auto max-w-3xl px-4 py-28 text-center">
          <h1 className="font-display text-2xl text-ink">Item not found</h1>
          <Link to="/shop" className="mt-4 inline-block text-clay hover:underline">
            Back to shop
          </Link>
        </div>
      </Layout>
    );
  }

  const p = product.data;
  const images = p.images ?? [];
  const isFav = isAuthed && (favIds.data ?? []).includes(p.id);
  const soldOut = p.stock <= 0 || p.status === "sold_out";

  function handleAdd() {
    requireAuth(() =>
      addToCart.mutate(
        { productId: p.id, qty },
        { onSuccess: () => toast.success("Added to cart") },
      ),
    );
  }

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <button
          onClick={() => navigate("/shop")}
          className="mb-6 inline-flex items-center gap-1 text-sm text-mutedwarm hover:text-ink"
        >
          <ChevronLeft className="size-4" /> Back to shop
        </button>

        <div className="grid gap-10 lg:grid-cols-2">
          {/* Gallery */}
          <div>
            <div className="aspect-square overflow-hidden rounded-2xl bg-secondary">
              {images[activeImg]?.url ? (
                <motion.img
                  key={activeImg}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  src={images[activeImg].url!}
                  alt={p.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-warmborder">
                  <ImageOff className="size-14" />
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="mt-3 flex gap-2.5">
                {images.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    aria-label={`View image ${i + 1}`}
                    onClick={() => setActiveImg(i)}
                    className={`size-18 overflow-hidden rounded-lg border-2 transition ${i === activeImg ? "border-clay" : "border-transparent opacity-70"}`}
                  >
                    <img src={img.url!} alt="" className="size-16 object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div>
            {p.sellerCard && (
              <Link
                to={`/shop/${p.sellerCard.slug}`}
                className="inline-flex items-center gap-2 text-sm font-medium text-olive hover:underline"
              >
                <Store className="size-4" /> {p.sellerCard.shopName}
              </Link>
            )}
            <h1 className="mt-2 font-display text-3xl font-semibold text-ink">{p.title}</h1>

            <div className="mt-3 flex items-center gap-3">
              {p.reviewCount > 0 ? (
                <>
                  <Stars value={p.rating} size={16} />
                  <span className="text-sm text-mutedwarm">
                    {p.rating} · {p.reviewCount} review{p.reviewCount === 1 ? "" : "s"}
                  </span>
                </>
              ) : (
                <span className="text-sm text-mutedwarm">No reviews yet</span>
              )}
            </div>

            <div className="mt-5 font-display text-3xl font-semibold text-clay">
              {money(p.priceCents, p.currency)}
            </div>

            {p.description && (
              <p className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-ink/80">
                {p.description}
              </p>
            )}

            {(p.tags ?? []).length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {p.tags.map((t) => (
                  <span key={t} className="rounded-full bg-secondary px-3 py-1 text-xs text-mutedwarm">
                    #{t}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-7 flex items-center gap-4">
              <div className="flex items-center rounded-full border border-warmborder">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="grid size-10 place-items-center text-ink disabled:opacity-40"
                  disabled={qty <= 1}
                >
                  <Minus className="size-4" />
                </button>
                <span className="w-8 text-center text-sm font-medium">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(p.stock, q + 1))}
                  className="grid size-10 place-items-center text-ink disabled:opacity-40"
                  disabled={qty >= p.stock}
                >
                  <Plus className="size-4" />
                </button>
              </div>
              <span className="text-xs text-mutedwarm">
                {soldOut ? "Sold out" : `${p.stock} in stock`}
              </span>
            </div>

            <div className="mt-5 flex gap-3">
              <button
                onClick={handleAdd}
                disabled={soldOut || addToCart.isPending}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-clay py-3.5 text-sm font-semibold text-primary-foreground transition hover:bg-clay-dark disabled:opacity-50"
              >
                {addToCart.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ShoppingBag className="size-4" />
                )}
                {soldOut ? "Sold out" : "Add to cart"}
              </button>
              <button
                onClick={() => requireAuth(() => toggleFav.mutate({ productId: p.id }))}
                className="grid size-12 place-items-center rounded-full border border-warmborder bg-white transition hover:bg-secondary"
                aria-label="Favourite"
              >
                <Heart className={`size-5 ${isFav ? "fill-clay text-clay" : "text-ink"}`} />
              </button>
            </div>

            {p.sellerCard && (
              <div className="mt-8 flex items-center gap-3 rounded-2xl border border-warmborder bg-card p-4">
                <div className="grid size-12 place-items-center overflow-hidden rounded-full bg-olive text-white">
                  {p.sellerCard.avatar ? (
                    <img src={p.sellerCard.avatar} alt="" className="h-full w-full object-cover" />
                  ) : (
                    initials(p.sellerCard.shopName)
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link to={`/shop/${p.sellerCard.slug}`} className="font-medium text-ink hover:text-clay">
                    {p.sellerCard.shopName}
                  </Link>
                  {p.sellerCard.location && (
                    <p className="flex items-center gap-1 text-xs text-mutedwarm">
                      <MapPin className="size-3" /> {p.sellerCard.location}
                    </p>
                  )}
                </div>
                <Link
                  to={`/shop/${p.sellerCard.slug}`}
                  className="rounded-full border border-warmborder px-4 py-2 text-xs font-medium text-ink hover:bg-secondary"
                >
                  Visit shop
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Reviews */}
        <div className="mt-16 border-t border-warmborder pt-10">
          <h2 className="font-display text-2xl font-semibold text-ink">Reviews</h2>
          <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_360px]">
            <div className="space-y-5">
              {(p.reviews ?? []).length === 0 ? (
                <p className="text-sm text-mutedwarm">No reviews yet. Be the first to review this item.</p>
              ) : (
                (p.reviews ?? []).map((r) => (
                  <div key={r.id} className="rounded-xl border border-warmborder bg-card p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="grid size-8 place-items-center rounded-full bg-secondary text-xs font-semibold text-ink">
                          {initials(r.buyerName)}
                        </div>
                        <span className="text-sm font-medium text-ink">{r.buyerName}</span>
                      </div>
                      <span className="text-xs text-mutedwarm">{formatDate(r.createdAt)}</span>
                    </div>
                    <Stars value={r.rating} size={13} className="mt-2" />
                    {r.comment && <p className="mt-2 text-sm text-ink/80">{r.comment}</p>}
                  </div>
                ))
              )}
            </div>
            <ReviewForm productId={p.id} />
          </div>
        </div>
      </div>
    </Layout>
  );
}

function ReviewForm({ productId }: { productId: number }) {
  const { isAuthed } = useSession();
  const { open } = useAuthDialog();
  const addReview = useAddReview();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  if (!isAuthed) {
    return (
      <div className="rounded-2xl border border-warmborder bg-card p-6">
        <h3 className="font-display text-lg font-semibold text-ink">Share your thoughts</h3>
        <p className="mt-1 text-sm text-mutedwarm">Sign in to leave a review.</p>
        <button
          onClick={() => open("signin")}
          className="mt-4 rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Sign in
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        addReview.mutate(
          { productId, rating, comment },
          {
            onSuccess: () => {
              toast.success("Review posted");
              setComment("");
              setRating(5);
            },
          },
        );
      }}
      className="h-fit rounded-2xl border border-warmborder bg-card p-6"
    >
      <h3 className="font-display text-lg font-semibold text-ink">Write a review</h3>
      <div className="mt-3 flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" onClick={() => setRating(i)}>
            <Star className={`size-6 ${i <= rating ? "fill-gold text-gold" : "text-warmborder"}`} />
          </button>
        ))}
      </div>
      <textarea
        aria-label="Review comment"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="What did you think?"
        rows={4}
        className="mt-3 w-full rounded-xl border border-warmborder bg-white p-3 text-sm outline-none focus:border-clay"
      />
      <button
        type="submit"
        disabled={addReview.isPending}
        className="mt-3 inline-flex items-center gap-2 rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
      >
        {addReview.isPending && <Loader2 className="size-4 animate-spin" />}
        Post review
      </button>
    </form>
  );
}
