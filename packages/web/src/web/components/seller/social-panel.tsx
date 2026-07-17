import { useState } from "react";
import { Facebook, Instagram, Loader2, Send, CheckCircle2, XCircle, Trash2, Link2 } from "lucide-react";
import { toast } from "sonner";
import {
  useSocialConnections,
  useSocialHistory,
  useSaveConnection,
  useDeleteConnection,
  usePublishPost,
} from "../../queries/social";
import { useMyProducts } from "../../queries/seller";
import { formatDate } from "../../lib/format";

type Platform = "facebook" | "instagram" | "x";

const PLATFORMS: { id: Platform; name: string; icon: React.ReactNode; hint: string }[] = [
  {
    id: "facebook",
    name: "Facebook Page",
    icon: <Facebook className="size-5" />,
    hint: "Post to your Facebook Page using a Page access token from your Meta developer app.",
  },
  {
    id: "instagram",
    name: "Instagram Business",
    icon: <Instagram className="size-5" />,
    hint: "Publish to an Instagram Business account linked to your Facebook Page (Graph API).",
  },
  {
    id: "x",
    name: "X (Twitter)",
    icon: <XLogo />,
    hint: "Post tweets using your X developer app API key/secret and access token/secret (OAuth 1.0a).",
  },
];

export function SocialPanel() {
  const connections = useSocialConnections();
  const history = useSocialHistory();
  const products = useMyProducts();
  const publish = usePublishPost();

  const [selectedProduct, setSelectedProduct] = useState<number | undefined>();
  const [message, setMessage] = useState("");
  const [targets, setTargets] = useState<Platform[]>([]);

  const connMap = new Map((connections.data ?? []).map((c) => [c.platform, c]));

  function toggleTarget(p: Platform) {
    setTargets((t) => (t.includes(p) ? t.filter((x) => x !== p) : [...t, p]));
  }

  function doPublish() {
    if (!selectedProduct) return toast.error("Select a product");
    if (!message.trim()) return toast.error("Write a message");
    if (targets.length === 0) return toast.error("Choose at least one platform");
    publish.mutate(
      { productId: selectedProduct, message, platforms: targets },
      {
        onSuccess: (res) => {
          const ok = res.results.filter((r) => r.ok).length;
          const failed = res.results.filter((r) => !r.ok);
          if (ok) toast.success(`Posted to ${ok} platform${ok === 1 ? "" : "s"}`);
          failed.forEach((f) => toast.error(`${f.platform}: ${f.error}`));
        },
        onError: (err) => toast.error(err.message),
      },
    );
  }

  return (
    <div className="space-y-8">
      {/* Connections */}
      <div>
        <h3 className="mb-1 font-display text-lg font-semibold text-ink">Connected accounts</h3>
        <p className="mb-4 text-sm text-mutedwarm">
          Paste API credentials from your own developer apps. Trendforce posts directly using these
          tokens — nothing is shared with other sellers.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          {PLATFORMS.map((p) => (
            <ConnectionCard key={p.id} platform={p} conn={connMap.get(p.id)} />
          ))}
        </div>
      </div>

      {/* Composer */}
      <div className="rounded-2xl border border-warmborder bg-card p-6">
        <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold text-ink">
          <Send className="size-5" /> Publish a post
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink">Product</span>
            <select
              value={selectedProduct ?? ""}
              onChange={(e) => setSelectedProduct(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full rounded-xl border border-warmborder bg-white px-4 py-2.5 text-sm outline-none focus:border-clay"
            >
              <option value="">Choose a product…</option>
              {(products.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <div>
            <span className="mb-1.5 block text-sm font-medium text-ink">Post to</span>
            <div className="flex gap-2">
              {PLATFORMS.map((p) => {
                const connected = connMap.get(p.id)?.connected;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!connected}
                    onClick={() => toggleTarget(p.id)}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${targets.includes(p.id) ? "border-clay bg-clay text-primary-foreground" : "border-warmborder text-ink hover:bg-secondary"}`}
                  >
                    {p.icon}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
          aria-label="Post caption"
          placeholder="Write your caption… the product's cover photo is attached automatically."
          className="mt-4 w-full rounded-xl border border-warmborder bg-white p-3 text-sm outline-none focus:border-clay"
        />
        <button
          onClick={doPublish}
          disabled={publish.isPending}
          className="mt-3 inline-flex items-center gap-2 rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {publish.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          Publish now
        </button>
      </div>

      {/* History */}
      <div>
        <h3 className="mb-4 font-display text-lg font-semibold text-ink">Recent posts</h3>
        {history.isLoading ? (
          <Loader2 className="size-5 animate-spin text-clay" />
        ) : (history.data ?? []).length === 0 ? (
          <p className="text-sm text-mutedwarm">No posts yet.</p>
        ) : (
          <div className="space-y-2">
            {(history.data ?? []).map((h) => (
              <div
                key={h.id}
                className="flex items-center gap-3 rounded-xl border border-warmborder bg-card px-4 py-3 text-sm"
              >
                {h.status === "success" ? (
                  <CheckCircle2 className="size-4 shrink-0 text-olive" />
                ) : (
                  <XCircle className="size-4 shrink-0 text-clay" />
                )}
                <span className="w-20 shrink-0 font-medium capitalize text-ink">{h.platform}</span>
                <span className="flex-1 truncate text-mutedwarm">{h.message}</span>
                {h.error && <span className="shrink-0 text-xs text-clay">{h.error}</span>}
                <span className="shrink-0 text-xs text-mutedwarm">{formatDate(h.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ConnectionCard({
  platform,
  conn,
}: {
  platform: { id: Platform; name: string; icon: React.ReactNode; hint: string };
  conn?: { connected: boolean; accountRef: string | null; enabled: boolean; hasApiKeys: boolean };
}) {
  const [expanded, setExpanded] = useState(false);
  const save = useSaveConnection();
  const del = useDeleteConnection();
  const [fields, setFields] = useState({
    accessToken: "",
    accountRef: conn?.accountRef ?? "",
    apiKey: "",
    apiSecret: "",
    accessSecret: "",
  });

  function set(k: keyof typeof fields, v: string) {
    setFields((f) => ({ ...f, [k]: v }));
  }

  function submit() {
    save.mutate(
      { platform: platform.id, enabled: true, ...fields },
      {
        onSuccess: () => {
          toast.success(`${platform.name} connected`);
          setExpanded(false);
          setFields((f) => ({ ...f, accessToken: "", apiKey: "", apiSecret: "", accessSecret: "" }));
        },
        onError: (err) => toast.error(err.message),
      },
    );
  }

  const input =
    "w-full rounded-lg border border-warmborder bg-white px-3 py-2 text-xs outline-none focus:border-clay";

  return (
    <div className="rounded-2xl border border-warmborder bg-card p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-lg bg-secondary text-ink">
            {platform.icon}
          </span>
          <div>
            <p className="text-sm font-medium text-ink">{platform.name}</p>
            <p className={`text-xs ${conn?.connected ? "text-olive" : "text-mutedwarm"}`}>
              {conn?.connected ? "Connected" : "Not connected"}
            </p>
          </div>
        </div>
        {conn?.connected && (
          <button
            onClick={() => del.mutate({ platform: platform.id })}
            className="rounded-lg p-1.5 text-mutedwarm hover:bg-secondary hover:text-clay"
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>

      <p className="mt-2 text-xs leading-relaxed text-mutedwarm">{platform.hint}</p>

      {expanded ? (
        <div className="mt-3 space-y-2">
          {platform.id !== "x" ? (
            <>
              <input
                aria-label={platform.id === "facebook" ? "Page ID" : "IG Business account ID"}
                placeholder={platform.id === "facebook" ? "Page ID" : "IG Business account ID"}
                value={fields.accountRef}
                onChange={(e) => set("accountRef", e.target.value)}
                className={input}
              />
              <input
                aria-label="Access token"
                placeholder="Access token"
                value={fields.accessToken}
                onChange={(e) => set("accessToken", e.target.value)}
                className={input}
              />
            </>
          ) : (
            <>
              <input aria-label="API key" placeholder="API key" value={fields.apiKey} onChange={(e) => set("apiKey", e.target.value)} className={input} />
              <input aria-label="API secret" placeholder="API secret" value={fields.apiSecret} onChange={(e) => set("apiSecret", e.target.value)} className={input} />
              <input aria-label="Access token" placeholder="Access token" value={fields.accessToken} onChange={(e) => set("accessToken", e.target.value)} className={input} />
              <input aria-label="Access token secret" placeholder="Access token secret" value={fields.accessSecret} onChange={(e) => set("accessSecret", e.target.value)} className={input} />
            </>
          )}
          <div className="flex gap-2">
            <button
              onClick={submit}
              disabled={save.isPending}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-clay py-2 text-xs font-semibold text-primary-foreground disabled:opacity-60"
            >
              {save.isPending && <Loader2 className="size-3.5 animate-spin" />}
              Save
            </button>
            <button
              onClick={() => setExpanded(false)}
              className="rounded-lg border border-warmborder px-3 py-2 text-xs text-ink"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setExpanded(true)}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-warmborder px-3 py-1.5 text-xs font-medium text-ink hover:bg-secondary"
        >
          <Link2 className="size-3.5" /> {conn?.connected ? "Update credentials" : "Connect"}
        </button>
      )}
    </div>
  );
}

function XLogo() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 fill-current">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.66l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}
