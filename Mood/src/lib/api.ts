import {
  MAIN_CATEGORIES,
  type CategorySummary,
  type MainCategory,
  type Order,
  type OrderConfirmation,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type ProductImage,
} from '../shared/types.ts';
import { isSupabaseConfigured, supabase } from './supabase.ts';

const STORAGE_BUCKET = 'product-images';
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

interface DbProductImageRow {
  id: string;
  product_id: string;
  storage_path: string;
  url: string;
  alt: string;
  is_primary: boolean;
  sort_order: number;
}

interface DbProductRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  price_kes: number;
  category: string;
  sizes: string[];
  colors: string[];
  stock_qty: number;
  is_published: boolean;
  is_featured: boolean;
  is_new_arrival: boolean;
  is_best_seller: boolean;
  popularity_score: number;
  created_at: string;
  updated_at: string;
  product_images?: DbProductImageRow[];
}

interface DbOrderItemRow {
  id: string;
  product_id: string | null;
  product_name: string;
  product_slug: string;
  image_url: string;
  size: string;
  color: string;
  quantity: number;
  unit_price_kes: number;
  line_total_kes: number;
}

interface DbOrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  delivery_location: string;
  delivery_notes: string | null;
  payment_method: PaymentMethod;
  status: OrderStatus;
  subtotal_kes: number;
  delivery_fee_kes: number;
  total_kes: number;
  whatsapp_message: string;
  created_at: string;
  updated_at: string;
  order_items?: DbOrderItemRow[];
}

function requireSupabase() {
  if (!supabase || !isSupabaseConfigured()) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.'
    );
  }
  return supabase;
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'mood-piece';
}

function mapProduct(row: DbProductRow): Product {
  const images: ProductImage[] = (row.product_images || [])
    .slice()
    .sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    })
    .map((img) => ({
      id: img.id,
      productId: img.product_id,
      storagePath: img.storage_path,
      url: img.url,
      alt: img.alt,
      isPrimary: Boolean(img.is_primary),
      sortOrder: Number(img.sort_order),
    }));

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    priceKes: Number(row.price_kes),
    category: (MAIN_CATEGORIES.includes(row.category as MainCategory)
      ? row.category
      : 'Streetwear') as MainCategory,
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    colors: Array.isArray(row.colors) ? row.colors : [],
    stockQty: Number(row.stock_qty),
    isPublished: Boolean(row.is_published),
    isFeatured: Boolean(row.is_featured),
    isNewArrival: Boolean(row.is_new_arrival),
    isBestSeller: Boolean(row.is_best_seller),
    popularityScore: Number(row.popularity_score || 0),
    images,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapOrder(row: DbOrderRow): Order {
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerEmail: row.customer_email,
    deliveryLocation: row.delivery_location,
    deliveryNotes: row.delivery_notes,
    paymentMethod: row.payment_method,
    status: row.status,
    subtotalKes: Number(row.subtotal_kes),
    deliveryFeeKes: Number(row.delivery_fee_kes),
    totalKes: Number(row.total_kes),
    whatsappMessage: row.whatsapp_message,
    items: (row.order_items || []).map((i) => ({
      id: i.id,
      productId: i.product_id,
      productName: i.product_name,
      productSlug: i.product_slug,
      imageUrl: i.image_url,
      size: i.size,
      color: i.color,
      quantity: Number(i.quantity),
      unitPriceKes: Number(i.unit_price_kes),
      lineTotalKes: Number(i.line_total_kes),
    })),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function computeCategoriesFromProducts(products: Product[]): CategorySummary[] {
  const summaries: CategorySummary[] = [];

  const newArrivals = products.filter((p) => p.isNewArrival);
  if (newArrivals.length > 0) {
    summaries.push({
      name: 'New Arrivals',
      slug: 'new-arrivals',
      count: newArrivals.length,
      coverImage: newArrivals[0].images[0]?.url || '',
      filterType: 'new_arrival',
    });
  }

  for (const cat of MAIN_CATEGORIES) {
    const matching = products.filter((p) => p.category === cat);
    if (matching.length > 0) {
      summaries.push({
        name: cat,
        slug: slugify(cat),
        count: matching.length,
        coverImage: matching[0].images[0]?.url || '',
        filterType: 'category',
      });
    }
  }

  const bestSellers = products.filter((p) => p.isBestSeller);
  if (bestSellers.length > 0) {
    summaries.push({
      name: 'Best Sellers',
      slug: 'best-sellers',
      count: bestSellers.length,
      coverImage: bestSellers[0].images[0]?.url || '',
      filterType: 'best_seller',
    });
  }

  return summaries;
}

export function getPublicWhatsAppNumber(): string {
  return (import.meta.env.VITE_WHATSAPP_ORDER_NUMBER || '254700000000').replace(/\D/g, '');
}

export const DELIVERY_FEE_NAIROBI_KES = 350;

export const api = {
  isConfigured(): boolean {
    return isSupabaseConfigured();
  },

  async getPublishedProducts(search?: string): Promise<Product[]> {
    if (!isSupabaseConfigured() || !supabase) return [];

    let query = supabase
      .from('products')
      .select('*, product_images(*)')
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (search && search.trim()) {
      const term = search.trim().replace(/[%_]/g, '');
      query = query.or(`name.ilike.%${term}%,description.ilike.%${term}%,category.ilike.%${term}%`);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return ((data as DbProductRow[]) || []).map(mapProduct);
  },

  async getProductBySlug(slug: string): Promise<{ product: Product; related: Product[] }> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('products')
      .select('*, product_images(*)')
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) throw new Error('Product not found.');

    const product = mapProduct(data as DbProductRow);

    const { data: relatedRows } = await sb
      .from('products')
      .select('*, product_images(*)')
      .eq('is_published', true)
      .neq('id', product.id)
      .order('popularity_score', { ascending: false })
      .limit(4);

    return {
      product,
      related: ((relatedRows as DbProductRow[]) || []).map(mapProduct),
    };
  },

  subscribeToCatalogChanges(onUpdate: () => void): () => void {
    if (!supabase) return () => {};
    const sb = supabase;
    const channel = sb
      .channel('mood-boutique-live-catalog')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        () => onUpdate()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'product_images' },
        () => onUpdate()
      )
      .subscribe();

    return () => {
      void sb.removeChannel(channel);
    };
  },

  async placeOrder(payload: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    deliveryLocation: string;
    deliveryNotes?: string;
    paymentMethod: PaymentMethod;
    items: Array<{ productId: string; size: string; color: string; quantity: number }>;
  }): Promise<OrderConfirmation> {
    const sb = requireSupabase();

    const { data, error } = await sb.rpc('place_mood_order', {
      p_customer_name: payload.customerName,
      p_customer_phone: payload.customerPhone,
      p_customer_email: payload.customerEmail || '',
      p_delivery_location: payload.deliveryLocation,
      p_delivery_notes: payload.deliveryNotes || '',
      p_payment_method: payload.paymentMethod,
      p_items: payload.items.map((i) => ({
        product_id: i.productId,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
      })),
    });

    if (error) throw new Error(error.message);
    return data as OrderConfirmation;
  },

  // ================= ADMIN AUTH (Email + Password, NO public signup) =================

  async getAdminSession(): Promise<{
    authenticated: boolean;
    email: string | null;
    unauthorized: boolean;
  }> {
    if (!supabase) {
      return { authenticated: false, email: null, unauthorized: false };
    }
    const { data } = await supabase.auth.getSession();
    const session = data.session;
    if (!session?.user) {
      return { authenticated: false, email: null, unauthorized: false };
    }

    const { data: adminRow, error } = await supabase
      .from('admin_users')
      .select('user_id, email')
      .eq('user_id', session.user.id)
      .maybeSingle();

    if (error || !adminRow) {
      await supabase.auth.signOut();
      return {
        authenticated: false,
        email: session.user.email || null,
        unauthorized: true,
      };
    }

    return {
      authenticated: true,
      email: adminRow.email,
      unauthorized: false,
    };
  },

  async signInAdmin(email: string, password: string): Promise<{ email: string }> {
    const sb = requireSupabase();
    const { data, error } = await sb.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Authentication failed.');

    const { data: adminRow, error: adminErr } = await sb
      .from('admin_users')
      .select('user_id, email')
      .eq('user_id', data.user.id)
      .maybeSingle();

    if (adminErr || !adminRow) {
      await sb.auth.signOut();
      throw new Error(
        'Access denied: this account does not have MOOD BOUTIQUE store owner privileges.'
      );
    }

    return { email: adminRow.email };
  },

  async signOutAdmin(): Promise<void> {
    if (!supabase) return;
    await supabase.auth.signOut();
  },

  // ================= ADMIN PRODUCTS & SUPABASE STORAGE =================

  async getAdminProducts(): Promise<Product[]> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('products')
      .select('*, product_images(*)')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return ((data as DbProductRow[]) || []).map(mapProduct);
  },

  async createProduct(payload: {
    name: string;
    description: string;
    priceKes: number;
    category: MainCategory;
    sizes: string[];
    colors: string[];
    stockQty: number;
    isPublished: boolean;
    isFeatured: boolean;
    isNewArrival: boolean;
    isBestSeller: boolean;
  }): Promise<Product> {
    const sb = requireSupabase();
    const cleanName = payload.name.trim();
    if (cleanName.length < 2) throw new Error('Product name must be at least 2 characters.');
    if (!Number.isFinite(payload.priceKes) || payload.priceKes <= 0) {
      throw new Error('Price in KES must be greater than 0.');
    }

    const baseSlug = slugify(cleanName);
    const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

    const { data, error } = await sb
      .from('products')
      .insert({
        slug: uniqueSlug,
        name: cleanName,
        description: payload.description.trim(),
        price_kes: Math.round(payload.priceKes),
        category: payload.category,
        sizes: payload.sizes.length > 0 ? payload.sizes : ['One Size'],
        colors: payload.colors.length > 0 ? payload.colors : ['Black'],
        stock_qty: Math.max(0, Math.round(payload.stockQty)),
        is_published: payload.isPublished,
        is_featured: payload.isFeatured,
        is_new_arrival: payload.isNewArrival,
        is_best_seller: payload.isBestSeller,
      })
      .select('*, product_images(*)')
      .single();

    if (error) throw new Error(error.message);
    return mapProduct(data as DbProductRow);
  },

  async updateProduct(
    id: string,
    payload: Partial<{
      name: string;
      description: string;
      priceKes: number;
      category: MainCategory;
      sizes: string[];
      colors: string[];
      stockQty: number;
      isPublished: boolean;
      isFeatured: boolean;
      isNewArrival: boolean;
      isBestSeller: boolean;
    }>
  ): Promise<Product> {
    const sb = requireSupabase();
    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (payload.name !== undefined) updateData.name = payload.name.trim();
    if (payload.description !== undefined) updateData.description = payload.description.trim();
    if (payload.priceKes !== undefined) updateData.price_kes = Math.round(payload.priceKes);
    if (payload.category !== undefined) updateData.category = payload.category;
    if (payload.sizes !== undefined) updateData.sizes = payload.sizes;
    if (payload.colors !== undefined) updateData.colors = payload.colors;
    if (payload.stockQty !== undefined) updateData.stock_qty = Math.max(0, Math.round(payload.stockQty));
    if (payload.isPublished !== undefined) updateData.is_published = payload.isPublished;
    if (payload.isFeatured !== undefined) updateData.is_featured = payload.isFeatured;
    if (payload.isNewArrival !== undefined) updateData.is_new_arrival = payload.isNewArrival;
    if (payload.isBestSeller !== undefined) updateData.is_best_seller = payload.isBestSeller;

    const { data, error } = await sb
      .from('products')
      .update(updateData)
      .eq('id', id)
      .select('*, product_images(*)')
      .single();

    if (error) throw new Error(error.message);
    return mapProduct(data as DbProductRow);
  },

  async deleteProduct(product: Product): Promise<void> {
    const sb = requireSupabase();
    const storagePaths = product.images.map((i) => i.storagePath).filter(Boolean);
    if (storagePaths.length > 0) {
      await sb.storage.from(STORAGE_BUCKET).remove(storagePaths);
    }
    const { error } = await sb.from('products').delete().eq('id', product.id);
    if (error) throw new Error(error.message);
  },

  async uploadProductImages(
    productId: string,
    productName: string,
    files: File[],
    existingImages: ProductImage[],
    replaceImage?: ProductImage
  ): Promise<void> {
    const sb = requireSupabase();
    if (files.length === 0) return;

    for (const file of files) {
      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        throw new Error(`Unsupported file "${file.name}". Use JPEG, PNG, or WebP.`);
      }
      if (file.size > MAX_IMAGE_BYTES) {
        throw new Error(`File "${file.name}" exceeds the 5 MB limit.`);
      }
    }

    if (replaceImage) {
      const file = files[0];
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const newPath = `products/${productId}/${crypto.randomUUID()}.${ext}`;

      const { error: upErr } = await sb.storage
        .from(STORAGE_BUCKET)
        .upload(newPath, file, { contentType: file.type, upsert: false });
      if (upErr) throw new Error(upErr.message);

      const { data: pubData } = sb.storage.from(STORAGE_BUCKET).getPublicUrl(newPath);

      const { error: dbErr } = await sb
        .from('product_images')
        .update({ storage_path: newPath, url: pubData.publicUrl })
        .eq('id', replaceImage.id);
      if (dbErr) throw new Error(dbErr.message);

      if (replaceImage.storagePath) {
        await sb.storage.from(STORAGE_BUCKET).remove([replaceImage.storagePath]);
      }
      return;
    }

    const hasPrimary = existingImages.some((i) => i.isPrimary);
    const startOrder = existingImages.length;

    const rowsToInsert: Array<{
      product_id: string;
      storage_path: string;
      url: string;
      alt: string;
      is_primary: boolean;
      sort_order: number;
    }> = [];

    for (let idx = 0; idx < files.length; idx += 1) {
      const file = files[idx];
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const storagePath = `products/${productId}/${crypto.randomUUID()}.${ext}`;

      const { error: upErr } = await sb.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, file, { contentType: file.type, upsert: false });
      if (upErr) throw new Error(upErr.message);

      const { data: pubData } = sb.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);
      rowsToInsert.push({
        product_id: productId,
        storage_path: storagePath,
        url: pubData.publicUrl,
        alt: `${productName} photo ${startOrder + idx + 1}`,
        is_primary: !hasPrimary && idx === 0,
        sort_order: startOrder + idx,
      });
    }

    const { error: insertErr } = await sb.from('product_images').insert(rowsToInsert);
    if (insertErr) throw new Error(insertErr.message);
  },

  async setPrimaryImage(productId: string, imageId: string): Promise<void> {
    const sb = requireSupabase();
    const { error: clearErr } = await sb
      .from('product_images')
      .update({ is_primary: false })
      .eq('product_id', productId);
    if (clearErr) throw new Error(clearErr.message);

    const { error: setErr } = await sb
      .from('product_images')
      .update({ is_primary: true })
      .eq('id', imageId)
      .eq('product_id', productId);
    if (setErr) throw new Error(setErr.message);
  },

  async deleteProductImage(
    productId: string,
    image: ProductImage,
    remainingImages: ProductImage[]
  ): Promise<void> {
    const sb = requireSupabase();
    if (image.storagePath) {
      await sb.storage.from(STORAGE_BUCKET).remove([image.storagePath]);
    }
    const { error } = await sb.from('product_images').delete().eq('id', image.id);
    if (error) throw new Error(error.message);

    if (image.isPrimary) {
      const next = remainingImages.find((i) => i.id !== image.id);
      if (next) {
        await sb
          .from('product_images')
          .update({ is_primary: true })
          .eq('id', next.id)
          .eq('product_id', productId);
      }
    }
  },

  // ================= ADMIN ORDERS =================

  async getAdminOrders(): Promise<Order[]> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return ((data as DbOrderRow[]) || []).map(mapOrder);
  },

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
    const sb = requireSupabase();
    const { error } = await sb
      .from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId);
    if (error) throw new Error(error.message);
  },
};
