import type { OrderStatus } from '../shared/types.ts';

export function formatKes(amount: number): string {
  return `KES ${Math.round(amount).toLocaleString('en-KE')}`;
}

export function formatOrderStatus(status: OrderStatus): string {
  const labels: Record<OrderStatus, string> = {
    pending_whatsapp: 'Pending WhatsApp',
    awaiting_mpesa: 'Awaiting M-Pesa PIN',
    pending_delivery_payment: 'Pay on Delivery',
    paid: 'Paid (M-Pesa)',
    processing: 'Processing',
    dispatched: 'Dispatched',
    fulfilled: 'Fulfilled',
    cancelled: 'Cancelled',
  };
  return labels[status] || status;
}

export function formatDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-KE', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const clean = phoneDigits.replace(/\D/g, '') || '254700000000';
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}
