import { AlertCircle, CheckCircle2, Copy, MessageCircle, Smartphone } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api } from '../lib/api.ts';
import { buildWhatsAppUrl, formatKes, formatOrderStatus } from '../lib/format.ts';
import type { CartItem, OrderConfirmation, PaymentMethod } from '../shared/types.ts';

interface CheckoutPageProps {
  items: CartItem[];
  deliveryFeeKes: number;
  whatsappNumber: string;
  onOrderCreated: () => void;
  onNavigate: (path: string) => void;
}

export function CheckoutPage({
  items,
  deliveryFeeKes,
  whatsappNumber,
  onOrderCreated,
  onNavigate,
}: CheckoutPageProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('whatsapp');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);
  const [mpesaStatusMsg, setMpesaStatusMsg] = useState('');
  const [mpesaError, setMpesaError] = useState('');
  const [copiedMsg, setCopiedMsg] = useState(false);

  const subtotal = items.reduce((s, item) => s + item.priceKes * item.quantity, 0);
  const total = subtotal + (items.length > 0 ? deliveryFeeKes : 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMpesaStatusMsg('');
    setMpesaError('');
    setSubmitting(true);

    try {
      const orderConf = await api.placeOrder({
        customerName,
        customerPhone,
        customerEmail: customerEmail || undefined,
        deliveryLocation,
        deliveryNotes: deliveryNotes || undefined,
        paymentMethod,
        items: items.map((i) => ({
          productId: i.productId,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
        })),
      });

      setConfirmation(orderConf);
      onOrderCreated();

      if (paymentMethod === 'mpesa_stk') {
        try {
          const stkRes = await fetch('/api/payments/mpesa/stk-push', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderNumber: orderConf.order_number,
              phoneNumber: customerPhone,
              amountKes: orderConf.total_kes,
            }),
          });
          const stkJson = (await stkRes.json().catch(() => ({}))) as {
            customerMessage?: string;
            error?: string;
          };
          if (!stkRes.ok) {
            setMpesaError(
              stkJson.error ||
                'Live M-Pesa STK Push server endpoint is not configured on this host yet.'
            );
          } else {
            setMpesaStatusMsg(
              stkJson.customerMessage ||
                'Check your phone and enter your M-Pesa PIN to complete payment.'
            );
          }
        } catch {
          setMpesaError(
            'M-Pesa Daraja server endpoint is not active on static hosting. Complete payment via WhatsApp below.'
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    const waHref = buildWhatsAppUrl(whatsappNumber, confirmation.whatsapp_message);

    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="border border-[#E4DFD6] bg-[#FAF8F5] p-6 sm:p-10">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#0B0B0D]" />
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-[#8B6F4E] uppercase">
                Order Recorded in Supabase · {formatOrderStatus(confirmation.status)}
              </p>
              <h1 className="font-display mt-1 text-3xl font-bold tracking-wide uppercase">
                Order {confirmation.order_number}
              </h1>
              <p className="mt-2 text-sm text-[#646368]">
                Your order and stock reservation are saved securely. Current status:{' '}
                <strong className="text-[#0B0B0D]">{formatOrderStatus(confirmation.status)}</strong>.
              </p>
            </div>
          </div>

          {mpesaStatusMsg && (
            <div className="mt-6 border border-[#0B0B0D] bg-[#F3EFEA] p-4 text-sm text-[#0B0B0D]">
              <p className="font-semibold">M-Pesa STK Push Initiated</p>
              <p className="mt-1 text-[#646368]">{mpesaStatusMsg}</p>
            </div>
          )}

          {mpesaError && (
            <div className="mt-6 flex items-start gap-2.5 border border-[#9A3412]/40 bg-[#F3EFEA] p-4 text-sm text-[#9A3412]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">M-Pesa STK Push Not Sent</p>
                <p className="mt-1">{mpesaError}</p>
              </div>
            </div>
          )}

          <div className="mt-6 border border-[#E4DFD6] bg-[#F3EFEA] p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold tracking-[0.14em] uppercase">
                WhatsApp Order Summary
              </p>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(confirmation.whatsapp_message);
                  setCopiedMsg(true);
                  setTimeout(() => setCopiedMsg(false), 2000);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4"
              >
                <Copy className="h-3.5 w-3.5" /> {copiedMsg ? 'Copied' : 'Copy Text'}
              </button>
            </div>
            <pre className="mt-3 overflow-x-auto font-sans text-xs leading-relaxed whitespace-pre-wrap text-[#1C1C20]">
              {confirmation.whatsapp_message}
            </pre>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 bg-[#0B0B0D] px-6 text-xs font-semibold tracking-[0.16em] text-[#FAF8F5] uppercase hover:bg-[#1C1C20]"
            >
              <MessageCircle className="h-4 w-4" /> Send Order on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="inline-flex h-12 items-center justify-center border border-[#0B0B0D] px-6 text-xs font-semibold tracking-[0.16em] text-[#0B0B0D] uppercase hover:bg-[#F3EFEA]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold uppercase">Your Bag Is Empty</h1>
        <p className="mt-3 text-sm text-[#646368]">
          Add streetwear pieces to your bag before checking out.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="mt-6 inline-flex h-12 items-center bg-[#0B0B0D] px-8 text-xs font-semibold tracking-[0.16em] text-[#FAF8F5] uppercase"
        >
          Shop Collection
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="border-b border-[#E4DFD6] pb-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#8B6F4E] uppercase">
          MOOD BOUTIQUE · KES Checkout
        </p>
        <h1 className="font-display mt-1 text-3xl font-bold tracking-wide uppercase sm:text-4xl">
          Complete Your Order
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          {error && (
            <div className="flex items-start gap-2 border border-[#9A3412] bg-[#F3EFEA] p-4 text-sm text-[#9A3412]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold uppercase">1. Delivery Details</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Amina Wanjiku"
                  className="mt-1.5 h-11 w-full border border-[#E4DFD6] bg-white px-3 text-sm focus:border-[#0B0B0D] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                  Phone Number (M-Pesa / WhatsApp) *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0712 345 678"
                  className="mt-1.5 h-11 w-full border border-[#E4DFD6] bg-white px-3 text-sm focus:border-[#0B0B0D] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                Email (Optional)
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 h-11 w-full border border-[#E4DFD6] bg-white px-3 text-sm focus:border-[#0B0B0D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                Delivery Location / Estate / Town *
              </label>
              <input
                type="text"
                required
                value={deliveryLocation}
                onChange={(e) => setDeliveryLocation(e.target.value)}
                placeholder="e.g. Kilimani, Argwings Kodhek Rd / Mombasa CBD"
                className="mt-1.5 h-11 w-full border border-[#E4DFD6] bg-white px-3 text-sm focus:border-[#0B0B0D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold tracking-[0.12em] uppercase">
                Delivery Instructions (Optional)
              </label>
              <textarea
                rows={3}
                value={deliveryNotes}
                onChange={(e) => setDeliveryNotes(e.target.value)}
                placeholder="Gate code, landmark, preferred rider window..."
                className="mt-1.5 w-full border border-[#E4DFD6] bg-white p-3 text-sm focus:border-[#0B0B0D] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-[#E4DFD6] pt-6">
            <h2 className="font-display text-xl font-bold uppercase">
              2. Payment & Order Channel
            </h2>

            <div className="space-y-3">
              <label
                className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                  paymentMethod === 'whatsapp'
                    ? 'border-[#0B0B0D] bg-[#F3EFEA]'
                    : 'border-[#E4DFD6] bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="whatsapp"
                  checked={paymentMethod === 'whatsapp'}
                  onChange={() => setPaymentMethod('whatsapp')}
                  className="mt-1 accent-[#0B0B0D]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <MessageCircle className="h-4 w-4" />
                    Order via WhatsApp Concierge
                  </div>
                  <p className="mt-1 text-xs text-[#646368]">
                    Records your order in Supabase as Pending WhatsApp and generates a formatted WhatsApp checkout message.
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                  paymentMethod === 'mpesa_stk'
                    ? 'border-[#0B0B0D] bg-[#F3EFEA]'
                    : 'border-[#E4DFD6] bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="mpesa_stk"
                  checked={paymentMethod === 'mpesa_stk'}
                  onChange={() => setPaymentMethod('mpesa_stk')}
                  className="mt-1 accent-[#0B0B0D]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Smartphone className="h-4 w-4" />
                    M-Pesa Express (Safaricom Daraja STK Push)
                  </div>
                  <p className="mt-1 text-xs text-[#646368]">
                    Requires live Daraja server/edge credentials; if unavailable on static hosting, your order saves as Awaiting M-Pesa with WhatsApp confirmation ready.
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                  paymentMethod === 'pay_on_delivery'
                    ? 'border-[#0B0B0D] bg-[#F3EFEA]'
                    : 'border-[#E4DFD6] bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="pay_on_delivery"
                  checked={paymentMethod === 'pay_on_delivery'}
                  onChange={() => setPaymentMethod('pay_on_delivery')}
                  className="mt-1 accent-[#0B0B0D]"
                />
                <div className="flex-1">
                  <p className="text-sm font-semibold">Pay on Delivery (Nairobi Rider)</p>
                  <p className="mt-1 text-xs text-[#646368]">
                    Settle via M-Pesa or cash upon doorstep inspection in Nairobi.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="border border-[#E4DFD6] bg-[#F3EFEA] p-6">
            <h2 className="font-display text-xl font-bold uppercase">Order Summary</h2>
            <ul className="mt-5 divide-y divide-[#E4DFD6]">
              {items.map((item) => (
                <li
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="flex items-center gap-3 py-3"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-16 w-12 shrink-0 bg-[#E4DFD6] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#0B0B0D]">{item.name}</p>
                    <p className="mt-0.5 text-[11px] text-[#646368]">
                      Size {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono-num text-xs font-semibold tabular-nums">
                    {formatKes(item.priceKes * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-5 space-y-2 border-t border-[#E4DFD6] pt-4 text-sm">
              <div className="flex justify-between text-[#646368]">
                <span>Subtotal</span>
                <span className="font-mono-num tabular-nums">{formatKes(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#646368]">
                <span>Delivery Fee</span>
                <span className="font-mono-num tabular-nums">{formatKes(deliveryFeeKes)}</span>
              </div>
              <div className="flex justify-between border-t border-[#E4DFD6] pt-3 text-base font-bold text-[#0B0B0D]">
                <span>Total</span>
                <span className="font-mono-num tabular-nums">{formatKes(total)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex h-12 w-full items-center justify-center bg-[#0B0B0D] text-xs font-semibold tracking-[0.18em] text-[#FAF8F5] uppercase transition-colors hover:bg-[#1C1C20] disabled:opacity-50"
            >
              {submitting
                ? 'Placing Order...'
                : paymentMethod === 'whatsapp'
                  ? 'Place Order & Prepare WhatsApp'
                  : paymentMethod === 'mpesa_stk'
                    ? 'Place Order & Trigger M-Pesa'
                    : 'Confirm Pay-on-Delivery Order'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
