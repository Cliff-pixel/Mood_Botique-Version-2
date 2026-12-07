export type MainCategory =
  | 'Streetwear'
  | 'Tops'
  | 'Bottoms'
  | 'Dresses'
  | 'Shoes'
  | 'Accessories';

export const MAIN_CATEGORIES: MainCategory[] = [
  'Streetwear',
  'Tops',
  'Bottoms',
  'Dresses',
  'Shoes',
  'Accessories',
];

export const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One Size'] as const;

export type OrderStatus =
  | 'pending_whatsapp'
  | 'awaiting_mpesa'
  | 'pending_delivery_payment'
  | 'paid'
  | 'processing'
  | 'dispatched'
  | 'fulfilled'
  | 'cancelled';

export const ORDER_STATUSES: OrderStatus[] = [
  'pending_whatsapp',
  'awaiting_mpesa',
  'pending_delivery_payment',
  'paid',
  'processing',
  'dispatched',
  'fulfilled',
  'cancelled',
];

export type PaymentMethod = 'whatsapp' | 'mpesa_stk' | 'pay_on_delivery';

export interface ProductImage {
  id: string;
  productId: string;
  storagePath: string;
  url: string;
  alt: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface Product {
  id: string;
  slug: string;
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
  popularityScore: number;
  images: ProductImage[];
  createdAt: string;
  updatedAt: string;
}

export interface CategorySummary {
  name: string;
  slug: string;
  count: number;
  coverImage: string;
  filterType: 'category' | 'new_arrival' | 'best_seller';
}

export interface OrderItem {
  id: string;
  productId: string | null;
  productName: string;
  productSlug: string;
  imageUrl: string;
  size: string;
  color: string;
  quantity: number;
  unitPriceKes: number;
  lineTotalKes: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  deliveryLocation: string;
  deliveryNotes: string | null;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  subtotalKes: number;
  deliveryFeeKes: number;
  totalKes: number;
  whatsappMessage: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderConfirmation {
  id: string;
  order_number: string;
  status: OrderStatus;
  subtotal_kes: number;
  delivery_fee_kes: number;
  total_kes: number;
  whatsapp_message: string;
  created_at: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  priceKes: number;
  imageUrl: string;
  size: string;
  color: string;
  quantity: number;
  maxStock: number;
}
