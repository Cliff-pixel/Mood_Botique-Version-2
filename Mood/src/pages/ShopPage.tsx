import { useMemo, useState } from 'react';
import { ProductCard } from '../components/ProductCard.tsx';
import { STANDARD_SIZES, type CategorySummary, type Product } from '../shared/types.ts';

interface ShopPageProps {
  mode: 'shop' | 'new-arrivals' | 'collections';
  products: Product[];
  categories: CategorySummary[];
  onNavigate: (path: string) => void;
  onQuickView: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function ShopPage({
  mode,
  products,
  categories,
  onNavigate,
  onQuickView,
  onQuickAdd,
}: ShopPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(
    mode === 'new-arrivals' ? 'New Arrivals' : 'All'
  );
  const [selectedSize, setSelectedSize] = useState<string>('ALL');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPriceKes, setMaxPriceKes] = useState(25000);
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'popular'>('newest');

  const heading =
    mode === 'new-arrivals'
      ? 'JUST DROPPED'
      : mode === 'collections'
        ? 'COLLECTIONS'
        : 'SHOP ALL PIECES';

  const subtitle =
    mode === 'new-arrivals'
      ? 'Newest streetwear releases ready for Nairobi dispatch and countrywide delivery.'
      : mode === 'collections'
        ? 'Explore every active category currently stocked in MOOD BOUTIQUE.'
        : 'Full rotation of contemporary urban tops, cargo trousers, outerwear, and drops.';

  const filtered = useMemo(() => {
    let list = [...products];
    if (mode === 'new-arrivals' && selectedCategory === 'All') {
      list = list.filter((p) => p.isNewArrival);
    } else if (selectedCategory !== 'All') {
      if (selectedCategory === 'New Arrivals') list = list.filter((p) => p.isNewArrival);
      else if (selectedCategory === 'Best Sellers') list = list.filter((p) => p.isBestSeller);
      else list = list.filter((p) => p.category === selectedCategory);
    }
    if (selectedSize !== 'ALL') {
      list = list.filter((p) => p.sizes.map((s) => s.toUpperCase()).includes(selectedSize));
    }
    if (inStockOnly) list = list.filter((p) => p.stockQty > 0);
    list = list.filter((p) => p.priceKes <= maxPriceKes);

    if (sortBy === 'price_asc') list.sort((a, b) => a.priceKes - b.priceKes);
    else if (sortBy === 'price_desc') list.sort((a, b) => b.priceKes - a.priceKes);
    else if (sortBy === 'popular') list.sort((a, b) => b.popularityScore - a.popularityScore);
    else list.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    return list;
  }, [products, mode, selectedCategory, selectedSize, inStockOnly, maxPriceKes, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="border-b border-[#E4DFD6] pb-8">
        <p className="text-xs font-semibold tracking-[0.22em] text-[#8B6F4E] uppercase">
          MOOD BOUTIQUE CATALOG
        </p>
        <h1 className="font-display mt-2 text-4xl font-bold tracking-wide text-[#0B0B0D] uppercase sm:text-5xl">
          {heading}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#646368]">{subtitle}</p>
      </div>

      {/* Category & Filter Bar */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#E4DFD6] pb-6">
        <div className="flex flex-wrap gap-2">
          {['All', ...categories.map((c) => c.name)].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`h-10 border px-3.5 text-xs font-semibold tracking-[0.12em] uppercase transition-colors ${
                selectedCategory === cat
                  ? 'border-[#0B0B0D] bg-[#0B0B0D] text-[#FAF8F5]'
                  : 'border-[#E4DFD6] text-[#0B0B0D] hover:border-[#0B0B0D]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by size"
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            className="h-10 border border-[#E4DFD6] bg-[#FAF8F5] px-3 text-xs font-semibold uppercase"
          >
            <option value="ALL">All Sizes</option>
            {STANDARD_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Maximum price"
            value={maxPriceKes}
            onChange={(e) => setMaxPriceKes(Number(e.target.value))}
            className="h-10 border border-[#E4DFD6] bg-[#FAF8F5] px-3 text-xs font-semibold uppercase"
          >
            <option value={25000}>All Prices</option>
            <option value={3000}>Up to KES 3,000</option>
            <option value={6000}>Up to KES 6,000</option>
            <option value={10000}>Up to KES 10,000</option>
          </select>

          <label className="inline-flex h-10 cursor-pointer items-center gap-2 border border-[#E4DFD6] px-3 text-xs font-semibold uppercase">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#0B0B0D]"
            />
            In Stock
          </label>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="h-10 border border-[#E4DFD6] bg-[#FAF8F5] px-3 text-xs font-semibold uppercase"
          >
            <option value="newest">Newest</option>
            <option value="popular">Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-display text-2xl font-bold uppercase">No Pieces Found</p>
          <p className="mt-2 text-sm text-[#646368]">
            Adjust your active filters or browse the complete rotation.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOpenProduct={(slug) => onNavigate(`/product/${slug}`)}
              onQuickView={onQuickView}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      )}
    </div>
  );
}
