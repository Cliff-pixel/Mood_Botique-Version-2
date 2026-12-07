import { useCallback, useEffect, useMemo, useState } from 'react';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Footer } from './components/Footer.tsx';
import { Navbar } from './components/Navbar.tsx';
import { QuickViewModal } from './components/QuickViewModal.tsx';
import {
  api,
  computeCategoriesFromProducts,
  DELIVERY_FEE_NAIROBI_KES,
  getPublicWhatsAppNumber,
} from './lib/api.ts';
import { updatePageSeo } from './lib/seo.ts';
import { AboutPage, ContactPage } from './pages/AboutContactPages.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import type { CartItem, Product } from './shared/types.ts';

const CART_STORAGE_KEY = 'mood_boutique_bag_v1';

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(true);
  const supabaseConfigured = api.isConfigured();
  const whatsappNumber = getPublicWhatsAppNumber();

  const [cart, setCart] = useState<CartItem[]>(loadCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState('');

  const categories = useMemo(() => computeCategoriesFromProducts(products), [products]);

  const refreshStorefront = useCallback(async () => {
    if (!supabaseConfigured) {
      setProducts([]);
      setLoadingCatalog(false);
      return;
    }
    try {
      const items = await api.getPublishedProducts();
      setProducts(items);
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingCatalog(false);
    }
  }, [supabaseConfigured]);

  useEffect(() => {
    void refreshStorefront();
    if (!supabaseConfigured) return;
    const unsubscribe = api.subscribeToCatalogChanges(() => {
      void refreshStorefront();
    });
    return unsubscribe;
  }, [refreshStorefront, supabaseConfigured]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota
    }
  }, [cart]);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (pathname.startsWith('/product/')) return;
    if (pathname === '/new-arrivals') {
      updatePageSeo({
        title: 'Just Dropped — New Arrivals | MOOD BOUTIQUE',
        description: 'Shop the latest street-inspired fashion arrivals at MOOD BOUTIQUE.',
        path: '/new-arrivals',
      });
    } else if (pathname === '/shop' || pathname === '/collections') {
      updatePageSeo({
        title: 'Shop Collection | MOOD BOUTIQUE',
        description: 'Browse hoodies, cargos, boxy tees, and urban essentials in KES.',
        path: pathname,
      });
    } else if (pathname === '/about') {
      updatePageSeo({
        title: 'About Us | MOOD BOUTIQUE',
        description: 'More than fashion. It is a mood. Discover the MOOD BOUTIQUE story.',
        path: '/about',
      });
    } else if (pathname === '/contact') {
      updatePageSeo({
        title: 'Contact & Shipping | MOOD BOUTIQUE',
        description: 'WhatsApp concierge, Nairobi delivery info, and size exchange policy.',
        path: '/contact',
      });
    } else {
      updatePageSeo({
        title: 'MOOD BOUTIQUE — Wear The Mood | Contemporary Street Fashion',
        description:
          'Discover street-inspired fashion made for your everyday statement. Shop MOOD BOUTIQUE drops priced in KES.',
        path: '/',
      });
    }
  }, [pathname]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const addToCart = (product: Product, size: string, color: string, qty: number) => {
    if (product.stockQty <= 0) return;
    const primaryImg =
      product.images.find((i) => i.isPrimary)?.url || product.images[0]?.url || '';

    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.size === size && i.color === color
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(product.stockQty, next[idx].quantity + qty),
          maxStock: product.stockQty,
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          priceKes: product.priceKes,
          imageUrl: primaryImg,
          size,
          color,
          quantity: Math.min(product.stockQty, qty),
          maxStock: product.stockQty,
        },
      ];
    });
    setCartOpen(true);
    showToast(`Added ${product.name} to bag`);
  };

  const quickAdd = (product: Product) => {
    addToCart(
      product,
      product.sizes[0] || 'One Size',
      product.colors[0] || 'Standard',
      1
    );
  };

  const updateCartQty = (index: number, delta: number) => {
    setCart((prev) => {
      const next = [...prev];
      const item = next[index];
      if (!item) return prev;
      const updated = item.quantity + delta;
      if (updated <= 0) {
        next.splice(index, 1);
      } else {
        next[index] = { ...item, quantity: Math.min(item.maxStock, updated) };
      }
      return next;
    });
  };

  const removeCartItem = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const clearCartAfterOrder = () => {
    setCart([]);
    void refreshStorefront();
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const renderPage = () => {
    if (pathname.startsWith('/product/')) {
      const slug = decodeURIComponent(pathname.replace('/product/', '').split('/')[0] || '');
      return (
        <ProductDetailPage
          slug={slug}
          whatsappNumber={whatsappNumber}
          onNavigate={navigate}
          onAddToCart={addToCart}
          onQuickView={setQuickViewProduct}
          onQuickAdd={quickAdd}
        />
      );
    }

    if (pathname === '/shop') {
      return (
        <ShopPage
          mode="shop"
          products={products}
          categories={categories}
          onNavigate={navigate}
          onQuickView={setQuickViewProduct}
          onQuickAdd={quickAdd}
        />
      );
    }

    if (pathname === '/new-arrivals') {
      return (
        <ShopPage
          mode="new-arrivals"
          products={products}
          categories={categories}
          onNavigate={navigate}
          onQuickView={setQuickViewProduct}
          onQuickAdd={quickAdd}
        />
      );
    }

    if (pathname === '/collections') {
      return (
        <ShopPage
          mode="collections"
          products={products}
          categories={categories}
          onNavigate={navigate}
          onQuickView={setQuickViewProduct}
          onQuickAdd={quickAdd}
        />
      );
    }

    if (pathname === '/about') {
      return <AboutPage onNavigate={navigate} />;
    }

    if (pathname === '/contact') {
      return <ContactPage whatsappNumber={whatsappNumber} />;
    }

    if (pathname === '/checkout') {
      return (
        <CheckoutPage
          items={cart}
          deliveryFeeKes={DELIVERY_FEE_NAIROBI_KES}
          whatsappNumber={whatsappNumber}
          onOrderCreated={clearCartAfterOrder}
          onNavigate={navigate}
        />
      );
    }

    if (pathname === '/admin') {
      return <AdminPage onCatalogMutated={refreshStorefront} />;
    }

    return (
      <HomePage
        supabaseConfigured={supabaseConfigured}
        loading={loadingCatalog}
        products={products}
        categories={categories}
        onNavigate={navigate}
        onQuickView={setQuickViewProduct}
        onQuickAdd={quickAdd}
      />
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#0B0B0D]">
      <Navbar
        currentPath={pathname}
        cartCount={cartCount}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">{renderPage()}</main>

      <Footer whatsappNumber={whatsappNumber} onNavigate={navigate} />

      <CartDrawer
        open={cartOpen}
        items={cart}
        deliveryFeeKes={DELIVERY_FEE_NAIROBI_KES}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onCheckout={() => {
          setCartOpen(false);
          navigate('/checkout');
        }}
      />

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={addToCart}
        onViewFullProduct={(slug) => navigate(`/product/${slug}`)}
      />

      {toast && (
        <div className="fixed right-4 bottom-4 z-50 bg-[#0B0B0D] px-5 py-3 text-xs font-semibold tracking-[0.14em] text-[#FAF8F5] uppercase shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
