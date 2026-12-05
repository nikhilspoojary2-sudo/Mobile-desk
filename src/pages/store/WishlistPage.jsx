import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useStore } from "../../context/StoreContext";
import ProductCard from "../../components/store/ProductCard";

export default function WishlistPage() {
  const { wishlist } = useStore();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (wishlist.length === 0) {
      setProducts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    supabase
      .from("products")
      .select("*, brands(name), categories(name), product_variants(*), product_images(*)")
      .in("id", wishlist)
      .eq("is_active", true)
      .then(({ data }) => {
        setProducts(data ?? []);
        setLoading(false);
      });
  }, [wishlist]);

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10">
      <h1 className="mb-6 font-display text-3xl font-bold text-text-primary">Saved Wishlist</h1>

      {loading ? (
        <p className="text-sm text-text-muted">Loading saved items...</p>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-bg-elevated p-12 text-center">
          <Heart className="mx-auto mb-3 h-10 w-10 text-text-muted" />
          <p className="text-base font-semibold text-text-primary">Your wishlist is empty</p>
          <p className="mt-1 text-sm text-text-secondary">Save electronics you love to compare or buy later.</p>
          <Link
            to="/shop"
            className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-accent px-6 text-sm font-semibold text-white"
          >
            Explore Shop
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
