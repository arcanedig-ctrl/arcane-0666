import { useState } from "react";
import { Link } from "wouter";
import {
  Users,
  Store,
  Package,
  ShoppingCart,
  Euro,
  Star,
  Trash2,
  ShieldAlert,
  ImageOff,
} from "lucide-react";
import { toast } from "sonner";
import { Layout } from "../components/layout";
import { Spinner } from "../components/ui-bits";
import { money, formatDate } from "../lib/format";
import { useSession } from "../hooks/use-session";
import {
  useAdminStats,
  useAdminUsers,
  useAdminSellers,
  useAdminProducts,
  useAdminOrders,
  useSetRole,
  useSetFeatured,
  useRemoveProductAdmin,
} from "../queries/admin";

type Tab = "overview" | "users" | "sellers" | "products" | "orders";

export default function AdminPage() {
  const { isAdmin, isPending } = useSession();
  const [tab, setTab] = useState<Tab>("overview");

  if (isPending) {
    return (
      <Layout>
        <Spinner className="py-32" />
      </Layout>
    );
  }

  if (!isAdmin) {
    return (
      <Layout>
        <div className="mx-auto max-w-lg px-4 py-28 text-center">
          <ShieldAlert className="mx-auto size-12 text-clay" />
          <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Admins only</h1>
          <p className="mt-1 text-sm text-mutedwarm">You don't have access to this area.</p>
          <Link to="/" className="mt-5 inline-block rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground">
            Back home
          </Link>
        </div>
      </Layout>
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "users", label: "Users" },
    { id: "sellers", label: "Sellers" },
    { id: "products", label: "Products" },
    { id: "orders", label: "Orders" },
  ];

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-semibold text-ink">Admin dashboard</h1>
        <p className="text-sm text-mutedwarm">Manage the whole marketplace.</p>

        <div className="mt-6 flex gap-1 overflow-x-auto border-b border-warmborder no-scrollbar">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition ${tab === t.id ? "border-clay text-clay" : "border-transparent text-mutedwarm hover:text-ink"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="py-8">
          {tab === "overview" && <Overview />}
          {tab === "users" && <UsersTab />}
          {tab === "sellers" && <SellersTab />}
          {tab === "products" && <ProductsTab />}
          {tab === "orders" && <OrdersTab />}
        </div>
      </div>
    </Layout>
  );
}

function Overview() {
  const stats = useAdminStats();
  if (stats.isLoading) return <Spinner />;
  const s = stats.data;
  if (!s) return null;
  const cards = [
    { label: "Users", value: s.userCount.toString(), icon: <Users className="size-5" /> },
    { label: "Active sellers", value: s.sellerCount.toString(), icon: <Store className="size-5" /> },
    { label: "Products", value: s.productCount.toString(), icon: <Package className="size-5" /> },
    { label: "Orders", value: s.orderCount.toString(), icon: <ShoppingCart className="size-5" /> },
    { label: "Gross merchandise value", value: money(s.gmvCents), icon: <Euro className="size-5" /> },
    { label: "Registration revenue", value: money(s.registrationRevenueCents), icon: <Euro className="size-5" /> },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => (
        <div key={c.label} className="rounded-2xl border border-warmborder bg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-mutedwarm">{c.label}</span>
            <span className="grid size-9 place-items-center rounded-lg bg-secondary text-clay">{c.icon}</span>
          </div>
          <div className="mt-2 font-display text-3xl font-semibold text-ink">{c.value}</div>
        </div>
      ))}
    </div>
  );
}

function UsersTab() {
  const users = useAdminUsers();
  const setRole = useSetRole();
  if (users.isLoading) return <Spinner />;
  return (
    <div className="overflow-x-auto rounded-2xl border border-warmborder">
      <table className="w-full text-sm">
        <thead className="bg-secondary text-left text-mutedwarm">
          <tr>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium">Email</th>
            <th className="px-4 py-3 font-medium">Shop</th>
            <th className="px-4 py-3 font-medium">Role</th>
          </tr>
        </thead>
        <tbody>
          {(users.data ?? []).map((u) => (
            <tr key={u.id} className="border-t border-warmborder bg-card">
              <td className="px-4 py-3 font-medium text-ink">{u.name}</td>
              <td className="px-4 py-3 text-mutedwarm">{u.email}</td>
              <td className="px-4 py-3 text-mutedwarm">
                {u.shop ? (
                  <Link to={`/shop/${u.shop.slug}`} className="text-clay hover:underline">
                    {u.shop.shopName}
                  </Link>
                ) : (
                  "—"
                )}
              </td>
              <td className="px-4 py-3">
                <select
                  aria-label="User role"
                  value={u.role ?? "buyer"}
                  onChange={(e) =>
                    setRole.mutate(
                      { userId: u.id, role: e.target.value as "buyer" | "seller" | "admin" },
                      { onSuccess: () => toast.success("Role updated") },
                    )
                  }
                  className="rounded-lg border border-warmborder bg-white px-2 py-1.5 text-xs outline-none focus:border-clay"
                >
                  <option value="buyer">Buyer</option>
                  <option value="seller">Seller</option>
                  <option value="admin">Admin</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SellersTab() {
  const sellers = useAdminSellers();
  if (sellers.isLoading) return <Spinner />;
  if ((sellers.data ?? []).length === 0)
    return <div className="rounded-2xl border border-dashed border-warmborder py-16 text-center text-mutedwarm">No sellers yet.</div>;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {(sellers.data ?? []).map((s) => (
        <div key={s.id} className="rounded-2xl border border-warmborder bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center overflow-hidden rounded-full bg-olive text-white">
              {s.avatar ? <img src={s.avatar} alt="" className="h-full w-full object-cover" /> : <Store className="size-5" />}
            </div>
            <div className="min-w-0">
              <Link to={`/shop/${s.slug}`} className="truncate font-medium text-ink hover:text-clay">
                {s.shopName}
              </Link>
              <p className="text-xs text-mutedwarm">{s.location ?? "—"}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className={`rounded-full px-2.5 py-1 font-medium ${s.isPaid ? "bg-olive/10 text-olive" : "bg-gold/15 text-gold"}`}>
              {s.isPaid ? "Paid & active" : "Unpaid"}
            </span>
            <span className="text-mutedwarm">Joined {formatDate(s.createdAt)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function ProductsTab() {
  const products = useAdminProducts();
  const setFeatured = useSetFeatured();
  const remove = useRemoveProductAdmin();
  if (products.isLoading) return <Spinner />;
  return (
    <div className="overflow-hidden rounded-2xl border border-warmborder">
      {(products.data ?? []).map((p) => (
        <div key={p.id} className="flex items-center gap-4 border-b border-warmborder bg-card px-4 py-3 last:border-0">
          <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-secondary">
            {p.imageUrl ? (
              <img src={p.imageUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-warmborder">
                <ImageOff className="size-4" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-ink">{p.title}</p>
            <p className="text-xs text-mutedwarm">
              {money(p.priceCents)} · <span className="capitalize">{p.status}</span>
            </p>
          </div>
          <button
            onClick={() =>
              setFeatured.mutate({ productId: p.id, featured: !p.featured }, { onSuccess: () => toast.success(p.featured ? "Unfeatured" : "Featured") })
            }
            className={`rounded-lg p-2 transition ${p.featured ? "text-gold" : "text-mutedwarm hover:bg-secondary"}`}
            title="Toggle featured"
          >
            <Star className={`size-4 ${p.featured ? "fill-gold" : ""}`} />
          </button>
          <button
            onClick={() => {
              if (confirm(`Remove “${p.title}”?`)) remove.mutate({ productId: p.id }, { onSuccess: () => toast.success("Removed") });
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

function OrdersTab() {
  const orders = useAdminOrders();
  if (orders.isLoading) return <Spinner />;
  if ((orders.data ?? []).length === 0)
    return <div className="rounded-2xl border border-dashed border-warmborder py-16 text-center text-mutedwarm">No orders yet.</div>;
  return (
    <div className="overflow-x-auto rounded-2xl border border-warmborder">
      <table className="w-full text-sm">
        <thead className="bg-secondary text-left text-mutedwarm">
          <tr>
            <th className="px-4 py-3 font-medium">Order</th>
            <th className="px-4 py-3 font-medium">Customer</th>
            <th className="px-4 py-3 font-medium">Items</th>
            <th className="px-4 py-3 font-medium">Total</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Date</th>
          </tr>
        </thead>
        <tbody>
          {(orders.data ?? []).map((o) => (
            <tr key={o.id} className="border-t border-warmborder bg-card">
              <td className="px-4 py-3 font-medium text-ink">#{o.id}</td>
              <td className="px-4 py-3 text-mutedwarm">{o.shippingName}</td>
              <td className="px-4 py-3 text-mutedwarm">{o.itemCount}</td>
              <td className="px-4 py-3 text-ink">{money(o.totalCents)}</td>
              <td className="px-4 py-3">
                <span className="rounded-full bg-olive/10 px-2.5 py-1 text-xs font-medium capitalize text-olive">
                  {o.status}
                </span>
              </td>
              <td className="px-4 py-3 text-mutedwarm">{formatDate(o.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
