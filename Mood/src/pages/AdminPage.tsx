import {
  AlertCircle,
  Check,
  CheckCircle2,
  Database,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { api } from '../lib/api.ts';
import { formatDateShort, formatKes, formatOrderStatus } from '../lib/format.ts';
import {
  MAIN_CATEGORIES,
  ORDER_STATUSES,
  STANDARD_SIZES,
  type MainCategory,
  type Order,
  type OrderStatus,
  type Product,
  type ProductImage,
} from '../shared/types.ts';

interface AdminPageProps {
  onCatalogMutated: () => void;
}

export function AdminPage({ onCatalogMutated }: AdminPageProps) {
  const configured = api.isConfigured();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'orders'>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Product Form State (Create or Edit)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priceKes, setPriceKes] = useState('4500');
  const [category, setCategory] = useState<MainCategory>('Streetwear');
  const [sizes, setSizes] = useState<string[]>(['S', 'M', 'L', 'XL']);
  const [colorsInput, setColorsInput] = useState('Black, Warm Cream');
  const [stockQty, setStockQty] = useState('10');
  const [isPublished, setIsPublished] = useState(true);
  const [isFeatured, setIsFeatured] = useState(true);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [savingProduct, setSavingProduct] = useState(false);

  const loadAdminData = useCallback(async () => {
    try {
      const [prodList, orderList] = await Promise.all([
        api.getAdminProducts(),
        api.getAdminOrders(),
      ]);
      setProducts(prodList);
      setOrders(orderList);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load admin records.');
    }
  }, []);

  const checkSession = useCallback(async () => {
    if (!configured) {
      setCheckingAuth(false);
      return;
    }
    setCheckingAuth(true);
    try {
      const session = await api.getAdminSession();
      setAuthenticated(session.authenticated);
      setAdminEmail(session.email);
      if (session.unauthorized) {
        setAuthError(
          'Access denied: this account does not have MOOD BOUTIQUE store owner privileges.'
        );
      }
      if (session.authenticated) {
        await loadAdminData();
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not verify session.');
    } finally {
      setCheckingAuth(false);
    }
  }, [configured, loadAdminData]);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  const metrics = useMemo(() => {
    const totalProducts = products.length;
    const activeProducts = products.filter((p) => p.isPublished).length;
    const outOfStockProducts = products.filter((p) => p.stockQty <= 0).length;
    const totalOrders = orders.length;
    const pendingOrders = orders.filter((o) =>
      ['pending_whatsapp', 'awaiting_mpesa', 'pending_delivery_payment', 'processing'].includes(
        o.status
      )
    ).length;
    return {
      totalProducts,
      activeProducts,
      outOfStockProducts,
      totalOrders,
      pendingOrders,
    };
  }, [products, orders]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setSigningIn(true);
    try {
      const { email } = await api.signInAdmin(emailInput, passwordInput);
      setAuthenticated(true);
      setAdminEmail(email);
      setPasswordInput('');
      await loadAdminData();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await api.signOutAdmin();
    setAuthenticated(false);
    setAdminEmail(null);
    setProducts([]);
    setOrders([]);
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setPriceKes('4500');
    setCategory('Streetwear');
    setSizes(['S', 'M', 'L', 'XL']);
    setColorsInput('Black, Warm Cream');
    setStockQty('10');
    setIsPublished(true);
    setIsFeatured(true);
    setIsNewArrival(true);
    setIsBestSeller(false);
    setPendingFiles([]);
  };

  const startEditProduct = (p: Product) => {
    setActiveTab('products');
    setEditingId(p.id);
    setName(p.name);
    setDescription(p.description);
    setPriceKes(String(p.priceKes));
    setCategory(p.category);
    setSizes(p.sizes);
    setColorsInput(p.colors.join(', '));
    setStockQty(String(p.stockQty));
    setIsPublished(p.isPublished);
    setIsFeatured(p.isFeatured);
    setIsNewArrival(p.isNewArrival);
    setIsBestSeller(p.isBestSeller);
    setPendingFiles([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleSize = (s: string) => {
    setSizes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const handleProductSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFeedback('');
    setSavingProduct(true);

    try {
      const colors = colorsInput
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      const payload = {
        name,
        description,
        priceKes: Number(priceKes),
        category,
        sizes: sizes.length > 0 ? sizes : ['One Size'],
        colors: colors.length > 0 ? colors : ['Black'],
        stockQty: Number(stockQty),
        isPublished,
        isFeatured,
        isNewArrival,
        isBestSeller,
      };

      let savedProduct: Product;
      if (editingId) {
        savedProduct = await api.updateProduct(editingId, payload);
      } else {
        savedProduct = await api.createProduct(payload);
      }

      if (pendingFiles.length > 0) {
        await api.uploadProductImages(
          savedProduct.id,
          savedProduct.name,
          pendingFiles,
          savedProduct.images
        );
      }

      setFeedback(
        editingId
          ? `Updated "${savedProduct.name}" in Supabase.`
          : `Created "${savedProduct.name}" in Supabase.`
      );
      resetForm();
      await loadAdminData();
      onCatalogMutated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleTogglePublish = async (product: Product) => {
    setErrorMsg('');
    try {
      await api.updateProduct(product.id, { isPublished: !product.isPublished });
      setFeedback(
        !product.isPublished
          ? `"${product.name}" is now published on the live storefront.`
          : `"${product.name}" has been unpublished.`
      );
      await loadAdminData();
      onCatalogMutated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not change publish status.');
    }
  };

  const handleUploadMoreImages = async (product: Product, fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg('');
    try {
      await api.uploadProductImages(
        product.id,
        product.name,
        Array.from(fileList),
        product.images
      );
      setFeedback('Product photographs uploaded to Supabase Storage.');
      await loadAdminData();
      onCatalogMutated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image upload failed.');
    }
  };

  const handleReplaceImage = async (
    product: Product,
    image: ProductImage,
    fileList: FileList | null
  ) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg('');
    try {
      await api.uploadProductImages(
        product.id,
        product.name,
        [fileList[0]],
        product.images,
        image
      );
      setFeedback('Product photograph replaced.');
      await loadAdminData();
      onCatalogMutated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not replace image.');
    }
  };

  const handleSetPrimary = async (productId: string, imageId: string) => {
    setErrorMsg('');
    try {
      await api.setPrimaryImage(productId, imageId);
      setFeedback('Primary product image updated.');
      await loadAdminData();
      onCatalogMutated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update main image.');
    }
  };

  const handleDeleteImage = async (product: Product, image: ProductImage) => {
    setErrorMsg('');
    try {
      await api.deleteProductImage(product.id, image, product.images);
      setFeedback('Image deleted from Supabase Storage.');
      await loadAdminData();
      onCatalogMutated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete image.');
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    setErrorMsg('');
    try {
      await api.deleteProduct(product);
      setFeedback(`Deleted "${product.name}".`);
      if (editingId === product.id) resetForm();
      await loadAdminData();
      onCatalogMutated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  const handleOrderStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setErrorMsg('');
    try {
      await api.updateOrderStatus(orderId, nextStatus);
      setFeedback(`Order status updated to ${formatOrderStatus(nextStatus)}.`);
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update order status.');
    }
  };

  if (!configured) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="border border-[#E4DFD6] bg-[#FAF8F5] p-6 sm:p-10">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#8B6F4E] uppercase">
            <Database className="h-4 w-4" /> Supabase Configuration Required
          </div>
          <h1 className="font-display mt-2 text-3xl font-bold uppercase">
            Connect Supabase to Activate /admin
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#646368]">
            This storefront uses Supabase PostgreSQL, Storage, Auth, and Row Level Security for real-time product, photo, and order persistence. Add these environment variables before logging in:
          </p>

          <div className="mt-6 border border-[#E4DFD6] bg-[#F3EFEA] p-4 font-mono-num text-xs leading-relaxed">
            <p>VITE_SUPABASE_URL=https://your-project-id.supabase.co</p>
            <p>VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key</p>
            <p>VITE_WHATSAPP_ORDER_NUMBER=2547XXXXXXXX</p>
          </div>

          <ol className="mt-6 list-decimal space-y-2 pl-5 text-sm text-[#646368]">
            <li>Create a Supabase project and run <code className="bg-[#F3EFEA] px-1.5 py-0.5 text-[#0B0B0D]">supabase/schema.sql</code> in the SQL Editor.</li>
            <li>Create the store owner account under <strong>Authentication → Users</strong> and insert its UUID into <code className="bg-[#F3EFEA] px-1.5 py-0.5 text-[#0B0B0D]">public.admin_users</code>.</li>
            <li>Add <code className="bg-[#F3EFEA] px-1.5 py-0.5 text-[#0B0B0D]">VITE_SUPABASE_URL</code> and <code className="bg-[#F3EFEA] px-1.5 py-0.5 text-[#0B0B0D]">VITE_SUPABASE_ANON_KEY</code> to your environment or Netlify Site Settings, then redeploy/restart.</li>
          </ol>
        </div>
      </div>
    );
  }

  if (checkingAuth) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center text-xs tracking-[0.18em] text-[#646368] uppercase">
        Verifying Store Owner Session...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:py-24">
        <div className="border border-[#E4DFD6] bg-[#FAF8F5] p-8">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#8B6F4E] uppercase">
            <Lock className="h-3.5 w-3.5" /> Store Owner Access Only
          </div>
          <h1 className="font-display mt-2 text-3xl font-bold tracking-wide uppercase">
            Admin Sign In
          </h1>
          <p className="mt-2 text-sm text-[#646368]">
            Sign in with your authorized MOOD BOUTIQUE administrator email and password. Public registration is disabled.
          </p>

          {authError && (
            <div className="mt-4 flex items-start gap-2 border border-[#9A3412] bg-[#F3EFEA] p-3 text-xs text-[#9A3412]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                Administrator Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="owner@moodboutique.com"
                className="mt-1.5 h-11 w-full border border-[#E4DFD6] bg-white px-3 text-sm focus:border-[#0B0B0D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter password"
                className="mt-1.5 h-11 w-full border border-[#E4DFD6] bg-white px-3 text-sm focus:border-[#0B0B0D] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="flex h-12 w-full items-center justify-center bg-[#0B0B0D] text-xs font-semibold tracking-[0.16em] text-[#FAF8F5] uppercase hover:bg-[#1C1C20] disabled:opacity-50"
            >
              {signingIn ? 'Signing In...' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E4DFD6] pb-6 lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#8B6F4E] uppercase">
            Supabase Live Storefront · {adminEmail}
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-wide uppercase">
            MOOD BOUTIQUE ADMIN
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`inline-flex h-11 items-center gap-2 border px-4 text-xs font-semibold tracking-[0.14em] uppercase ${
              activeTab === 'overview'
                ? 'border-[#0B0B0D] bg-[#0B0B0D] text-[#FAF8F5]'
                : 'border-[#E4DFD6] text-[#0B0B0D]'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" /> Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`inline-flex h-11 items-center gap-2 border px-4 text-xs font-semibold tracking-[0.14em] uppercase ${
              activeTab === 'products'
                ? 'border-[#0B0B0D] bg-[#0B0B0D] text-[#FAF8F5]'
                : 'border-[#E4DFD6] text-[#0B0B0D]'
            }`}
          >
            <ShoppingBag className="h-4 w-4" /> Products ({metrics.totalProducts})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`inline-flex h-11 items-center gap-2 border px-4 text-xs font-semibold tracking-[0.14em] uppercase ${
              activeTab === 'orders'
                ? 'border-[#0B0B0D] bg-[#0B0B0D] text-[#FAF8F5]'
                : 'border-[#E4DFD6] text-[#0B0B0D]'
            }`}
          >
            <Package className="h-4 w-4" /> Orders ({metrics.totalOrders})
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-11 items-center gap-2 border border-[#E4DFD6] px-4 text-xs font-semibold tracking-[0.14em] text-[#646368] uppercase hover:border-[#0B0B0D] hover:text-[#0B0B0D]"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </div>

      {feedback && (
        <div className="mt-6 flex items-center gap-2 border border-[#0B0B0D] bg-[#F3EFEA] p-3 text-xs font-medium text-[#0B0B0D]">
          <Check className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mt-6 flex items-center gap-2 border border-[#9A3412] bg-[#F3EFEA] p-3 text-xs text-[#9A3412]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="mt-8 space-y-10">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <div className="border border-[#E4DFD6] bg-white p-5">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#646368] uppercase">
                Total Products
              </p>
              <p className="font-mono-num mt-2 text-3xl font-bold tabular-nums">
                {metrics.totalProducts}
              </p>
            </div>
            <div className="border border-[#E4DFD6] bg-white p-5">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#646368] uppercase">
                Active (Published)
              </p>
              <p className="font-mono-num mt-2 text-3xl font-bold tabular-nums">
                {metrics.activeProducts}
              </p>
            </div>
            <div className="border border-[#E4DFD6] bg-white p-5">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#646368] uppercase">
                Out of Stock
              </p>
              <p className="font-mono-num mt-2 text-3xl font-bold text-[#9A3412] tabular-nums">
                {metrics.outOfStockProducts}
              </p>
            </div>
            <div className="border border-[#E4DFD6] bg-white p-5">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#646368] uppercase">
                Total Orders
              </p>
              <p className="font-mono-num mt-2 text-3xl font-bold tabular-nums">
                {metrics.totalOrders}
              </p>
            </div>
            <div className="border border-[#E4DFD6] bg-white p-5">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#646368] uppercase">
                Pending Orders
              </p>
              <p className="font-mono-num mt-2 text-3xl font-bold text-[#8B6F4E] tabular-nums">
                {metrics.pendingOrders}
              </p>
            </div>
          </div>

          <div className="border border-[#E4DFD6] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E4DFD6] pb-4">
              <h2 className="font-display text-xl font-bold uppercase">Recent Orders</h2>
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className="text-xs font-semibold tracking-[0.14em] uppercase underline underline-offset-4"
              >
                Manage All Orders
              </button>
            </div>

            {orders.length === 0 ? (
              <p className="py-8 text-sm text-[#646368]">No customer orders recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#E4DFD6]">
                {orders.slice(0, 5).map((o) => (
                  <div
                    key={o.id}
                    className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-mono-num text-sm font-bold">
                        {o.orderNumber} · {formatOrderStatus(o.status)}
                      </p>
                      <p className="text-xs text-[#646368]">
                        {o.customerName} ({o.customerPhone}) · {o.deliveryLocation}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-mono-num text-sm font-semibold tabular-nums">
                        {formatKes(o.totalKes)}
                      </span>
                      {o.status !== 'fulfilled' && (
                        <button
                          type="button"
                          onClick={() => handleOrderStatusChange(o.id, 'fulfilled')}
                          className="h-9 bg-[#0B0B0D] px-3 text-[11px] font-semibold tracking-[0.12em] text-[#FAF8F5] uppercase"
                        >
                          Mark Fulfilled
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRODUCTS TAB */}
      {activeTab === 'products' && (
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <form
              onSubmit={handleProductSubmit}
              className="space-y-4 border border-[#E4DFD6] bg-[#F3EFEA] p-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold uppercase">
                  {editingId ? 'Edit Piece' : 'Add New Piece'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs font-semibold underline underline-offset-4"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Heavyweight Washed Charcoal Hoodie"
                  className="mt-1 h-11 w-full border border-[#E4DFD6] bg-white px-3 text-sm focus:border-[#0B0B0D] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                    Price (KES) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={priceKes}
                    onChange={(e) => setPriceKes(e.target.value)}
                    className="font-mono-num mt-1 h-11 w-full border border-[#E4DFD6] bg-white px-3 text-sm focus:border-[#0B0B0D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="font-mono-num mt-1 h-11 w-full border border-[#E4DFD6] bg-white px-3 text-sm focus:border-[#0B0B0D] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as MainCategory)}
                  className="mt-1 h-11 w-full border border-[#E4DFD6] bg-white px-3 text-sm focus:border-[#0B0B0D] focus:outline-none"
                >
                  {MAIN_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Fabric weight, silhouette fit, styling details..."
                  className="mt-1 w-full border border-[#E4DFD6] bg-white p-3 text-sm focus:border-[#0B0B0D] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                  Available Sizes
                </label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {STANDARD_SIZES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSize(s)}
                      className={`min-h-[36px] border px-2.5 text-xs font-semibold uppercase ${
                        sizes.includes(s)
                          ? 'border-[#0B0B0D] bg-[#0B0B0D] text-[#FAF8F5]'
                          : 'border-[#E4DFD6] bg-white text-[#0B0B0D]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                  Available Colours (comma separated)
                </label>
                <input
                  type="text"
                  value={colorsInput}
                  onChange={(e) => setColorsInput(e.target.value)}
                  placeholder="Washed Charcoal, Warm Cream"
                  className="mt-1 h-11 w-full border border-[#E4DFD6] bg-white px-3 text-sm focus:border-[#0B0B0D] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1 text-xs font-semibold uppercase">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="accent-[#0B0B0D]"
                  />
                  Published (Live)
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-[#0B0B0D]"
                  />
                  Featured
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isNewArrival}
                    onChange={(e) => setIsNewArrival(e.target.checked)}
                    className="accent-[#0B0B0D]"
                  />
                  New Arrival
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isBestSeller}
                    onChange={(e) => setIsBestSeller(e.target.checked)}
                    className="accent-[#0B0B0D]"
                  />
                  Best Seller
                </label>
              </div>

              <div className="border-t border-[#E4DFD6] pt-4">
                <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                  Upload Product Photographs (Supabase Storage)
                </label>
                <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 border border-dashed border-[#0B0B0D]/40 bg-white px-4 py-4 text-xs font-semibold uppercase hover:border-[#0B0B0D]">
                  <Upload className="h-4 w-4" />
                  {pendingFiles.length > 0
                    ? `${pendingFiles.length} image(s) selected`
                    : 'Choose Photos (JPEG, PNG, WebP)'}
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setPendingFiles(Array.from(e.target.files || []))}
                    className="hidden"
                  />
                </label>
                {pendingFiles.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {pendingFiles.map((f, i) => (
                      <span
                        key={i}
                        className="border border-[#E4DFD6] bg-white px-2 py-1 text-[11px] text-[#646368]"
                      >
                        {f.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={savingProduct}
                className="flex h-12 w-full items-center justify-center gap-2 bg-[#0B0B0D] text-xs font-semibold tracking-[0.16em] text-[#FAF8F5] uppercase hover:bg-[#1C1C20] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {savingProduct
                  ? 'Saving to Supabase...'
                  : editingId
                    ? 'Save Product Changes'
                    : 'Save Product'}
              </button>
            </form>
          </div>

          <div className="space-y-5 lg:col-span-7">
            <h2 className="font-display text-xl font-bold uppercase">
              Inventory & Storage Photo Manager
            </h2>

            {products.length === 0 ? (
              <div className="border border-[#E4DFD6] bg-white p-10 text-center text-sm text-[#646368]">
                No products in Supabase yet. Add your first MOOD BOUTIQUE item on the left.
              </div>
            ) : (
              products.map((product) => (
                <div key={product.id} className="border border-[#E4DFD6] bg-white p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase">
                        <span className="text-[#8B6F4E]">{product.category}</span>
                        <span>·</span>
                        <span className={product.isPublished ? 'text-[#0B0B0D]' : 'text-[#9A3412]'}>
                          {product.isPublished ? 'Published' : 'Unpublished Draft'}
                        </span>
                        {product.stockQty <= 0 && <span className="text-[#9A3412]">· Out of Stock</span>}
                      </div>
                      <h3 className="mt-1 text-base font-bold text-[#0B0B0D]">{product.name}</h3>
                      <p className="font-mono-num mt-1 text-xs text-[#646368] tabular-nums">
                        {formatKes(product.priceKes)} · Stock: {product.stockQty} · Sizes:{' '}
                        {product.sizes.join(', ')}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(product)}
                        className="inline-flex h-9 items-center gap-1.5 border border-[#E4DFD6] px-3 text-xs font-semibold uppercase hover:border-[#0B0B0D]"
                      >
                        {product.isPublished ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" /> Unpublish
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" /> Publish
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditProduct(product)}
                        className="inline-flex h-9 items-center gap-1.5 border border-[#E4DFD6] px-3 text-xs font-semibold uppercase hover:border-[#0B0B0D]"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(product)}
                        className="inline-flex h-9 items-center gap-1.5 border border-[#E4DFD6] px-3 text-xs font-semibold text-[#9A3412] uppercase hover:border-[#9A3412]"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>

                  {/* Multi-Image Storage Manager */}
                  <div className="mt-4 border-t border-[#E4DFD6] pt-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-semibold tracking-[0.12em] text-[#646368] uppercase">
                        Photos ({product.images.length})
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 bg-[#0B0B0D] px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-[#FAF8F5] uppercase hover:bg-[#1C1C20]">
                        <ImagePlus className="h-3.5 w-3.5" /> Upload Photos
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => handleUploadMoreImages(product, e.target.files)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {product.images.length === 0 ? (
                      <p className="text-xs text-[#646368]">
                        No photos uploaded yet. Use Upload Photos to add images to Supabase Storage.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {product.images.map((img) => (
                          <div
                            key={img.id}
                            className={`border p-1.5 ${
                              img.isPrimary ? 'border-[#0B0B0D] bg-[#F3EFEA]' : 'border-[#E4DFD6]'
                            }`}
                          >
                            <div className="relative aspect-[3/4] overflow-hidden bg-[#F3EFEA]">
                              <img
                                src={img.url}
                                alt={img.alt}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                              {img.isPrimary && (
                                <span className="absolute top-1.5 left-1.5 bg-[#0B0B0D] px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.12em] text-[#FAF8F5] uppercase">
                                  Main
                                </span>
                              )}
                            </div>

                            <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px] font-semibold uppercase">
                              {!img.isPrimary ? (
                                <button
                                  type="button"
                                  onClick={() => handleSetPrimary(product.id, img.id)}
                                  className="inline-flex items-center gap-0.5 text-[#0B0B0D] hover:underline"
                                >
                                  <Star className="h-3 w-3" /> Main
                                </button>
                              ) : (
                                <span className="text-[#8B6F4E]">Primary</span>
                              )}

                              <label className="cursor-pointer text-[#646368] hover:text-[#0B0B0D] hover:underline">
                                Replace
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  onChange={(e) =>
                                    handleReplaceImage(product, img, e.target.files)
                                  }
                                  className="hidden"
                                />
                              </label>

                              <button
                                type="button"
                                onClick={() => handleDeleteImage(product, img)}
                                className="text-[#9A3412] hover:underline"
                              >
                                Del
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="mt-8 space-y-4">
          <h2 className="font-display text-xl font-bold uppercase">Customer Orders</h2>

          {orders.length === 0 ? (
            <div className="border border-[#E4DFD6] bg-[#F3EFEA] p-12 text-center">
              <p className="font-display text-lg font-bold uppercase">No Orders Yet</p>
              <p className="mt-1 text-sm text-[#646368]">
                Customer orders placed through checkout will appear here immediately.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div key={order.id} className="border border-[#E4DFD6] bg-white p-5">
                  <div className="flex flex-col justify-between gap-4 border-b border-[#E4DFD6] pb-4 lg:flex-row lg:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono-num text-sm font-bold text-[#0B0B0D]">
                          {order.orderNumber}
                        </span>
                        <span className="text-xs text-[#646368]">
                          {formatDateShort(order.createdAt)}
                        </span>
                        <span className="text-xs font-semibold text-[#8B6F4E] uppercase">
                          {order.paymentMethod.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-[#0B0B0D]">
                        {order.customerName} · {order.customerPhone}
                        {order.customerEmail ? ` · ${order.customerEmail}` : ''}
                      </p>
                      <p className="mt-1 text-xs text-[#646368]">
                        Delivery: {order.deliveryLocation}
                        {order.deliveryNotes ? ` (${order.deliveryNotes})` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono-num text-base font-bold tabular-nums">
                        {formatKes(order.totalKes)}
                      </span>
                      <select
                        aria-label={`Order status for ${order.orderNumber}`}
                        value={order.status}
                        onChange={(e) =>
                          handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                        }
                        className="h-10 border border-[#0B0B0D] bg-[#FAF8F5] px-3 text-xs font-semibold uppercase"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {formatOrderStatus(st)}
                          </option>
                        ))}
                      </select>
                      {order.status !== 'fulfilled' && (
                        <button
                          type="button"
                          onClick={() => handleOrderStatusChange(order.id, 'fulfilled')}
                          className="inline-flex h-10 items-center gap-1.5 bg-[#0B0B0D] px-4 text-xs font-semibold tracking-[0.12em] text-[#FAF8F5] uppercase hover:bg-[#1C1C20]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Mark Fulfilled
                        </button>
                      )}
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1.5 text-xs text-[#646368]">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex justify-between">
                        <span>
                          {item.quantity}× {item.productName} (Size {item.size}, {item.color})
                        </span>
                        <span className="font-mono-num tabular-nums">
                          {formatKes(item.lineTotalKes)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
