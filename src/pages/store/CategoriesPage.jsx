import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Cpu } from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order")
      .then(({ data }) => {
        setCategories(data ?? []);
        setLoading(false);
      });
  }, []);

  const parents = categories.filter((c) => !c.parent_id);
  const childrenByParent = categories.reduce((acc, c) => {
    if (c.parent_id) {
      acc[c.parent_id] = [...(acc[c.parent_id] || []), c];
    }
    return acc;
  }, {});

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-info">Browse Catalog</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-text-primary">
          All Categories
        </h1>
      </div>

      {loading ? (
        <p className="text-sm text-text-muted">Loading categories...</p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {parents.map((cat) => (
            <div key={cat.id} className="rounded-2xl border border-border bg-surface p-6">
              <Link to={`/shop?category=${cat.slug}`} className="group flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-bg-elevated p-2">
                  {cat.image_url ? (
                    <img src={cat.image_url} alt={cat.name} className="h-full w-full object-contain" />
                  ) : (
                    <Cpu className="h-7 w-7 text-accent" />
                  )}
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-text-primary group-hover:text-info">
                    {cat.name}
                  </h2>
                  {cat.description && (
                    <p className="mt-0.5 text-xs text-text-secondary">{cat.description}</p>
                  )}
                </div>
              </Link>

              {(childrenByParent[cat.id] ?? []).length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                  {childrenByParent[cat.id].map((sub) => (
                    <Link
                      key={sub.id}
                      to={`/shop?category=${sub.slug}`}
                      className="rounded-full border border-border bg-bg-elevated px-3 py-1 text-xs font-medium text-text-secondary hover:border-accent hover:text-text-primary"
                    >
                      {sub.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
