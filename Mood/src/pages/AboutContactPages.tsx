import { ArrowRight, ArrowUpRight, Instagram, MapPin, MessageCircle, Truck } from 'lucide-react';
import { buildWhatsAppUrl } from '../lib/format.ts';

export function AboutPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <p className="text-xs font-semibold tracking-[0.22em] text-[#8B6F4E] uppercase">
            WEAR THE MOOD.
          </p>
          <h1 className="font-display text-4xl leading-none font-bold tracking-wide uppercase sm:text-6xl">
            MORE THAN FASHION. IT&apos;S A MOOD.
          </h1>
          <p className="text-base leading-relaxed text-[#646368]">
            MOOD BOUTIQUE is an independent contemporary street fashion destination rooted in urban self-expression. Every silhouette—from heavyweight washed hoodies to tailored utility cargos—is chosen to carry presence without trying too hard.
          </p>
          <p className="text-base leading-relaxed text-[#646368]">
            We bridge clean editorial design with effortless mobile ordering, serving style-conscious customers across Nairobi and wider Kenya through curated drops, transparent KES pricing, and responsive WhatsApp service.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="inline-flex h-12 items-center gap-2 bg-[#0B0B0D] px-7 text-xs font-semibold tracking-[0.16em] text-[#FAF8F5] uppercase"
            >
              Shop Collection <ArrowRight className="h-4 w-4" />
            </button>
            <a
              href="https://www.instagram.com/mood_boutique2/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 items-center gap-2 border border-[#0B0B0D] px-7 text-xs font-semibold tracking-[0.16em] text-[#0B0B0D] uppercase"
            >
              <Instagram className="h-4 w-4" /> @mood_boutique2
            </a>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[4/3] overflow-hidden bg-[#F3EFEA]">
            <img
              src="/src/assets/images/mood_lifestyle_story_1796590726477.jpg"
              alt="MOOD BOUTIQUE studio philosophy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ContactPage({ whatsappNumber }: { whatsappNumber: string }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="border-b border-[#E4DFD6] pb-8">
        <p className="text-xs font-semibold tracking-[0.22em] text-[#8B6F4E] uppercase">
          Customer Concierge
        </p>
        <h1 className="font-display mt-2 text-4xl font-bold tracking-wide uppercase sm:text-5xl">
          Contact & Delivery Info
        </h1>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="space-y-4 border border-[#E4DFD6] bg-[#F3EFEA] p-6">
          <MessageCircle className="h-5 w-5 text-[#0B0B0D]" />
          <h2 className="font-display text-xl font-bold uppercase">WhatsApp Order Desk</h2>
          <p className="text-sm leading-relaxed text-[#646368]">
            Need sizing advice, fit photos, or urgent Nairobi rider coordination? Message our desk directly on WhatsApp.
          </p>
          <a
            href={buildWhatsAppUrl(
              whatsappNumber,
              'Hi MOOD BOUTIQUE, I have a question about sizing and availability.'
            )}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center gap-2 bg-[#0B0B0D] px-6 text-xs font-semibold tracking-[0.14em] text-[#FAF8F5] uppercase"
          >
            Message on WhatsApp <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        <div className="space-y-4 border border-[#E4DFD6] bg-[#F3EFEA] p-6">
          <Instagram className="h-5 w-5 text-[#0B0B0D]" />
          <h2 className="font-display text-xl font-bold uppercase">Instagram Community</h2>
          <p className="text-sm leading-relaxed text-[#646368]">
            See lookbook previews, styling reels, and new arrival announcements on our official page.
          </p>
          <a
            href="https://www.instagram.com/mood_boutique2/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center gap-2 border border-[#0B0B0D] px-6 text-xs font-semibold tracking-[0.14em] text-[#0B0B0D] uppercase"
          >
            Visit @mood_boutique2 <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        <div className="space-y-3 border border-[#E4DFD6] p-6">
          <Truck className="h-5 w-5 text-[#0B0B0D]" />
          <h2 className="font-display text-xl font-bold uppercase">Shipping & Dispatch</h2>
          <p className="text-sm leading-relaxed text-[#646368]">
            Orders placed before 3:00 PM EAT qualify for same-day Nairobi rider dispatch (KES 350 flat fee). Upcountry parcels across Kenya ship next day via trusted parcel couriers.
          </p>
        </div>

        <div className="space-y-3 border border-[#E4DFD6] p-6">
          <MapPin className="h-5 w-5 text-[#0B0B0D]" />
          <h2 className="font-display text-xl font-bold uppercase">Returns & Exchanges</h2>
          <p className="text-sm leading-relaxed text-[#646368]">
            Unworn items with original tags may be exchanged for a different size within 7 days of delivery. Contact our WhatsApp desk with your order number to arrange an exchange.
          </p>
        </div>
      </div>
    </div>
  );
}
