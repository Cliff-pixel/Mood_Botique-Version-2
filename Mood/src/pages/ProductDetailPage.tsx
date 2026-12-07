import { Check, Copy, MessageCircle, Minus, Plus, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ProductCard } from '../components/ProductCard.tsx';
import { api } from '../lib/api.ts';
import { buildWhatsAppUrl, formatKes } from '../lib/format.ts';
import { updatePageSeo } from '../lib/seo.ts';
import type { Product } from '../shared/types.ts';

interface ProductDetailPageProps {
  slug: string;
  whatsappNumber: string;
  onNavigate: (path: string) => void;
  onAddToCart: (product: Product, size: string, color: string, qty: number) => void;
  onQuickView: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function ProductDetailPage({
  slug,
  whatsappNumber,
  onNavigate,
  onAddToCart,
  onQuickView,
  onQuickAdd,
}: ProductDetailPageProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    setActiveImageIdx(0);
    setQuantity(1);

    api
      .getProductBySlug(slug)
      .then((res) => {
        setProduct(res.product);
        setRelated(res.related);
        setSelectedSize(res.product.sizes[0] || 'One Size');
        setSelectedColor(res.product.colors[0] || 'Standard');
        updatePageSeo({
          title: `${res.product.name} | MOOD BOUTIQUE`,
          description: res.product.description.slice(0, 155),
          image: res.product.images[0]?.url,
          path: `/product/${res.product.slug}`,
          product: res.product,
        });
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Product not found.');
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center text-xs tracking-[0.18em] text-[#646368] uppercase">
        Loading piece...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold uppercase">Piece Not Found</h1>
        <p className="mt-3 text-sm text-[#646368]">{error || 'This item is unavailable.'}</p>
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="mt-6 inline-flex h-12 items-center bg-[#0B0B0D] px-8 text-xs font-semibold tracking-[0.16em] text-[#FAF8F5] uppercase"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const activeImg = product.images[activeImageIdx]?.url || product.images[0]?.url || '';
  const outOfStock = product.stockQty <= 0;

  const directWhatsAppText = [
    `Hi MOOD BOUTIQUE, I would like to order:`,
    `• ${product.name}`,
    `• Size: ${selectedSize}`,
    `• Colour: ${selectedColor}`,
    `• Quantity: ${quantity}`,
    `• Price: ${formatKes(product.priceKes * quantity)}`,
    `• Link: ${window.location.href}`,
  ].join('\n');

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs text-[#646368]">
        <button type="button" onClick={() => onNavigate('/')} className="hover:text-[#0B0B0D]">
          Home
        </button>
        <span>/</span>
        <button type="button" onClick={() => onNavigate('/shop')} className="hover:text-[#0B0B0D]">
          Shop
        </button>
        <span>/</span>
        <span className="text-[#0B0B0D]">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="space-y-4 lg:col-span-7">
          <div className="aspect-[3/4] w-full overflow-hidden bg-[#F3EFEA]">
            {activeImg ? (
              <img
                src={activeImg}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs uppercase text-[#646368]">
                No Image Uploaded
              </div>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[3/4] overflow-hidden border transition-all ${
                    idx === activeImageIdx
                      ? 'border-[#0B0B0D] opacity-100'
                      : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#8B6F4E] uppercase">
                <span>{product.category}</span>
                {product.isNewArrival && <span>· Just Dropped</span>}
                {product.isBestSeller && <span>· Best Seller</span>}
              </div>

              <h1 className="font-display mt-2 text-3xl font-bold tracking-wide text-[#0B0B0D] uppercase sm:text-4xl">
                {product.name}
              </h1>

              <p className="font-mono-num mt-3 text-2xl font-semibold text-[#0B0B0D] tabular-nums">
                {formatKes(product.priceKes)}
              </p>
            </div>

            <p className="border-t border-[#E4DFD6] pt-5 text-sm leading-relaxed text-[#646368]">
              {product.description}
            </p>

            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-[0.14em] uppercase">
                  Select Size
                </span>
                <span className="text-xs text-[#646368]">Street relaxed fit</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`min-h-[44px] min-w-[52px] border px-4 text-xs font-semibold uppercase transition-colors ${
                      selectedSize === s
                        ? 'border-[#0B0B0D] bg-[#0B0B0D] text-[#FAF8F5]'
                        : 'border-[#E4DFD6] bg-transparent text-[#0B0B0D] hover:border-[#0B0B0D]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold tracking-[0.14em] uppercase">
                Colour: <span className="font-normal text-[#646368]">{selectedColor}</span>
              </span>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`min-h-[44px] border px-4 text-xs font-medium transition-colors ${
                      selectedColor === c
                        ? 'border-[#0B0B0D] bg-[#0B0B0D] text-[#FAF8F5]'
                        : 'border-[#E4DFD6] text-[#0B0B0D] hover:border-[#0B0B0D]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#E4DFD6] pt-5">
              <div className="inline-flex items-center border border-[#E4DFD6]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="inline-flex h-11 w-11 items-center justify-center hover:bg-[#F3EFEA]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="font-mono-num w-10 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stockQty), q + 1))}
                  disabled={outOfStock || quantity >= product.stockQty}
                  aria-label="Increase quantity"
                  className="inline-flex h-11 w-11 items-center justify-center hover:bg-[#F3EFEA] disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <span className="text-xs font-semibold tracking-[0.1em] text-[#646368] uppercase">
                {outOfStock ? 'Out of Stock' : `In Stock · ${product.stockQty} Left`}
              </span>
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onAddToCart(product, selectedSize, selectedColor, quantity)}
                className="flex h-13 w-full items-center justify-center bg-[#0B0B0D] text-xs font-semibold tracking-[0.18em] text-[#FAF8F5] uppercase transition-colors hover:bg-[#1C1C20] disabled:cursor-not-allowed disabled:bg-[#646368]"
              >
                {outOfStock ? 'Sold Out' : `Add to Bag — ${formatKes(product.priceKes * quantity)}`}
              </button>

              <a
                href={buildWhatsAppUrl(whatsappNumber, directWhatsAppText)}
                target="_blank"
                rel="noreferrer"
                className="flex h-12 w-full items-center justify-center gap-2 border border-[#0B0B0D] text-xs font-semibold tracking-[0.16em] text-[#0B0B0D] uppercase transition-colors hover:bg-[#F3EFEA]"
              >
                <MessageCircle className="h-4 w-4" /> Order via WhatsApp
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-4 border-t border-[#E4DFD6] pt-5 text-xs text-[#646368]">
              <span className="inline-flex items-center gap-1.5 font-semibold tracking-[0.12em] text-[#0B0B0D] uppercase">
                <Share2 className="h-3.5 w-3.5" /> Share
              </span>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Check out ${product.name} at MOOD BOUTIQUE (${formatKes(product.priceKes)}): ${window.location.href}`)}`}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4 hover:text-[#0B0B0D]"
              >
                WhatsApp
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[#0B0B0D]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Link Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy URL
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20 border-t border-[#E4DFD6] pt-14">
          <h2 className="font-display text-2xl font-bold tracking-wide uppercase sm:text-3xl">
            Complete the Mood
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onOpenProduct={(s) => onNavigate(`/product/${s}`)}
                onQuickView={onQuickView}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
