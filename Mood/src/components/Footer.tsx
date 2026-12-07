import { ArrowUpRight } from 'lucide-react';

interface FooterProps {
  whatsappNumber: string;
  onNavigate: (path: string) => void;
}

export function Footer({ whatsappNumber, onNavigate }: FooterProps) {
  const cleanWa = whatsappNumber.replace(/\D/g, '') || '254700000000';

  return (
    <footer className="border-t border-[#1C1C20] bg-[#0B0B0D] text-[#FAF8F5]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <p className="font-display text-2xl font-bold tracking-[0.14em] uppercase">
              MOOD BOUTIQUE
            </p>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#8B6F4E] uppercase">
              WEAR THE MOOD.
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-[#A3A1A8]">
              Your style. Your statement. Your mood. Contemporary urban street fashion curated for confident everyday expression.
            </p>
          </div>

          {/* Shop Links */}
          <div>
            <h3 className="text-xs font-semibold tracking-[0.18em] text-[#A3A1A8] uppercase">
              Shop
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/shop')}
                  className="hover:text-[#8B6F4E]"
                >
                  All Pieces
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/new-arrivals')}
                  className="hover:text-[#8B6F4E]"
                >
                  New Arrivals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/collections')}
                  className="hover:text-[#8B6F4E]"
                >
                  Collections
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/about')}
                  className="hover:text-[#8B6F4E]"
                >
                  Brand Story
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Support & Policies */}
          <div>
            <h3 className="text-xs font-semibold tracking-[0.18em] text-[#A3A1A8] uppercase">
              Customer Care
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#E4DFD6]">
              <li>Same-day Nairobi rider dispatch (KES 350 flat fee)</li>
              <li>Next-day Kenya parcel delivery via verified couriers</li>
              <li>7-day size exchange on unworn tagged garments</li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/contact')}
                  className="underline underline-offset-4 hover:text-[#8B6F4E]"
                >
                  Shipping, Returns & Contact
                </button>
              </li>
            </ul>
          </div>

          {/* Connect & Payments */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.18em] text-[#A3A1A8] uppercase">
              Connect & Payments
            </h3>
            <div className="space-y-2 text-sm">
              <a
                href="https://www.instagram.com/mood_boutique2/"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 text-[#FAF8F5] hover:text-[#8B6F4E]"
              >
                Instagram (@mood_boutique2) <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={`https://wa.me/${cleanWa}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 text-[#FAF8F5] hover:text-[#8B6F4E]"
              >
                WhatsApp Order Desk <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="border-t border-[#1C1C20] pt-4 text-xs text-[#A3A1A8]">
              <p className="font-semibold tracking-[0.12em] text-[#FAF8F5] uppercase">
                Accepted Channels
              </p>
              <p className="mt-1.5 leading-relaxed">
                WhatsApp Concierge · M-Pesa (Safaricom Daraja STK) · Pay on Delivery (Nairobi)
              </p>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#1C1C20] pt-8 text-xs text-[#646368] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} MOOD BOUTIQUE. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="hover:text-[#FAF8F5]"
            >
              Boutique Admin
            </button>
            <a href="/sitemap.xml" className="hover:text-[#FAF8F5]">
              Sitemap
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
