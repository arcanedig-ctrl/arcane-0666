import { useState } from "react";
import { X, Loader2, Upload, ImageOff, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { uploadFile } from "../../lib/upload";
import { useCategories } from "../../queries/catalog";
import { useCreateProduct, useUpdateProduct } from "../../queries/seller";

export type EditableProduct = {
  id: number;
  title: string;
  description: string;
  priceCents: number;
  categoryId: number | null;
  stock: number;
  tags: string[];
  status: string;
  images: { id: number; key: string; url: string | null }[];
} | null;

export function ProductFormModal({
  product,
  onClose,
}: {
  product: EditableProduct;
  onClose: () => void;
}) {
  const categories = useCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const isEdit = Boolean(product);

  const [title, setTitle] = useState(product?.title ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? (product.priceCents / 100).toString() : "");
  const [categoryId, setCategoryId] = useState<number | undefined>(product?.categoryId ?? undefined);
  const [stock, setStock] = useState(product ? product.stock.toString() : "1");
  const [tags, setTags] = useState((product?.tags ?? []).join(", "));
  const [status, setStatus] = useState<"active" | "draft">(
    (product?.status as "active" | "draft") ?? "active",
  );
  const [images, setImages] = useState<{ key: string; url: string }[]>(
    (product?.images ?? []).map((i) => ({ key: i.key, url: i.url ?? "" })),
  );
  const [uploading, setUploading] = useState(false);

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const uploaded = await Promise.all(
        Array.from(files).map(async (f) => {
          const key = await uploadFile(f);
          return { key, url: URL.createObjectURL(f) };
        }),
      );
      setImages((prev) => [...prev, ...uploaded]);
    } catch {
      toast.error("Image upload failed");
    } finally {
      setUploading(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const priceCents = Math.round(parseFloat(price || "0") * 100);
    if (priceCents <= 0) return toast.error("Enter a valid price");
    if (images.length === 0) return toast.error("Add at least one photo");

    const payload = {
      title,
      description,
      priceCents,
      categoryId,
      stock: parseInt(stock || "1", 10),
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      status,
      imageKeys: images.map((i) => i.key),
    };

    if (isEdit && product) {
      updateProduct.mutate(
        { id: product.id, ...payload },
        {
          onSuccess: () => {
            toast.success("Product updated");
            onClose();
          },
          onError: (err) => toast.error(err.message),
        },
      );
    } else {
      createProduct.mutate(payload, {
        onSuccess: () => {
          toast.success("Product listed");
          onClose();
        },
        onError: (err) => toast.error(err.message),
      });
    }
  }

  const pending = createProduct.isPending || updateProduct.isPending;
  const input =
    "w-full rounded-xl border border-warmborder bg-white px-4 py-2.5 text-sm outline-none focus:border-clay";

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-card shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-warmborder px-6 py-4">
          <h2 className="font-display text-xl font-semibold text-ink">
            {isEdit ? "Edit product" : "List a new product"}
          </h2>
          <button onClick={onClose} className="rounded-full p-1.5 text-mutedwarm hover:bg-secondary">
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={submit} className="flex-1 space-y-4 overflow-y-auto p-6">
          {/* Images */}
          <div>
            <span className="mb-1.5 block text-sm font-medium text-ink">Photos</span>
            <div className="flex flex-wrap gap-3">
              {images.map((img, i) => (
                <div key={img.key} className="group relative size-24 overflow-hidden rounded-xl border border-warmborder bg-secondary">
                  {img.url ? (
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-warmborder">
                      <ImageOff className="size-5" />
                    </div>
                  )}
                  {i === 0 && (
                    <span className="absolute left-1 top-1 rounded bg-clay px-1.5 py-0.5 text-[10px] font-medium text-white">
                      Cover
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute right-1 top-1 rounded-full bg-white/90 p-1 opacity-0 transition group-hover:opacity-100"
                  >
                    <Trash2 className="size-3.5 text-clay" />
                  </button>
                </div>
              ))}
              <label className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-warmborder text-mutedwarm transition hover:border-clay hover:text-clay">
                {uploading ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <>
                    <Upload className="size-5" />
                    <span className="text-[11px]">Add</span>
                  </>
                )}
                <input
                  type="file"
                  aria-label="Upload photos"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => onFiles(e.target.files)}
                />
              </label>
            </div>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink">Title</span>
            <input required aria-label="Title" value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink">Description</span>
            <textarea
              rows={4}
              aria-label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={input}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink">Price (€)</span>
              <input
                required
                aria-label="Price in euros"
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className={input}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink">Stock</span>
              <input
                type="number"
                aria-label="Stock"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className={input}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink">Category</span>
              <select
                aria-label="Category"
                value={categoryId ?? ""}
                onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : undefined)}
                className={input}
              >
                <option value="">Choose…</option>
                {(categories.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink">Tags (comma separated)</span>
            <input
              aria-label="Tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="handmade, ceramic, gift"
              className={input}
            />
          </label>

          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-ink">Status</span>
            <div className="flex rounded-full border border-warmborder p-0.5">
              {(["active", "draft"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium capitalize transition ${status === s ? "bg-clay text-primary-foreground" : "text-mutedwarm"}`}
                >
                  {s === "active" ? "Published" : "Draft"}
                </button>
              ))}
            </div>
          </div>
        </form>

        <div className="flex justify-end gap-3 border-t border-warmborder px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-full border border-warmborder px-5 py-2.5 text-sm font-medium text-ink hover:bg-secondary"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {pending && <Loader2 className="size-4 animate-spin" />}
            {isEdit ? "Save changes" : "List product"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
