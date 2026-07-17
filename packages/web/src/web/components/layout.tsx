import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Store,
  LayoutDashboard,
  Package,
  LogOut,
  Menu,
  X,
  Sparkles,
} from "lucide-react";
import { authClient } from "../lib/auth";
import { useSession } from "../hooks/use-session";
import { useCartCount } from "../queries/cart";
import { useCategories } from "../queries/catalog";
import { useAuthDialog } from "./auth-dialog";
import { initials } from "../lib/format";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background paper-texture">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

function Header() {
  const [, navigate] = useLocation();
  const { user, isAuthed, isAdmin } = useSession();
  const cartCount = useCartCount();
  const categories = useCategories();
  const { open } = useAuthDialog();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
  }

  const count = cartCount.data ?? 0;

  return (
    <header className="sticky top-0 z-50 border-b border-warmborder bg-cream/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3.5 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <span className="grid size-9 place-items-center rounded-lg bg-clay text-primary-foreground">
            <Sparkles className="size-5" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-ink">
            Trendforce<span className="text-clay"> Studio</span>
          </span>
        </Link>

        <form onSubmit={submitSearch} className="relative hidden flex-1 md:block">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-mutedwarm" />
          <input
            aria-label="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search handmade goods, shops, ideas…"
            className="w-full rounded-full border border-warmborder bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-clay"
          />
        </form>

        <div className="ml-auto flex items-center gap-1.5">
          <Link
            to="/sell"
            className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-secondary sm:block"
          >
            Sell
          </Link>

          <button
            onClick={() => (isAuthed ? navigate("/favorites") : open("signin"))}
            className="hidden rounded-full p-2.5 text-ink transition hover:bg-secondary sm:block"
            aria-label="Favourites"
          >
            <Heart className="size-5" />
          </button>

          <button
            onClick={() => (isAuthed ? navigate("/cart") : open("signin"))}
            className="relative rounded-full p-2.5 text-ink transition hover:bg-secondary"
            aria-label="Cart"
          >
            <ShoppingBag className="size-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-clay text-[10px] font-bold text-primary-foreground">
                {count}
              </span>
            )}
          </button>

          {isAuthed ? (
            <div ref={menuRef} className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="grid size-9 place-items-center overflow-hidden rounded-full bg-olive text-sm font-semibold text-white"
              >
                {user?.image ? (
                  <img src={user.image} alt="" className="h-full w-full object-cover" />
                ) : (
                  initials(user?.name)
                )}
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-warmborder bg-card py-1.5 shadow-xl">
                  <div className="border-b border-warmborder px-4 py-2.5">
                    <p className="truncate text-sm font-medium text-ink">{user?.name}</p>
                    <p className="truncate text-xs text-mutedwarm">{user?.email}</p>
                  </div>
                  <MenuLink to="/orders" icon={<Package className="size-4" />} onClick={() => setMenuOpen(false)}>
                    My orders
                  </MenuLink>
                  <MenuLink to="/favorites" icon={<Heart className="size-4" />} onClick={() => setMenuOpen(false)}>
                    Favourites
                  </MenuLink>
                  <MenuLink to="/seller" icon={<Store className="size-4" />} onClick={() => setMenuOpen(false)}>
                    Seller dashboard
                  </MenuLink>
                  {isAdmin && (
                    <MenuLink
                      to="/admin"
                      icon={<LayoutDashboard className="size-4" />}
                      onClick={() => setMenuOpen(false)}
                    >
                      Admin
                    </MenuLink>
                  )}
                  <button
                    onClick={async () => {
                      setMenuOpen(false);
                      await authClient.signOut();
                      navigate("/");
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-ink transition hover:bg-secondary"
                  >
                    <LogOut className="size-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => open("signin")}
              className="flex items-center gap-2 rounded-full bg-clay px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-clay-dark"
            >
              <User className="size-4" />
              <span className="hidden sm:inline">Sign in</span>
            </button>
          )}

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-full p-2.5 text-ink transition hover:bg-secondary md:hidden"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Category nav (desktop) */}
      <nav className="hidden border-t border-warmborder/60 md:block">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 no-scrollbar sm:px-6">
          <Link
            to="/shop"
            className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-mutedwarm transition hover:bg-secondary hover:text-ink"
          >
            All items
          </Link>
          {(categories.data ?? []).map((c) => (
            <Link
              key={c.id}
              to={`/shop?category=${c.slug}`}
              className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-mutedwarm transition hover:bg-secondary hover:text-ink"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-warmborder bg-cream px-4 py-4 md:hidden">
          <form onSubmit={submitSearch} className="relative mb-4">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-mutedwarm" />
            <input
              aria-label="Search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search…"
              className="w-full rounded-full border border-warmborder bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-clay"
            />
          </form>
          <div className="flex flex-wrap gap-2">
            <Link to="/shop" onClick={() => setMobileOpen(false)} className="rounded-full bg-secondary px-3 py-1.5 text-sm">
              All items
            </Link>
            {(categories.data ?? []).map((c) => (
              <Link
                key={c.id}
                to={`/shop?category=${c.slug}`}
                onClick={() => setMobileOpen(false)}
                className="rounded-full bg-secondary px-3 py-1.5 text-sm"
              >
                {c.name}
              </Link>
            ))}
            <Link to="/sell" onClick={() => setMobileOpen(false)} className="rounded-full bg-clay px-3 py-1.5 text-sm text-primary-foreground">
              Sell on Trendforce
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

function MenuLink({
  to,
  icon,
  children,
  onClick,
}: {
  to: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink transition hover:bg-secondary"
    >
      {icon}
      {children}
    </Link>
  );
}

function Footer() {
  return (
    <footer className="border-t border-warmborder bg-ink text-cream/80">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-clay text-primary-foreground">
              <Sparkles className="size-4" />
            </span>
            <span className="font-display text-lg font-semibold text-cream">Trendforce Studio</span>
          </div>
          <p className="mt-3 max-w-sm text-sm text-cream/60">
            A curated marketplace for independent makers. Handmade, vintage and one-of-a-kind goods
            from sellers around the world.
          </p>
        </div>
        <div>
          <h4 className="mb-3 font-display text-sm font-semibold text-cream">Marketplace</h4>
          <ul className="space-y-2 text-sm text-cream/60">
            <li><Link to="/shop" className="hover:text-cream">Browse all</Link></li>
            <li><Link to="/sell" className="hover:text-cream">Sell your work</Link></li>
            <li><Link to="/orders" className="hover:text-cream">My orders</Link></li>
            <li><Link to="/favorites" className="hover:text-cream">Favourites</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 font-display text-sm font-semibold text-cream">Contact</h4>
          <ul className="space-y-2 text-sm text-cream/60">
            <li>Trendforce Studio</li>
            <li>Sütiste tee 33, Estonia</li>
            <li>
              <a href="mailto:arcanedig@gmail.com" className="hover:text-cream">
                arcanedig@gmail.com
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-cream/50 sm:flex-row sm:px-6">
          <span>© {new Date().getFullYear()} Trendforce Studio. All rights reserved.</span>
          <span>Made with care for independent makers.</span>
        </div>
      </div>
    </footer>
  );
}
