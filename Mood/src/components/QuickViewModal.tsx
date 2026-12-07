import { ArrowRight, X } from 'lucide-react';
import { useState } from 'react';
import { formatKes } from '../lib/format.ts';
import type { Product } from '../shared/types.ts';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, color: string, qty: number) => void;
  onViewFullProduct: (slug: string) => void;
}

export function QuickViewModal({
  product,
  onClose,
  onAddToCart,
  onViewFullProduct,
}: QuickViewModalProps) {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  if (!product) return null;

  const size =
    selectedSize && product.sizes.includes(selectedSize)
      ? selectedSize
      : product.sizes[0] || 'One Size';
  const color =
    selectedColor && product.colors.includes(selectedColor)
      ? selectedColor
      : product.colors[0] || 'Standard';
  const activeImg = product.images[activeImageIdx]?.url || product.images[0]?.url || '';
  const outOfStock = product.stockQty <= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0D]/60 p-4 backdrop-blur-xs">
      <div className="relative grid max-h-[92vh] w-full max-w-3xl grid-cols-1 overflow-y-auto bg-[#FAF8F5] shadow-2xl md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 inline-flex h-11 w-11 items-center justify-center bg-[#FAF8F5]/90 text-[#0B0B0D] hover:bg-[#0B0B0D] hover:text-[#FAF8F5]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="bg-[#F3EFEA]">
          <div className="aspect-[3/4] w-full overflow-hidden">
            {activeImg && (
              <img
                src={activeImg}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            )}
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2 p-3">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`h-16 w-12 overflow-hidden border ${
                    idx === activeImageIdx ? 'border-[#0B0B0D]' : 'border-transparent opacity-60'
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

        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div className="space-y-5">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#646368] uppercase">
                {product.category}
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold tracking-wide text-[#0B0B0D] uppercase">
                {product.name}
              </h2>
              <p className="font-mono-num mt-2 text-lg font-semibold text-[#0B0B0D] tabular-nums">
                {formatKes(product.priceKes)}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-[#646368]">{product.description}</p>

            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#0B0B0D] uppercase">
                Size
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`min-h-[40px] min-w-[44px] border px-3 text-xs font-semibold uppercase transition-colors ${
                      size === s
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
              <p className="text-xs font-semibold tracking-[0.14em] text-[#0B0B0D] uppercase">
                Colour: <span className="font-normal text-[#646368]">{color}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`min-h-[40px] border px-3 text-xs font-medium transition-colors ${
                      color === c
                        ? 'border-[#0B0B0D] bg-[#0B0B0D] text-[#FAF8F5]'
                        : 'border-[#E4DFD6] text-[#0B0B0D] hover:border-[#0B0B0D]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs text-[#646368]">
              {outOfStock ? 'Currently out of stock' : `${product.stockQty} units available`}
            </p>
          </div>

          <div className="mt-6 space-y-3 border-t border-[#E4DFD6] pt-5">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                onAddToCart(product, size, color, 1);
                onClose();
              }}
              className="flex h-12 w-full items-center justify-center bg-[#0B0B0D] text-xs font-semibold tracking-[0.16em] text-[#FAF8F5] uppercase transition-colors hover:bg-[#1C1C20] disabled:bg-[#646368]"
            >
              {outOfStock ? 'Sold Out' : 'Add to Shopping Bag'}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewFullProduct(product.slug);
              }}
              className="flex h-11 w-full items-center justify-center gap-2 border border-[#0B0B0D] text-xs font-semibold tracking-[0.16em] text-[#0B0B0D] uppercase hover:bg-[#F3EFEA]"
            >
              View Full Product Details <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
