import { useState, useEffect } from "react";
import { useSearch } from "wouter";
import { useCustomer } from "autumn-js/react";
import {
  Store,
  Package,
  ShoppingCart,
  Megaphone,
  Settings,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  CheckCircle2,
  Sparkles,
  ImageOff,
  Upload,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Layout } from "../components/layout";
import { Spinner } from "../components/ui-bits";
import { SocialPanel } from "../components/seller/social-panel";
import { ProductFormModal, type EditableProduct } from "../components/seller/product-form";
import { money } from "../lib/format";
import { uploadFile } from "../lib/upload";
import { useSession } from "../hooks/use-session";
import { useAuthDialog } from "../components/auth-dialog";
import {
  useSellerMe,
  useMyProducts,
  useSellerOrders,
  useSaveProfile,
  useActivateSeller,
  useDeleteProduct,
  useFulfillItem,
} from "../queries/seller";

const FEE_LABEL = "€4.99";

export default function SellerPage() {
  const { isAuthed } = useSession();
  const { open } = useAuthDialog();
  const me = useSellerMe();
  const activate = useActivateSeller();
  const search = useSearch();

  // Return from Stripe checkout → activate shop.
  useEffect(() => {
    if (new URLSearchParams(search).get("paid") === "1") {
      activate.mutate(undefined, {
        onSuccess: () => toast.success("Welcome aboard! Your shop is now active."),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Autumn granted access but profile not flagged paid yet → activate silently.
  useEffect(() => {
    if (me.data?.hasAccess && !me.data.isActive && me.data.profile) {
      activate.mutate(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.data?.hasAccess, me.data?.isActive]);

  if (!isAuthed) {
    return (
      <Layout>
        <SellIntro onSignIn={() => open("signup")} />
      </Layout>
    );
  }

  if (me.isLoading) {
    return (
      <Layout>
        <Spinner className="py-32" />
      </Layout>
    );
  }

  const data = me.data;
  if (!data?.profile) {
    return (
      <Layout>
        <ProfileForm mode="create" />
      </Layout>
    );
  }
  if (!data.isActive) {
    return (
      <Layout>
        <PaymentGate />
      </Layout>
    );
  }

  return (
    <Layout>
      <Dashboard />
    </Layout>
  );
}

function SellIntro({ onSignIn }: { onSignIn: () => void }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
      <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3.5 py-1.5 text-xs font-medium text-olive">
        <Sparkles className="size-3.5" /> Sell on Trendforce Studio
      </span>
      <h1 className="mt-5 font-display text-4xl font-semibold text-ink sm:text-5xl">
        Open your shop for {FEE_LABEL}
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-mutedwarm">
        A one-time registration fee unlocks unlimited product listings, a custom storefront, order
        management and one-click social media posting to Facebook, Instagram and X.
      </p>
      <button
        onClick={onSignIn}
        className="mt-8 rounded-full bg-clay px-7 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-clay-dark"
      >
        Create an account to start
      </button>
      <div className="mt-12 grid gap-4 text-left sm:grid-cols-3">
        {[
          { icon: <Store className="size-5" />, t: "Your own storefront", d: "A branded shop page with banner, bio and all your listings." },
          { icon: <Megaphone className="size-5" />, t: "Auto-post to socials", d: "Push new products to Facebook, Instagram and X in one click." },
          { icon: <ShoppingCart className="size-5" />, t: "Manage orders", d: "Track and fulfil orders from a simple dashboard." },
        ].map((f) => (
          <div key={f.t} className="rounded-2xl border border-warmborder bg-card p-5">
            <span className="grid size-10 place-items-center rounded-xl bg-secondary text-clay">{f.icon}</span>
            <h3 className="mt-3 font-medium text-ink">{f.t}</h3>
            <p className="mt-1 text-sm text-mutedwarm">{f.d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ImageField({
  label,
  value,
  onChange,
  aspect = "square",
}: {
  label: string;
  value: string | null;
  onChange: (key: string, url: string) => void;
  aspect?: "square" | "wide";
}) {
  const [uploading, setUploading] = useState(false);
  async function onFile(f: File | undefined) {
    if (!f) return;
    setUploading(true);
    try {
      const key = await uploadFile(f);
      onChange(key, URL.createObjectURL(f));
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  }
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      <label
        className={`flex cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-warmborder bg-secondary text-mutedwarm transition hover:border-clay ${aspect === "wide" ? "aspect-[4/1]" : "size-28"}`}
      >
        {uploading ? (
          <Loader2 className="size-5 animate-spin" />
        ) : value ? (
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-1 text-xs">
            <Upload className="size-5" /> Upload
          </div>
        )}
        <input type="file" accept="image/*" aria-label={label} className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>
    </div>
  );
}

function ProfileForm({ mode }: { mode: "create" | "edit" }) {
  const me = useSellerMe();
  const save = useSaveProfile();
  const p = me.data?.profile;
  const [shopName, setShopName] = useState(p?.shopName ?? "");
  const [tagline, setTagline] = useState(p?.tagline ?? "");
  const [bio, setBio] = useState(p?.bio ?? "");
  const [location, setLocation] = useState(p?.location ?? "");
  const [avatar, setAvatar] = useState<{ key?: string; url: string | null }>({ url: p?.avatar ?? null });
  const [banner, setBanner] = useState<{ key?: string; url: string | null }>({ url: p?.banner ?? null });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    save.mutate(
      {
        shopName,
        tagline: tagline || undefined,
        bio: bio || undefined,
        location: location || undefined,
        avatarKey: avatar.key,
        bannerKey: banner.key,
      },
      {
        onSuccess: () => toast.success(mode === "create" ? "Shop created — now unlock listing" : "Shop updated"),
        onError: (err) => toast.error(err.message),
      },
    );
  }

  const input =
    "w-full rounded-xl border border-warmborder bg-white px-4 py-2.5 text-sm outline-none focus:border-clay";

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      {mode === "create" && (
        <div className="mb-8 text-center">
          <h1 className="font-display text-3xl font-semibold text-ink">Set up your shop</h1>
          <p className="mt-1 text-mutedwarm">Tell buyers who you are. You can change this anytime.</p>
        </div>
      )}
      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-warmborder bg-card p-6">
        <ImageField label="Shop banner" value={banner.url} aspect="wide" onChange={(key, url) => setBanner({ key, url })} />
        <div className="flex items-end gap-4">
          <ImageField label="Shop logo" value={avatar.url} onChange={(key, url) => setAvatar({ key, url })} />
        </div>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink">Shop name</span>
          <input required aria-label="Shop name" value={shopName} onChange={(e) => setShopName(e.target.value)} className={input} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink">Tagline</span>
          <input aria-label="Tagline" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Handcrafted ceramics from Tallinn" className={input} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink">About your shop</span>
          <textarea rows={4} aria-label="About your shop" value={bio} onChange={(e) => setBio(e.target.value)} className={input} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink">Location</span>
          <input aria-label="Location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Tallinn, Estonia" className={input} />
        </label>
        <button
          type="submit"
          disabled={save.isPending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-clay py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {save.isPending && <Loader2 className="size-4 animate-spin" />}
          {mode === "create" ? "Continue to registration" : "Save changes"}
        </button>
      </form>
    </div>
  );
}

function PaymentGate() {
  const { attach, isPending } = useCustomer();
  const activate = useActivateSeller();
  const me = useSellerMe();

  function pay() {
    attach({
      planId: "seller",
      successUrl: `${window.location.origin}/seller?paid=1`,
    });
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-warmborder bg-card p-8 text-center shadow-sm">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-clay text-primary-foreground">
          <Store className="size-7" />
        </span>
        <h1 className="mt-5 font-display text-2xl font-semibold text-ink">One last step</h1>
        <p className="mt-2 text-sm text-mutedwarm">
          Pay the one-time seller registration fee to unlock product listings and start selling on
          Trendforce Studio.
        </p>
        <div className="mt-6 rounded-2xl bg-secondary p-5">
          <div className="font-display text-4xl font-semibold text-ink">{FEE_LABEL}</div>
          <div className="text-xs text-mutedwarm">one-time · lifetime seller access</div>
        </div>
        <ul className="mt-5 space-y-2 text-left text-sm text-ink/80">
          {["Unlimited product listings", "Branded storefront", "Order management", "Social media auto-posting"].map((f) => (
            <li key={f} className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-olive" /> {f}
            </li>
          ))}
        </ul>
        <button
          onClick={pay}
          disabled={isPending}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-clay py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {isPending && <Loader2 className="size-4 animate-spin" />}
          Pay {FEE_LABEL} & activate
        </button>
        <button
          onClick={() => activate.mutate(undefined, { onError: (e) => toast.error(e.message) })}
          className="mt-3 text-xs text-mutedwarm hover:text-ink"
        >
          Already paid? Refresh status
        </button>
        {me.data?.profile && (
          <p className="mt-4 text-xs text-mutedwarm">Shop: {me.data.profile.shopName}</p>
        )}
      </div>
    </div>
  );
}

type Tab = "overview" | "products" | "orders" | "marketing" | "settings";

function Dashboard() {
  const [tab, setTab] = useState<Tab>("overview");
  const me = useSellerMe();
  const products = useMyProducts();
  const orders = useSellerOrders();
  const [editing, setEditing] = useState<EditableProduct | undefined>(undefined);

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Overview", icon: <TrendingUp className="size-4" /> },
    { id: "products", label: "Products", icon: <Package className="size-4" /> },
    { id: "orders", label: "Orders", icon: <ShoppingCart className="size-4" /> },
    { id: "marketing", label: "Marketing", icon: <Megaphone className="size-4" /> },
    { id: "settings", label: "Shop settings", icon: <Settings className="size-4" /> },
  ];

  const productList = products.data ?? [];
  const orderItems = orders.data ?? [];
  const revenue = orderItems.reduce((s, i) => s + i.priceCents * i.qty, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">{me.data?.profile?.shopName}</h1>
          <p className="text-sm text-mutedwarm">Seller dashboard</p>
        </div>
        <button
          onClick={() => setEditing(null)}
          className="inline-flex items-center gap-2 rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-clay-dark"
        >
          <Plus className="size-4" /> New product
        </button>
      </div>

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-warmborder no-scrollbar">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition ${tab === t.id ? "border-clay text-clay" : "border-transparent text-mutedwarm hover:text-ink"}`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      <div className="py-8">
        {tab === "overview" && (
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Products listed" value={productList.length.toString()} icon={<Package className="size-5" />} />
            <StatCard label="Items sold" value={orderItems.reduce((s, i) => s + i.qty, 0).toString()} icon={<ShoppingCart className="size-5" />} />
            <StatCard label="Revenue" value={money(revenue)} icon={<TrendingUp className="size-5" />} />
          </div>
        )}

        {tab === "products" && (
          <ProductsTab list={productList} loading={products.isLoading} onEdit={(p) => setEditing(p)} />
        )}

        {tab === "orders" && <OrdersTab items={orderItems} loading={orders.isLoading} />}

        {tab === "marketing" && <SocialPanel />}

        {tab === "settings" && <ProfileForm mode="edit" />}
      </div>

      {editing !== undefined && (
        <ProductFormModal product={editing} onClose={() => setEditing(undefined)} />
      )}
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-warmborder bg-card p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-mutedwarm">{label}</span>
        <span className="grid size-9 place-items-center rounded-lg bg-secondary text-clay">{icon}</span>
      </div>
      <div className="mt-2 font-display text-3xl font-semibold text-ink">{value}</div>
    </div>
  );
}

function ProductsTab({
  list,
  loading,
  onEdit,
}: {
  list: EnrichedRow[];
  loading: boolean;
  onEdit: (p: EditableProduct) => void;
}) {
  const del = useDeleteProduct();
  if (loading) return <Spinner />;
  if (list.length === 0)
    return (
      <div className="rounded-2xl border border-dashed border-warmborder py-16 text-center text-mutedwarm">
        No products yet. Click “New product” to list your first item.
      </div>
    );
  return (
    <div className="overflow-hidden rounded-2xl border border-warmborder">
      {list.map((p) => (
        <div key={p.id} className="flex items-center gap-4 border-b border-warmborder bg-card px-4 py-3 last:border-0">
          <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-secondary">
            {p.primaryImage ? (
              <img src={p.primaryImage} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-warmborder">
                <ImageOff className="size-5" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-ink">{p.title}</p>
            <p className="text-xs text-mutedwarm">
              {money(p.priceCents)} · {p.stock} in stock ·{" "}
              <span className="capitalize">{p.status}</span>
            </p>
          </div>
          <button
            onClick={() =>
              onEdit({
                id: p.id,
                title: p.title,
                description: p.description,
                priceCents: p.priceCents,
                categoryId: p.categoryId,
                stock: p.stock,
                tags: p.tags,
                status: p.status,
                images: p.images,
              })
            }
            className="rounded-lg p-2 text-mutedwarm hover:bg-secondary hover:text-ink"
          >
            <Pencil className="size-4" />
          </button>
          <button
            onClick={() => {
              if (confirm(`Delete “${p.title}”?`))
                del.mutate({ id: p.id }, { onSuccess: () => toast.success("Deleted") });
            }}
            className="rounded-lg p-2 text-mutedwarm hover:bg-secondary hover:text-clay"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

function OrdersTab({ items, loading }: { items: SellerOrderItem[]; loading: boolean }) {
  const fulfill = useFulfillItem();
  if (loading) return <Spinner />;
  if (items.length === 0)
    return (
      <div className="rounded-2xl border border-dashed border-warmborder py-16 text-center text-mutedwarm">
        No orders yet.
      </div>
    );
  return (
    <div className="space-y-3">
      {items.map((i) => (
        <div key={i.id} className="flex items-center gap-4 rounded-2xl border border-warmborder bg-card p-4">
          <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-secondary">
            {i.imageUrl ? (
              <img src={i.imageUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-warmborder">
                <ImageOff className="size-5" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-ink">{i.title}</p>
            <p className="text-xs text-mutedwarm">
              Order #{i.orderId} · Qty {i.qty} · {money(i.priceCents * i.qty)}
              {i.order && ` · ${i.order.shippingName}, ${i.order.shippingCity}`}
            </p>
          </div>
          <button
            onClick={() => fulfill.mutate({ itemId: i.id, fulfilled: !i.fulfilled })}
            className={`rounded-full px-4 py-2 text-xs font-medium transition ${i.fulfilled ? "bg-olive/10 text-olive" : "border border-warmborder text-ink hover:bg-secondary"}`}
          >
            {i.fulfilled ? "Fulfilled" : "Mark fulfilled"}
          </button>
        </div>
      ))}
    </div>
  );
}

type EnrichedRow = {
  id: number;
  title: string;
  description: string;
  priceCents: number;
  categoryId: number | null;
  stock: number;
  tags: string[];
  status: string;
  primaryImage: string | null;
  images: { id: number; key: string; url: string | null }[];
};

type SellerOrderItem = {
  id: number;
  orderId: number;
  title: string;
  imageUrl: string | null;
  priceCents: number;
  qty: number;
  fulfilled: boolean;
  order: { shippingName: string; shippingCity: string } | null;
};
