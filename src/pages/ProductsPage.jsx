import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Layers, Upload, Package, X } from "lucide-react";
import { supabase, uploadStorageFile, deleteStorageFile } from "../lib/supabase";
import { formatINR, slugify } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../lib/audit";
import {
  PageHeader,
  Card,
  Button,
  Input,
  Select,
  Textarea,
  Badge,
  Modal,
  EmptyState,
} from "../components/ui/UiPrimitives";

const EMPTY_PRODUCT = {
  name: "",
  slug: "",
  brand_id: "",
  category_id: "",
  dealer_id: "",
  description: "",
  warranty: "1 Year Manufacturer Warranty",
  hsn_code: "",
  gst_rate: 18,
  mrp: "",
  selling_price: "",
  discount_percent: 0,
  badge: "",
  specifications_text: "{}",
  is_featured: false,
  is_active: true,
};

const EMPTY_VARIANT = {
  sku: "",
  variant_name: "",
  color: "",
  storage: "",
  ram: "",
  mrp: "",
  selling_price: "",
  purchase_cost: 0,
  stock_qty: 0,
  low_stock_threshold: 5,
  is_active: true,
};

export default function ProductsPage() {
  const { user, role } = useAuth();
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [prodModal, setProdModal] = useState(false);
  const [editingProd, setEditingProd] = useState(null);
  const [prodForm, setProdForm] = useState(EMPTY_PRODUCT);
  const [uploadedImages, setUploadedImages] = useState([]);
  const [deletingImgIndex, setDeletingImgIndex] = useState(null);
  const [imageError, setImageError] = useState("");
  const [saving, setSaving] = useState(false);

  const [variantModal, setVariantModal] = useState(false);
  const [activeProduct, setActiveProduct] = useState(null);
  const [variantForm, setVariantForm] = useState(EMPTY_VARIANT);
  const [editingVariant, setEditingVariant] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    const [{ data: p }, { data: b }, { data: c }, { data: d }] = await Promise.all([
      supabase
        .from("products")
        .select("*, brands(name), categories(name), dealers(company_name), product_variants(*), product_images(*)")
        .order("created_at", { ascending: false }),
      supabase.from("brands").select("id, name").eq("is_active", true).order("name"),
      supabase.from("categories").select("id, name").eq("is_active", true).order("name"),
      supabase.from("dealers").select("id, company_name").eq("is_active", true).order("company_name"),
    ]);
    setProducts(p ?? []);
    setBrands(b ?? []);
    setCategories(c ?? []);
    setDealers(d ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openCreateProduct = () => {
    setEditingProd(null);
    setProdForm({
      ...EMPTY_PRODUCT,
      category_id: categories[0]?.id || "",
      brand_id: brands[0]?.id || "",
    });
    setUploadedImages([]);
    setImageError("");
    setProdModal(true);
  };

  const openEditProduct = (p) => {
    setEditingProd(p);
    setProdForm({
      name: p.name,
      slug: p.slug,
      brand_id: p.brand_id || "",
      category_id: p.category_id || "",
      dealer_id: p.dealer_id || "",
      description: p.description || "",
      warranty: p.warranty || "",
      hsn_code: p.hsn_code || "",
      gst_rate: p.gst_rate ?? 18,
      mrp: p.mrp,
      selling_price: p.selling_price,
      discount_percent: p.discount_percent ?? 0,
      badge: p.badge || "",
      specifications_text: JSON.stringify(p.specifications || {}, null, 2),
      is_featured: p.is_featured,
      is_active: p.is_active,
    });
    setUploadedImages(p.product_images ?? []);
    setImageError("");
    setProdModal(true);
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setImageError("");
    try {
      const urls = await Promise.all(
        files.map((file) => uploadStorageFile("product-images", file, "catalog"))
      );
      setUploadedImages((prev) => [
        ...prev,
        ...urls.map((url, idx) => ({
          image_url: url,
          is_primary: prev.length === 0 && idx === 0,
          sort_order: prev.length + idx,
        })),
      ]);
    } catch (err) {
      setImageError(`Image upload failed: ${err.message}`);
    }
  };

  const handleRemoveImage = async (img, index) => {
    setImageError("");
    setDeletingImgIndex(index);
    try {
      if (img.id) {
        const { error: dbErr } = await supabase
          .from("product_images")
          .delete()
          .eq("id", img.id);
        if (dbErr) throw dbErr;
      }

      await deleteStorageFile("product-images", img.image_url);

      const remaining = uploadedImages.filter((_, idx) => idx !== index);
      if (img.is_primary && remaining.length > 0) {
        remaining[0] = { ...remaining[0], is_primary: true };
        if (remaining[0].id) {
          const { error: promoErr } = await supabase
            .from("product_images")
            .update({ is_primary: true })
            .eq("id", remaining[0].id);
          if (promoErr) throw promoErr;
        }
      }

      setUploadedImages(remaining);

      if (editingProd) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === editingProd.id ? { ...p, product_images: remaining } : p
          )
        );
      }

      if (img.id) {
        await logActivity({
          actorId: user?.id,
          actorEmail: user?.email,
          actorRole: role,
          action: "delete_product_image",
          entityType: "product_image",
          entityId: img.id,
          details: { product_id: editingProd?.id, image_url: img.image_url },
        });
      }
    } catch (err) {
      setImageError(`Failed to remove image: ${err.message}`);
    } finally {
      setDeletingImgIndex(null);
    }
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let specs = {};
      try {
        specs = JSON.parse(prodForm.specifications_text || "{}");
      } catch {
        throw new Error("Specifications must be valid JSON.");
      }

      const mrp = Number(prodForm.mrp);
      const sellingPrice = Number(prodForm.selling_price);
      const computedDiscount =
        mrp > 0 && sellingPrice <= mrp
          ? Number((((mrp - sellingPrice) / mrp) * 100).toFixed(2))
          : Number(prodForm.discount_percent) || 0;

      const payload = {
        name: prodForm.name.trim(),
        slug: prodForm.slug.trim() || slugify(prodForm.name),
        brand_id: prodForm.brand_id || null,
        category_id: prodForm.category_id || null,
        dealer_id: prodForm.dealer_id || null,
        description: prodForm.description.trim(),
        warranty: prodForm.warranty.trim() || null,
        hsn_code: prodForm.hsn_code.trim() || null,
        gst_rate: Number(prodForm.gst_rate) || 18,
        mrp,
        selling_price: sellingPrice,
        discount_percent: computedDiscount,
        badge: prodForm.badge.trim() || null,
        specifications: specs,
        is_featured: prodForm.is_featured,
        is_active: prodForm.is_active,
      };

      let productId = editingProd?.id;
      if (editingProd) {
        const { error } = await supabase.from("products").update(payload).eq("id", productId);
        if (error) throw error;
        await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "update", entityType: "product", entityId: productId, details: { name: payload.name } });
      } else {
        const { data, error } = await supabase.from("products").insert(payload).select().single();
        if (error) throw error;
        productId = data.id;
        await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "create", entityType: "product", entityId: productId, details: { name: payload.name } });
      }

      // Sync product_images for new uploads
      const newImgs = uploadedImages.filter((img) => !img.id);
      if (newImgs.length > 0) {
        const { error: imgErr } = await supabase.from("product_images").insert(
          newImgs.map((img, i) => ({
            product_id: productId,
            image_url: img.image_url,
            is_primary: img.is_primary,
            sort_order: img.sort_order ?? i,
          }))
        );
        if (imgErr) throw imgErr;
      }

      setProdModal(false);
      await loadAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (p) => {
    if (!confirm(`Delete product "${p.name}" and all its variants?`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) return alert(error.message);
    await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "delete", entityType: "product", entityId: p.id });
    loadAll();
  };

  const openVariantManager = (p) => {
    setActiveProduct(p);
    setEditingVariant(null);
    setVariantForm({
      ...EMPTY_VARIANT,
      mrp: p.mrp,
      selling_price: p.selling_price,
    });
    setVariantModal(true);
  };

  const saveVariant = async (e) => {
    e.preventDefault();
    if (!activeProduct) return;
    setSaving(true);
    try {
      const payload = {
        product_id: activeProduct.id,
        sku: variantForm.sku.trim().toUpperCase(),
        variant_name: variantForm.variant_name.trim(),
        color: variantForm.color.trim() || null,
        storage: variantForm.storage.trim() || null,
        ram: variantForm.ram.trim() || null,
        mrp: Number(variantForm.mrp),
        selling_price: Number(variantForm.selling_price),
        purchase_cost: Number(variantForm.purchase_cost) || 0,
        stock_qty: Number(variantForm.stock_qty) || 0,
        low_stock_threshold: Number(variantForm.low_stock_threshold) || 5,
        is_active: variantForm.is_active,
      };

      if (editingVariant) {
        const { error } = await supabase.from("product_variants").update(payload).eq("id", editingVariant.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("product_variants").insert(payload);
        if (error) throw error;
      }

      await logActivity({
        actorId: user?.id,
        actorEmail: user?.email,
        actorRole: role,
        action: editingVariant ? "update_variant" : "create_variant",
        entityType: "product_variant",
        entityId: activeProduct.id,
        details: { sku: payload.sku },
      });

      setEditingVariant(null);
      setVariantForm({ ...EMPTY_VARIANT, mrp: activeProduct.mrp, selling_price: activeProduct.selling_price });
      await loadAll();
      const refreshed = await supabase
        .from("products")
        .select("*, product_variants(*)")
        .eq("id", activeProduct.id)
        .single();
      if (refreshed.data) setActiveProduct(refreshed.data);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteVariant = async (variantId) => {
    if (!confirm("Delete this variant SKU?")) return;
    const { error } = await supabase.from("product_variants").delete().eq("id", variantId);
    if (error) return alert(error.message);
    await loadAll();
    const refreshed = await supabase
      .from("products")
      .select("*, product_variants(*)")
      .eq("id", activeProduct.id)
      .single();
    if (refreshed.data) setActiveProduct(refreshed.data);
  };

  const filtered = products.filter((p) =>
    `${p.name} ${p.brands?.name || ""} ${p.categories?.name || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Products & Variants"
        description="Manage Mobiledesk catalog, HSN/GST rates, multi-image galleries, and variant SKUs."
        actions={<Button onClick={openCreateProduct}><Plus className="h-4 w-4" /> Add Product</Button>}
      />

      <Card className="mb-6">
        <Input
          id="product-search"
          placeholder="Search products by name, brand, or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Card>

      {loading ? (
        <p className="text-sm text-text-muted">Loading catalog...</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products found"
          description="Create your first electronics product and add variant SKUs."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-text-muted">
                <tr>
                  <th className="pb-3 pr-4">Product</th>
                  <th className="pb-3 pr-4">Category / Brand</th>
                  <th className="pb-3 pr-4">Price (MRP)</th>
                  <th className="pb-3 pr-4">GST / HSN</th>
                  <th className="pb-3 pr-4">Variants</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((p) => {
                  const primaryImg = p.product_images?.find((i) => i.is_primary) || p.product_images?.[0];
                  return (
                    <tr key={p.id}>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          {primaryImg ? (
                            <img src={primaryImg.image_url} alt={p.name} className="h-11 w-11 rounded-lg border border-border object-contain bg-bg-elevated p-1" />
                          ) : (
                            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-bg-elevated text-xs text-text-muted">
                              IMG
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-text-primary">{p.name}</p>
                            <p className="text-xs text-text-muted">/{p.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-text-secondary">
                        <div>{p.categories?.name || "—"}</div>
                        <div className="text-xs text-text-muted">{p.brands?.name || "No brand"}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-text-primary">{formatINR(p.selling_price)}</div>
                        <div className="text-xs text-text-muted line-through">{formatINR(p.mrp)}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-text-secondary">
                        <div>{p.gst_rate}% GST</div>
                        <div className="text-text-muted">HSN: {p.hsn_code || "—"}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() => openVariantManager(p)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-3 text-xs font-semibold text-info hover:border-info"
                        >
                          <Layers className="h-3.5 w-3.5" />
                          {p.product_variants?.length || 0} SKUs
                        </button>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge tone={p.is_active ? "success" : "neutral"}>
                          {p.is_active ? "Active" : "Draft"}
                        </Badge>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          aria-label={`Edit ${p.name}`}
                          onClick={() => openEditProduct(p)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary hover:bg-surface-raised hover:text-text-primary"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => deleteProduct(p)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-danger hover:bg-danger/15"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Product Create/Edit Modal */}
      <Modal
        open={prodModal}
        onClose={() => setProdModal(false)}
        title={editingProd ? "Edit Product" : "Create Product"}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={saveProduct} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="prod-name"
            label="Product Name"
            required
            value={prodForm.name}
            onChange={(e) => setProdForm({ ...prodForm, name: e.target.value, slug: editingProd ? prodForm.slug : slugify(e.target.value) })}
          />
          <Input
            id="prod-slug"
            label="Slug"
            required
            value={prodForm.slug}
            onChange={(e) => setProdForm({ ...prodForm, slug: e.target.value })}
          />
          <Select
            id="prod-cat"
            label="Category"
            required
            value={prodForm.category_id}
            onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })}
          >
            <option value="">Select category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select
            id="prod-brand"
            label="Brand"
            value={prodForm.brand_id}
            onChange={(e) => setProdForm({ ...prodForm, brand_id: e.target.value })}
          >
            <option value="">None</option>
            {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
          <Select
            id="prod-dealer"
            label="Primary Dealer / Supplier"
            value={prodForm.dealer_id}
            onChange={(e) => setProdForm({ ...prodForm, dealer_id: e.target.value })}
          >
            <option value="">None</option>
            {dealers.map((d) => <option key={d.id} value={d.id}>{d.company_name}</option>)}
          </Select>
          <Input
            id="prod-badge"
            label="Badge (e.g. New, Best Seller, Sale)"
            value={prodForm.badge}
            onChange={(e) => setProdForm({ ...prodForm, badge: e.target.value })}
          />
          <Input
            id="prod-mrp"
            label="MRP (₹)"
            type="number"
            step="0.01"
            required
            value={prodForm.mrp}
            onChange={(e) => setProdForm({ ...prodForm, mrp: e.target.value })}
          />
          <Input
            id="prod-price"
            label="Selling Price (₹)"
            type="number"
            step="0.01"
            required
            value={prodForm.selling_price}
            onChange={(e) => setProdForm({ ...prodForm, selling_price: e.target.value })}
          />
          <Input
            id="prod-hsn"
            label="HSN Code"
            value={prodForm.hsn_code}
            onChange={(e) => setProdForm({ ...prodForm, hsn_code: e.target.value })}
            placeholder="e.g. 8517"
          />
          <Input
            id="prod-gst"
            label="GST Rate (%)"
            type="number"
            step="0.01"
            value={prodForm.gst_rate}
            onChange={(e) => setProdForm({ ...prodForm, gst_rate: e.target.value })}
          />
          <Input
            id="prod-warranty"
            label="Warranty"
            className="sm:col-span-2"
            value={prodForm.warranty}
            onChange={(e) => setProdForm({ ...prodForm, warranty: e.target.value })}
          />
          <Textarea
            id="prod-desc"
            label="Description"
            rows={3}
            className="sm:col-span-2"
            value={prodForm.description}
            onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
          />
          <Textarea
            id="prod-specs"
            label="Technical Specifications (JSON)"
            rows={3}
            className="sm:col-span-2 font-mono text-xs"
            value={prodForm.specifications_text}
            onChange={(e) => setProdForm({ ...prodForm, specifications_text: e.target.value })}
          />

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-text-secondary">
              Product Images (Supabase Storage: product-images)
            </label>
            {imageError && (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2 text-xs text-danger"
              >
                {imageError}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-4">
              {uploadedImages.map((img, i) => (
                <div key={img.id || img.image_url || i} className="relative">
                  <img
                    src={img.image_url}
                    alt={`Product ${i + 1}`}
                    className={`h-20 w-20 rounded-xl border object-contain bg-bg-elevated p-1.5 ${
                      img.is_primary ? "border-accent" : "border-border"
                    }`}
                  />
                  {img.is_primary && (
                    <span className="absolute bottom-1 left-1 rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      Primary
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(img, i)}
                    disabled={deletingImgIndex === i}
                    aria-label={`Remove product image ${i + 1}`}
                    title="Remove image"
                    className="absolute -right-2 -top-2 inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text-secondary shadow-md transition-colors hover:border-danger hover:bg-danger hover:text-white disabled:opacity-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-border bg-bg-elevated px-4 text-xs font-semibold text-text-primary hover:bg-surface-raised">
                <Upload className="h-4 w-4" /> Upload Images
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} />
              </label>
            </div>
          </div>

          <div className="sm:col-span-2 flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm text-text-secondary">
              <input type="checkbox" checked={prodForm.is_featured} onChange={(e) => setProdForm({ ...prodForm, is_featured: e.target.checked })} />
              Featured Product
            </label>
            <label className="flex items-center gap-2 text-sm text-text-secondary">
              <input type="checkbox" checked={prodForm.is_active} onChange={(e) => setProdForm({ ...prodForm, is_active: e.target.checked })} />
              Active in Catalog
            </label>
          </div>

          <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setProdModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Product"}</Button>
          </div>
        </form>
      </Modal>

      {/* Variant SKU Manager Modal */}
      <Modal
        open={variantModal}
        onClose={() => setVariantModal(false)}
        title={`Variants & SKUs — ${activeProduct?.name || ""}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-6">
          <div className="space-y-2">
            {(activeProduct?.product_variants ?? []).length === 0 ? (
              <p className="text-sm text-text-muted">No variants yet. Add the first SKU below.</p>
            ) : (
              activeProduct.product_variants.map((v) => (
                <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-bg-elevated p-3">
                  <div>
                    <p className="text-sm font-semibold text-text-primary">
                      {v.variant_name} <span className="font-mono text-xs text-info">({v.sku})</span>
                    </p>
                    <p className="text-xs text-text-secondary">
                      Price: {formatINR(v.selling_price)} · Stock: {v.stock_qty} · {[v.color, v.storage, v.ram].filter(Boolean).join(" / ") || "Standard"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVariant(v);
                        setVariantForm({ ...EMPTY_VARIANT, ...v });
                      }}
                      className="inline-flex h-9 items-center rounded-full border border-border px-3 text-xs font-semibold text-text-secondary hover:text-text-primary"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteVariant(v.id)}
                      className="inline-flex h-9 items-center rounded-full border border-danger/30 px-3 text-xs font-semibold text-danger hover:bg-danger/15"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={saveVariant} className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
            <Input
              id="var-sku"
              label="SKU"
              required
              value={variantForm.sku}
              onChange={(e) => setVariantForm({ ...variantForm, sku: e.target.value })}
              placeholder="MD-AUD-001-BLK"
            />
            <Input
              id="var-name"
              label="Variant Name"
              required
              value={variantForm.variant_name}
              onChange={(e) => setVariantForm({ ...variantForm, variant_name: e.target.value })}
              placeholder="Midnight Black / 256GB"
            />
            <Input
              id="var-color"
              label="Color"
              value={variantForm.color || ""}
              onChange={(e) => setVariantForm({ ...variantForm, color: e.target.value })}
            />
            <Input
              id="var-storage"
              label="Storage"
              value={variantForm.storage || ""}
              onChange={(e) => setVariantForm({ ...variantForm, storage: e.target.value })}
            />
            <Input
              id="var-ram"
              label="RAM"
              value={variantForm.ram || ""}
              onChange={(e) => setVariantForm({ ...variantForm, ram: e.target.value })}
            />
            <Input
              id="var-mrp"
              label="Variant MRP (₹)"
              type="number"
              step="0.01"
              required
              value={variantForm.mrp}
              onChange={(e) => setVariantForm({ ...variantForm, mrp: e.target.value })}
            />
            <Input
              id="var-price"
              label="Selling Price (₹)"
              type="number"
              step="0.01"
              required
              value={variantForm.selling_price}
              onChange={(e) => setVariantForm({ ...variantForm, selling_price: e.target.value })}
            />
            <Input
              id="var-stock"
              label="Stock Qty"
              type="number"
              required
              value={variantForm.stock_qty}
              onChange={(e) => setVariantForm({ ...variantForm, stock_qty: e.target.value })}
            />
            <Input
              id="var-thresh"
              label="Low-Stock Threshold"
              type="number"
              required
              value={variantForm.low_stock_threshold}
              onChange={(e) => setVariantForm({ ...variantForm, low_stock_threshold: e.target.value })}
            />
            <div className="sm:col-span-3 flex justify-end gap-3 pt-2">
              {editingVariant && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEditingVariant(null);
                    setVariantForm({ ...EMPTY_VARIANT, mrp: activeProduct.mrp, selling_price: activeProduct.selling_price });
                  }}
                >
                  Cancel Edit
                </Button>
              )}
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editingVariant ? "Update Variant" : "Add Variant SKU"}
              </Button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
