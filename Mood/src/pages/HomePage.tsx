import { ArrowRight, ArrowUpRight, Database, Instagram, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ProductCard } from '../components/ProductCard.tsx';
import { formatKes } from '../lib/format.ts';
import { STANDARD_SIZES, type CategorySummary, type Product } from '../shared/types.ts';

interface HomePageProps {
  supabaseConfigured: boolean;
  loading: boolean;
  products: Product[];
  categories: CategorySummary[];
  onNavigate: (path: string) => void;
  onQuickView: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function HomePage({
  supabaseConfigured,
  loading,
  products,
  categories,
  onNavigate,
  onQuickView,
  onQuickAdd,
}: HomePageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSize, setSelectedSize] = useState<string>('ALL');
  const [maxPriceKes, setMaxPriceKes] = useState<number>(25000);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'popular'>('newest');

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedCategory !== 'All') {
      if (selectedCategory === 'New Arrivals') {
        list = list.filter((p) => p.isNewArrival);
      } else if (selectedCategory === 'Best Sellers') {
        list = list.filter((p) => p.isBestSeller);
      } else {
        list = list.filter((p) => p.category === selectedCategory);
      }
    }

    if (selectedSize !== 'ALL') {
      list = list.filter((p) => p.sizes.map((s) => s.toUpperCase()).includes(selectedSize));
    }

    if (inStockOnly) {
      list = list.filter((p) => p.stockQty > 0);
    }

    list = list.filter((p) => p.priceKes <= maxPriceKes);

    if (sortBy === 'price_asc') list.sort((a, b) => a.priceKes - b.priceKes);
    else if (sortBy === 'price_desc') list.sort((a, b) => b.priceKes - a.priceKes);
    else if (sortBy === 'popular') list.sort((a, b) => b.popularityScore - a.popularityScore);
    else list.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    return list;
  }, [products, selectedCategory, selectedSize, maxPriceKes, inStockOnly, sortBy]);

  const newArrivals = useMemo(
    () => products.filter((p) => p.isNewArrival).slice(0, 3),
    [products]
  );

  const lookbookFrames = [
    {
      src: '/src/assets/images/mood_campaign_hero_1796590726356.jpg',
      alt: 'MOOD BOUTIQUE concrete campaign duo look',
    },
    {
      src: '/src/assets/images/charcoal_oversized_hoodie_1796590726458.jpg',
      alt: 'Washed charcoal heavyweight hoodie lookbook frame',
    },
    {
      src: '/src/assets/images/mood_lifestyle_story_1796590726477.jpg',
      alt: 'Courtyard utility overshirt street portrait',
    },
    {
      src: '/src/assets/images/cropped_street_jacket_1796590727894.jpg',
      alt: 'Noir contrast panel cropped work jacket frame',
    },
  ];

  return (
    <div>
      {/* A. HERO SECTION */}
      <section className="relative min-h-[78vh] w-full overflow-hidden bg-[#0B0B0D]">
        <img
          src="/src/assets/images/mood_campaign_hero_1796590726356.jpg"
          alt="MOOD BOUTIQUE street fashion campaign"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0D]/85 via-[#0B0B0D]/45 to-transparent" />

        <div className="relative mx-auto flex min-h-[78vh] max-w-7xl flex-col justify-end px-4 py-16 sm:px-6 md:justify-center lg:px-8">
          <div className="max-w-xl text-[#FAF8F5]">
            <p className="text-xs font-semibold tracking-[0.24em] text-[#E4DFD6] uppercase">
              WEAR THE MOOD. · DROP 01
            </p>
            <h1 className="font-display mt-4 text-[clamp(2.75rem,6vw,5rem)] leading-[0.95] font-bold tracking-tight uppercase">
              STYLE IS A MOOD.
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-[#E4DFD6] sm:text-lg">
              Discover street-inspired fashion made for your everyday statement.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/shop')}
                className="inline-flex h-12 items-center gap-2 bg-[#FAF8F5] px-7 text-xs font-semibold tracking-[0.18em] text-[#0B0B0D] uppercase transition-colors hover:bg-[#E4DFD6]"
              >
                SHOP COLLECTION <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/new-arrivals')}
                className="inline-flex h-12 items-center border border-[#FAF8F5]/70 bg-[#0B0B0D]/30 px-7 text-xs font-semibold tracking-[0.18em] text-[#FAF8F5] uppercase backdrop-blur-xs transition-colors hover:bg-[#FAF8F5] hover:text-[#0B0B0D]"
              >
                EXPLORE NEW ARRIVALS
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Supabase Setup Notice when env vars are not yet connected */}
      {!supabaseConfigured && (
        <div className="border-b border-[#E4DFD6] bg-[#F3EFEA] px-4 py-4">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5 text-xs text-[#0B0B0D]">
              <Database className="h-4 w-4 shrink-0 text-[#8B6F4E]" />
              <span>
                <strong>Supabase Backend Not Connected:</strong> Set{' '}
                <code className="bg-white px-1.5 py-0.5">VITE_SUPABASE_URL</code> and{' '}
                <code className="bg-white px-1.5 py-0.5">VITE_SUPABASE_ANON_KEY</code> to load live products, storage images, and orders.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="shrink-0 bg-[#0B0B0D] px-4 py-2 text-[11px] font-semibold tracking-[0.14em] text-[#FAF8F5] uppercase"
            >
              Open Admin Setup Guide
            </button>
          </div>
        </div>
      )}

      {/* B. SHOP BY CATEGORY (Dynamic — only categories matching published products) */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E4DFD6] pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] text-[#8B6F4E] uppercase">
                Curated Navigation
              </p>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-wide text-[#0B0B0D] uppercase sm:text-4xl">
                Shop by Category
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/collections')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.16em] text-[#0B0B0D] uppercase hover:text-[#8B6F4E]"
            >
              View Collections <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.name);
                  document.getElementById('featured-catalog')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="group relative aspect-[3/4] overflow-hidden bg-[#F3EFEA] text-left"
              >
                {cat.coverImage && (
                  <img
                    src={cat.coverImage}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/80 via-[#0B0B0D]/15 to-transparent" />
                <div className="absolute inset-x-4 bottom-4 text-[#FAF8F5]">
                  <p className="font-display text-xl font-bold tracking-wide uppercase">
                    {cat.name}
                  </p>
                  <p className="font-mono-num mt-1 text-xs text-[#E4DFD6] tabular-nums">
                    {cat.count} {cat.count === 1 ? 'Piece' : 'Pieces'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* C. FEATURED PRODUCTS GRID + FILTERS */}
      <section
        id="featured-catalog"
        className="mx-auto max-w-7xl border-t border-[#E4DFD6] px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#8B6F4E] uppercase">
              Your Style · Your Statement
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-wide text-[#0B0B0D] uppercase sm:text-4xl">
              Featured Rotation
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="home-sort" className="text-xs font-semibold tracking-[0.14em] text-[#646368] uppercase">
              Sort
            </label>
            <select
              id="home-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="h-11 border border-[#E4DFD6] bg-[#FAF8F5] px-3 text-xs font-semibold tracking-[0.1em] text-[#0B0B0D] uppercase focus:border-[#0B0B0D] focus:outline-none"
            >
              <option value="newest">Newest</option>
              <option value="popular">Popularity</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-[#E4DFD6] py-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-[#646368] uppercase">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filter:
            </span>
            {['All', ...categories.map((c) => c.name)].map((catName) => (
              <button
                key={catName}
                type="button"
                onClick={() => setSelectedCategory(catName)}
                className={`h-10 border px-3.5 text-xs font-semibold tracking-[0.1em] uppercase transition-colors ${
                  selectedCategory === catName
                    ? 'border-[#0B0B0D] bg-[#0B0B0D] text-[#FAF8F5]'
                    : 'border-[#E4DFD6] bg-transparent text-[#0B0B0D] hover:border-[#0B0B0D]'
                }`}
              >
                {catName}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by size"
              value={selectedSize}
              onChange={(e) => setSelectedSize(e.target.value)}
              className="h-10 border border-[#E4DFD6] bg-[#FAF8F5] px-3 text-xs font-semibold uppercase focus:border-[#0B0B0D] focus:outline-none"
            >
              <option value="ALL">All Sizes</option>
              {STANDARD_SIZES.map((s) => (
                <option key={s} value={s}>
                  Size {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by maximum price"
              value={maxPriceKes}
              onChange={(e) => setMaxPriceKes(Number(e.target.value))}
              className="h-10 border border-[#E4DFD6] bg-[#FAF8F5] px-3 text-xs font-semibold uppercase focus:border-[#0B0B0D] focus:outline-none"
            >
              <option value={25000}>Any Price</option>
              <option value={3000}>Under KES 3,000</option>
              <option value={6000}>Under KES 6,000</option>
              <option value={10000}>Under KES 10,000</option>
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
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs tracking-[0.18em] text-[#646368] uppercase">
            Loading live collection from Supabase...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-display text-xl font-bold uppercase">
              {products.length === 0 ? 'No Published Pieces Yet' : 'No Matching Pieces'}
            </p>
            <p className="mt-2 text-sm text-[#646368]">
              {products.length === 0
                ? 'Sign in at /admin to upload and publish your first MOOD BOUTIQUE pieces.'
                : 'Try resetting your size, price, or category filter.'}
            </p>
            {products.length === 0 ? (
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="mt-5 inline-flex h-11 items-center bg-[#0B0B0D] px-6 text-xs font-semibold tracking-[0.14em] text-[#FAF8F5] uppercase"
              >
                Go to Admin Dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSelectedSize('ALL');
                  setMaxPriceKes(25000);
                  setInStockOnly(false);
                }}
                className="mt-5 inline-flex h-11 items-center border border-[#0B0B0D] px-6 text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#0B0B0D] hover:text-[#FAF8F5]"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {filteredProducts.map((product) => (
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
      </section>

      {/* D. NEW ARRIVALS — JUST DROPPED */}
      {newArrivals.length > 0 && (
        <section className="bg-[#0B0B0D] px-4 py-20 text-[#FAF8F5] sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col justify-between gap-6 border-b border-[#1C1C20] pb-8 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-semibold tracking-[0.22em] text-[#8B6F4E] uppercase">
                  Editorial Release
                </p>
                <h2 className="font-display mt-2 text-[clamp(2.5rem,5vw,4.25rem)] leading-none font-bold uppercase">
                  JUST DROPPED
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/new-arrivals')}
                className="inline-flex h-11 items-center gap-2 border border-[#FAF8F5]/40 px-6 text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#FAF8F5] hover:text-[#0B0B0D]"
              >
                Explore All New Arrivals <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
              {newArrivals.map((item, idx) => (
                <div
                  key={item.id}
                  className={`flex flex-col ${idx === 1 ? 'md:translate-y-6' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(`/product/${item.slug}`)}
                    className="group relative aspect-[3/4] overflow-hidden bg-[#1C1C20] text-left"
                  >
                    {item.images[0]?.url && (
                      <img
                        src={item.images[0].url}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                    <span className="font-mono-num absolute top-3 right-3 bg-[#0B0B0D]/80 px-2.5 py-1 text-[11px] font-medium text-[#FAF8F5]">
                      0{idx + 1}
                    </span>
                  </button>
                  <div className="mt-4 flex items-baseline justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/product/${item.slug}`)}
                      className="text-left text-base font-semibold hover:underline underline-offset-4"
                    >
                      {item.name}
                    </button>
                    <span className="font-mono-num shrink-0 text-sm text-[#E4DFD6] tabular-nums">
                      {formatKes(item.priceKes)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#A3A1A8]">
                    {item.category} · {item.colors.join(' / ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* E. BRAND STORY */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] overflow-hidden bg-[#F3EFEA]">
              <img
                src="/src/assets/images/mood_lifestyle_story_1796590726477.jpg"
                alt="MOOD BOUTIQUE urban streetwear lifestyle"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6 lg:pl-8">
            <p className="text-xs font-semibold tracking-[0.22em] text-[#8B6F4E] uppercase">
              Brand Story
            </p>
            <h2 className="font-display text-3xl leading-[1.02] font-bold tracking-wide text-[#0B0B0D] uppercase sm:text-5xl">
              MORE THAN FASHION. IT&apos;S A MOOD.
            </h2>
            <p className="text-base leading-relaxed text-[#646368]">
              MOOD BOUTIQUE was built for people who dress with intention—blending architectural street silhouettes, heavyweight fabrics, and effortless everyday confidence. Every drop is curated to move cleanly from studio mornings to late-night city streets.
            </p>
            <p className="text-sm font-semibold tracking-[0.14em] text-[#0B0B0D] uppercase">
              Your style. Your statement. Your mood.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/about')}
                className="inline-flex h-12 items-center gap-2 border border-[#0B0B0D] px-7 text-xs font-semibold tracking-[0.16em] text-[#0B0B0D] uppercase transition-colors hover:bg-[#0B0B0D] hover:text-[#FAF8F5]"
              >
                Read Our Story <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* F. INSTAGRAM SECTION */}
      <section className="border-t border-[#E4DFD6] bg-[#F3EFEA] px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] text-[#8B6F4E] uppercase">
                @mood_boutique2
              </p>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-wide text-[#0B0B0D] uppercase sm:text-4xl">
                GET INTO THE MOOD.
              </h2>
              <p className="mt-2 max-w-lg text-sm text-[#646368]">
                Follow our official Instagram for drop previews, restock alerts, and street styling.
              </p>
            </div>

            <a
              href="https://www.instagram.com/mood_boutique2/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 items-center gap-2.5 bg-[#0B0B0D] px-6 text-xs font-semibold tracking-[0.16em] text-[#FAF8F5] uppercase transition-colors hover:bg-[#1C1C20]"
            >
              <Instagram className="h-4 w-4" />
              Follow @mood_boutique2
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
            {lookbookFrames.map((frame, i) => (
              <a
                key={i}
                href="https://www.instagram.com/mood_boutique2/"
                target="_blank"
                rel="noreferrer"
                className="group relative aspect-square overflow-hidden bg-[#E4DFD6]"
              >
                <img
                  src={frame.src}
                  alt={frame.alt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 flex items-end bg-gradient-to-t from-[#0B0B0D]/60 via-transparent to-transparent p-3 opacity-0 transition-opacity group-hover:opacity-100">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.12em] text-[#FAF8F5] uppercase">
                    View on Instagram <ArrowUpRight className="h-3 w-3" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
