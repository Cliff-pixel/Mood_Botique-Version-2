import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { computeCategoriesFromProducts, slugify } from '../src/lib/api.ts';
import { buildWhatsAppUrl, formatKes, formatOrderStatus } from '../src/lib/format.ts';
import { initiateMpesaStkPush, normalizeKenyanPhone } from '../src/server/mpesa.ts';
import type { Product } from '../src/shared/types.ts';

describe('MOOD BOUTIQUE Supabase & Netlify Architecture', () => {
  it('computes dynamic categories strictly matching active products', () => {
    const sampleProducts: Product[] = [
      {
        id: '1',
        slug: 'charcoal-hoodie',
        name: 'Charcoal Hoodie',
        description: '480gsm cotton fleece hoodie',
        priceKes: 4800,
        category: 'Streetwear',
        sizes: ['S', 'M', 'L'],
        colors: ['Charcoal'],
        stockQty: 8,
        isPublished: true,
        isFeatured: true,
        isNewArrival: true,
        isBestSeller: false,
        popularityScore: 10,
        images: [
          {
            id: 'img1',
            productId: '1',
            storagePath: 'products/1/front.jpg',
            url: 'https://example.supabase.co/storage/v1/object/public/product-images/products/1/front.jpg',
            alt: 'Hoodie',
            isPrimary: true,
            sortOrder: 0,
          },
        ],
        createdAt: '2026-12-06T00:00:00Z',
        updatedAt: '2026-12-06T00:00:00Z',
      },
      {
        id: '2',
        slug: 'slate-cargo',
        name: 'Slate Cargo',
        description: 'Tailored cargo trousers',
        priceKes: 5400,
        category: 'Bottoms',
        sizes: ['M', 'L'],
        colors: ['Slate'],
        stockQty: 5,
        isPublished: true,
        isFeatured: false,
        isNewArrival: false,
        isBestSeller: true,
        popularityScore: 20,
        images: [],
        createdAt: '2026-12-06T00:00:00Z',
        updatedAt: '2026-12-06T00:00:00Z',
      },
    ];

    const categories = computeCategoriesFromProducts(sampleProducts);
    const names = categories.map((c) => c.name);
    expect(names).toEqual(['New Arrivals', 'Streetwear', 'Bottoms', 'Best Sellers']);
    expect(names).not.toContain('Dresses');
    expect(names).not.toContain('Shoes');
    expect(names).not.toContain('Accessories');
  });

  it('formats KES prices, order statuses, slugs, and WhatsApp links accurately', () => {
    expect(formatKes(4800)).toBe('KES 4,800');
    expect(formatOrderStatus('fulfilled')).toBe('Fulfilled');
    expect(formatOrderStatus('pending_whatsapp')).toBe('Pending WhatsApp');
    expect(slugify('Heavyweight Washed Charcoal Hoodie!')).toBe(
      'heavyweight-washed-charcoal-hoodie'
    );
    expect(buildWhatsAppUrl('+254 712 345 678', 'Hello MOOD')).toBe(
      'https://wa.me/254712345678?text=Hello%20MOOD'
    );
  });

  it('enforces Supabase schema, RLS policies, storage bucket, and Netlify redirect config', () => {
    const schemaPath = path.resolve(process.cwd(), 'supabase/schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    expect(schema).toContain('ENABLE ROW LEVEL SECURITY');
    expect(schema).toContain('CREATE TABLE IF NOT EXISTS public.admin_users');
    expect(schema).toContain('CREATE OR REPLACE FUNCTION public.is_admin()');
    expect(schema).toContain('CREATE OR REPLACE FUNCTION public.place_mood_order');
    expect(schema).toContain("'product-images'");
    expect(schema).toContain('ALTER PUBLICATION supabase_realtime ADD TABLE public.products');
    expect(schema).toContain('ALTER PUBLICATION supabase_realtime ADD TABLE public.product_images');

    const netlifyToml = fs.readFileSync(path.resolve(process.cwd(), 'netlify.toml'), 'utf8');
    expect(netlifyToml).toContain('publish = "dist"');
    expect(netlifyToml).toContain('to = "/index.html"');
  });

  it('validates Kenyan M-Pesa phone numbers and never simulates STK payments without credentials', async () => {
    expect(normalizeKenyanPhone('0712345678')).toBe('254712345678');
    expect(normalizeKenyanPhone('+254712345678')).toBe('254712345678');
    expect(normalizeKenyanPhone('123')).toBeNull();

    const res = await initiateMpesaStkPush({
      phoneNumber: '0712345678',
      amountKes: 4800,
      accountReference: 'MB-261206-TEST',
      transactionDesc: 'MOOD BOUTIQUE',
    });
    expect(res.ok).toBe(false);
    expect(res.configured).toBe(false);
  });
});
