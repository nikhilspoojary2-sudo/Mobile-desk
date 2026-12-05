import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Upload } from "lucide-react";
import { supabase, uploadStorageFile } from "../lib/supabase";
import { slugify } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../lib/audit";
import { PageHeader, Card, Button, Input, Select, Badge, Modal } from "../components/ui/UiPrimitives";

export default function TaxonomyPage() {
  const { user, role } = useAuth();
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [brandModal, setBrandModal] = useState(false);
  const [editingBrand, setEditingBrand] = useState(null);
  const [brandForm, setBrandForm] = useState({ name: "", slug: "", description: "", logo_url: "", is_active: true });

  const [catModal, setCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: "", slug: "", parent_id: "", description: "", sort_order: 0, is_active: true });

  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const [{ data: b }, { data: c }] = await Promise.all([
      supabase.from("brands").select("*").order("name"),
      supabase.from("categories").select("*").order("sort_order").order("name"),
    ]);
    setBrands(b ?? []);
    setCategories(c ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleBrandLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadStorageFile("brand-logos", file, "brands");
      setBrandForm((prev) => ({ ...prev, logo_url: url }));
    } catch (err) {
      alert(`Upload failed: ${err.message}`);
    }
  };

  const saveBrand = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: brandForm.name.trim(),
        slug: brandForm.slug.trim() || slugify(brandForm.name),
        description: brandForm.description.trim() || null,
        logo_url: brandForm.logo_url.trim() || null,
        is_active: brandForm.is_active,
      };
      if (editingBrand) {
        const { error } = await supabase.from("brands").update(payload).eq("id", editingBrand.id);
        if (error) throw error;
        await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "update", entityType: "brand", entityId: editingBrand.id, details: payload });
      } else {
        const { data, error } = await supabase.from("brands").insert(payload).select().single();
        if (error) throw error;
        await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "create", entityType: "brand", entityId: data.id, details: payload });
      }
      setBrandModal(false);
      await loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteBrand = async (brand) => {
    if (!confirm(`Delete brand "${brand.name}"?`)) return;
    const { error } = await supabase.from("brands").delete().eq("id", brand.id);
    if (error) return alert(error.message);
    await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "delete", entityType: "brand", entityId: brand.id });
    loadData();
  };

  const saveCategory = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: catForm.name.trim(),
        slug: catForm.slug.trim() || slugify(catForm.name),
        parent_id: catForm.parent_id || null,
        description: catForm.description.trim() || null,
        sort_order: Number(catForm.sort_order) || 0,
        is_active: catForm.is_active,
      };
      if (editingCat) {
        const { error } = await supabase.from("categories").update(payload).eq("id", editingCat.id);
        if (error) throw error;
        await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "update", entityType: "category", entityId: editingCat.id, details: payload });
      } else {
        const { data, error } = await supabase.from("categories").insert(payload).select().single();
        if (error) throw error;
        await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "create", entityType: "category", entityId: data.id, details: payload });
      }
      setCatModal(false);
      await loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (cat) => {
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    const { error } = await supabase.from("categories").delete().eq("id", cat.id);
    if (error) return alert(error.message);
    await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "delete", entityType: "category", entityId: cat.id });
    loadData();
  };

  const categoryNameById = Object.fromEntries(categories.map((c) => [c.id, c.name]));

  return (
    <div>
      <PageHeader
        title="Brands & Categories"
        description="Manage product brands, top-level categories, and hierarchical subcategories."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Categories */}
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Categories &amp; Subcategories</h2>
            <Button
              onClick={() => {
                setEditingCat(null);
                setCatForm({ name: "", slug: "", parent_id: "", description: "", sort_order: 0, is_active: true });
                setCatModal(true);
              }}
            >
              <Plus className="h-4 w-4" /> Add Category
            </Button>
          </div>

          {loading ? (
            <p className="text-sm text-text-muted">Loading...</p>
          ) : (
            <div className="divide-y divide-border/60">
              {categories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-text-primary">
                      {cat.parent_id ? `↳ ${cat.name}` : cat.name}
                    </p>
                    <p className="text-xs text-text-muted">
                      /{cat.slug}
                      {cat.parent_id ? ` · Parent: ${categoryNameById[cat.parent_id] || "—"}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={cat.is_active ? "success" : "neutral"}>
                      {cat.is_active ? "Active" : "Hidden"}
                    </Badge>
                    <button
                      type="button"
                      aria-label={`Edit ${cat.name}`}
                      onClick={() => {
                        setEditingCat(cat);
                        setCatForm({
                          name: cat.name,
                          slug: cat.slug,
                          parent_id: cat.parent_id || "",
                          description: cat.description || "",
                          sort_order: cat.sort_order ?? 0,
                          is_active: cat.is_active,
                        });
                        setCatModal(true);
                      }}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary hover:bg-surface-raised hover:text-text-primary"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${cat.name}`}
                      onClick={() => deleteCategory(cat)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-danger hover:bg-danger/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Brands */}
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Brands</h2>
            <Button
              onClick={() => {
                setEditingBrand(null);
                setBrandForm({ name: "", slug: "", description: "", logo_url: "", is_active: true });
                setBrandModal(true);
              }}
            >
              <Plus className="h-4 w-4" /> Add Brand
            </Button>
          </div>

          {loading ? (
            <p className="text-sm text-text-muted">Loading...</p>
          ) : (
            <div className="divide-y divide-border/60">
              {brands.map((brand) => (
                <div key={brand.id} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    {brand.logo_url ? (
                      <img src={brand.logo_url} alt={brand.name} className="h-10 w-10 rounded-lg border border-border object-contain bg-bg-elevated p-1" />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-bg-elevated text-xs font-bold text-text-muted">
                        {brand.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-text-primary">{brand.name}</p>
                      <p className="text-xs text-text-muted">/{brand.slug}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={brand.is_active ? "success" : "neutral"}>
                      {brand.is_active ? "Active" : "Hidden"}
                    </Badge>
                    <button
                      type="button"
                      aria-label={`Edit ${brand.name}`}
                      onClick={() => {
                        setEditingBrand(brand);
                        setBrandForm({
                          name: brand.name,
                          slug: brand.slug,
                          description: brand.description || "",
                          logo_url: brand.logo_url || "",
                          is_active: brand.is_active,
                        });
                        setBrandModal(true);
                      }}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary hover:bg-surface-raised hover:text-text-primary"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${brand.name}`}
                      onClick={() => deleteBrand(brand)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-danger hover:bg-danger/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Category Modal */}
      <Modal
        open={catModal}
        onClose={() => setCatModal(false)}
        title={editingCat ? "Edit Category" : "Create Category"}
      >
        <form onSubmit={saveCategory} className="space-y-4">
          <Input
            id="cat-name"
            label="Category Name"
            required
            value={catForm.name}
            onChange={(e) => setCatForm({ ...catForm, name: e.target.value, slug: editingCat ? catForm.slug : slugify(e.target.value) })}
          />
          <Input
            id="cat-slug"
            label="Slug"
            required
            value={catForm.slug}
            onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
          />
          <Select
            id="cat-parent"
            label="Parent Category (optional for subcategory)"
            value={catForm.parent_id}
            onChange={(e) => setCatForm({ ...catForm, parent_id: e.target.value })}
          >
            <option value="">None (Top-Level Category)</option>
            {categories
              .filter((c) => !editingCat || c.id !== editingCat.id)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </Select>
          <Input
            id="cat-sort"
            label="Sort Order"
            type="number"
            value={catForm.sort_order}
            onChange={(e) => setCatForm({ ...catForm, sort_order: e.target.value })}
          />
          <label className="flex items-center gap-2 text-sm text-text-secondary">
            <input
              type="checkbox"
              checked={catForm.is_active}
              onChange={(e) => setCatForm({ ...catForm, is_active: e.target.checked })}
            />
            Active in catalog
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setCatModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Category"}</Button>
          </div>
        </form>
      </Modal>

      {/* Brand Modal */}
      <Modal
        open={brandModal}
        onClose={() => setBrandModal(false)}
        title={editingBrand ? "Edit Brand" : "Create Brand"}
      >
        <form onSubmit={saveBrand} className="space-y-4">
          <Input
            id="brand-name"
            label="Brand Name"
            required
            value={brandForm.name}
            onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value, slug: editingBrand ? brandForm.slug : slugify(e.target.value) })}
          />
          <Input
            id="brand-slug"
            label="Slug"
            required
            value={brandForm.slug}
            onChange={(e) => setBrandForm({ ...brandForm, slug: e.target.value })}
          />
          <div>
            <label className="mb-1.5 block text-xs font-medium text-text-secondary">
              Brand Logo (Supabase Storage: brand-logos)
            </label>
            <div className="flex items-center gap-3">
              <Input
                id="brand-logo"
                placeholder="https://..."
                value={brandForm.logo_url}
                onChange={(e) => setBrandForm({ ...brandForm, logo_url: e.target.value })}
                className="flex-1"
              />
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-border bg-bg-elevated px-4 text-xs font-semibold text-text-primary hover:bg-surface-raised">
                <Upload className="h-4 w-4" />
                Upload
                <input type="file" accept="image/*" className="hidden" onChange={handleBrandLogoUpload} />
              </label>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-text-secondary">
            <input
              type="checkbox"
              checked={brandForm.is_active}
              onChange={(e) => setBrandForm({ ...brandForm, is_active: e.target.checked })}
            />
            Active brand
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setBrandModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Brand"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
