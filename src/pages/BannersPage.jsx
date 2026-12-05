import { useEffect, useState } from "react";
import { Plus, Trash2, Upload, Image as ImageIcon } from "lucide-react";
import { supabase, uploadStorageFile } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../lib/audit";
import { PageHeader, Card, Button, Input, Select, Badge, Modal, EmptyState } from "../components/ui/UiPrimitives";

const EMPTY_BANNER = {
  title: "",
  subtitle: "",
  eyebrow: "",
  cta_label: "Shop Now",
  cta_url: "/shop",
  image_url: "",
  placement: "hero",
  sort_order: 0,
  is_active: true,
};

export default function BannersPage() {
  const { user, role } = useAuth();
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_BANNER);
  const [saving, setSaving] = useState(false);

  const loadBanners = async () => {
    setLoading(true);
    const { data } = await supabase.from("banners").select("*").order("sort_order");
    setBanners(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadBanners();
  }, []);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadStorageFile("banners", file, "homepage");
      setForm((prev) => ({ ...prev, image_url: url }));
    } catch (err) {
      alert(`Upload failed: ${err.message}`);
    }
  };

  const saveBanner = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        sort_order: Number(form.sort_order) || 0,
      };
      const { data, error } = await supabase.from("banners").insert(payload).select().single();
      if (error) throw error;
      await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "create", entityType: "banner", entityId: data.id, details: { title: payload.title } });
      setModalOpen(false);
      loadBanners();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (b) => {
    await supabase.from("banners").update({ is_active: !b.is_active }).eq("id", b.id);
    loadBanners();
  };

  const deleteBanner = async (b) => {
    if (!confirm(`Delete banner "${b.title}"?`)) return;
    await supabase.from("banners").delete().eq("id", b.id);
    loadBanners();
  };

  return (
    <div>
      <PageHeader
        title="Banners & Homepage Content"
        description="Manage hero campaign banners, protection/care banners, and promotional slots."
        actions={
          <Button
            onClick={() => {
              setForm(EMPTY_BANNER);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add Banner
          </Button>
        }
      />

      {loading ? (
        <p className="text-sm text-text-muted">Loading banners...</p>
      ) : banners.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="No banners configured"
          description="Upload hero and promotional banners to Supabase Storage."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {banners.map((b) => (
            <Card key={b.id}>
              <img
                src={b.image_url}
                alt={b.title}
                className="mb-4 h-44 w-full rounded-xl border border-border object-cover bg-bg-elevated"
              />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-info">
                    {b.placement} · Order {b.sort_order}
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-text-primary">{b.title}</h3>
                  {b.subtitle && <p className="mt-0.5 text-xs text-text-secondary">{b.subtitle}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => toggleActive(b)}>
                    <Badge tone={b.is_active ? "success" : "neutral"}>
                      {b.is_active ? "Active" : "Hidden"}
                    </Badge>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${b.title}`}
                    onClick={() => deleteBanner(b)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-danger hover:bg-danger/15"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Homepage Banner">
        <form onSubmit={saveBanner} className="space-y-4">
          <Input id="bn-title" label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Input id="bn-sub" label="Subtitle" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select id="bn-place" label="Placement" value={form.placement} onChange={(e) => setForm({ ...form, placement: e.target.value })}>
              <option value="hero">Hero Campaign</option>
              <option value="care_banner">Care / Protection Banner</option>
              <option value="promo_strip">Promotional Strip</option>
            </Select>
            <Input id="bn-sort" label="Sort Order" type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input id="bn-cta" label="CTA Label" value={form.cta_label} onChange={(e) => setForm({ ...form, cta_label: e.target.value })} />
            <Input id="bn-url" label="CTA URL" value={form.cta_url} onChange={(e) => setForm({ ...form, cta_url: e.target.value })} />
          </div>
          <div className="flex items-end gap-3">
            <Input id="bn-img" label="Image URL" required value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="flex-1" />
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-border bg-bg-elevated px-4 text-xs font-semibold text-text-primary hover:bg-surface-raised">
              <Upload className="h-4 w-4" /> Upload
              <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Banner"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
