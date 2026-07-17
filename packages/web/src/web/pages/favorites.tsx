import { Link } from "wouter";
import { Heart } from "lucide-react";
import { Layout } from "../components/layout";
import { ProductGridSkeleton, EmptyState } from "../components/ui-bits";
import { ProductCard } from "../components/product-card";
import { useFavorites } from "../queries/engagement";
import { useSession } from "../hooks/use-session";
import { useAuthDialog } from "../components/auth-dialog";

export default function FavoritesPage() {
  const { isAuthed } = useSession();
  const { open } = useAuthDialog();
  const favorites = useFavorites();

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h1 className="mb-6 font-display text-3xl font-semibold text-ink">Favourites</h1>
        {!isAuthed ? (
          <EmptyState
            icon={<Heart className="size-10" />}
            title="Sign in to see your favourites"
            action={
              <button
                onClick={() => open("signin")}
                className="rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                Sign in
              </button>
            }
          />
        ) : favorites.isLoading ? (
          <ProductGridSkeleton />
        ) : (favorites.data ?? []).length === 0 ? (
          <EmptyState
            icon={<Heart className="size-10" />}
            title="No favourites yet"
            description="Tap the heart on any item to save it here."
            action={
              <Link to="/shop" className="rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground">
                Browse items
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {(favorites.data ?? []).map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
