import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api.ts';
import { formatKes } from '../lib/format.ts';
import type { Product } from '../shared/types.ts';

interface NavbarProps {
  currentPath: string;
  cartCount: number;
  onNavigate: (path: string) => void;
  onOpenCart: () => void;
}

const NAV_ITEMS = [
  { label: 'Home', path: '/' },
  { label: 'Shop', path: '/shop' },
  { label: 'New Arrivals', path: '/new-arrivals' },
  { label: 'Collections', path: '/collections' },
  { label: 'About Us', path: '/about' },
  { label: 'Contact', path: '/contact' },
];

export function Navbar({ currentPath, cartCount, onNavigate, onOpenCart }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!searchOpen) return;
    const term = searchQuery.trim();
    if (!term) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      setSearching(true);
      api
        .getPublishedProducts(term)
        .then((items) => setSearchResults(items.slice(0, 6)))
        .catch(() => setSearchResults([]))
        .finally(() => setSearching(false));
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen]);

  const go = (path: string) => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4DFD6] bg-[#FAF8F5]/95 backdrop-blur-md">
      {/* Slim announcement strip */}
      <div className="bg-[#0B0B0D] px-4 py-2 text-center text-[11px] font-medium tracking-[0.2em] text-[#FAF8F5] uppercase">
        NEW DROPS AVAILABLE | SHOP THE LATEST MOOD
      </div>

      {/* Main 3-zone header */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="inline-flex h-11 w-11 items-center justify-center text-[#0B0B0D] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => go('/')}
            className="font-display text-xl font-bold tracking-[0.12em] text-[#0B0B0D] uppercase whitespace-nowrap shrink-0 sm:text-2xl"
          >
            MOOD BOUTIQUE
          </button>
        </div>

        <nav aria-label="Main navigation" className="hidden items-center gap-6 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              item.path === '/'
                ? currentPath === '/' || currentPath === ''
                : currentPath.startsWith(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => go(item.path)}
                className={`text-xs font-semibold tracking-[0.14em] uppercase whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-[#0B0B0D] underline decoration-[#0B0B0D] decoration-2 underline-offset-8'
                    : 'text-[#646368] hover:text-[#0B0B0D]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => go('/admin')}
            className="hidden h-10 items-center px-3 text-[11px] font-semibold tracking-[0.14em] text-[#646368] uppercase whitespace-nowrap shrink-0 hover:text-[#0B0B0D] sm:inline-flex"
          >
            Admin
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Search boutique"
            className="inline-flex h-11 w-11 items-center justify-center text-[#0B0B0D] transition-opacity hover:opacity-70"
          >
            <Search className="h-5 w-5" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Open shopping bag"
            className="relative inline-flex h-11 items-center gap-2 px-2 text-[#0B0B0D] transition-opacity hover:opacity-70"
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
            <span className="font-mono-num text-xs font-semibold tabular-nums">
              ({cartCount})
            </span>
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-[#E4DFD6] bg-[#FAF8F5] px-4 py-5 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <div className="flex items-center gap-3 border-b border-[#0B0B0D] pb-2">
              <Search className="h-4 w-4 text-[#646368]" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hoodies, cargo trousers, boxy tees, colours..."
                className="w-full bg-transparent text-sm text-[#0B0B0D] placeholder-[#646368] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                aria-label="Close search"
                className="p-1 text-[#646368] hover:text-[#0B0B0D]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {searchQuery.trim().length > 0 && (
              <div className="mt-4">
                {searching ? (
                  <p className="text-xs tracking-[0.12em] text-[#646368] uppercase">Searching...</p>
                ) : searchResults.length === 0 ? (
                  <p className="text-xs text-[#646368]">
                    No pieces found matching &ldquo;{searchQuery}&rdquo;.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {searchResults.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => go(`/product/${p.slug}`)}
                        className="flex items-center gap-3 border border-[#E4DFD6] bg-[#F3EFEA] p-2 text-left transition-colors hover:border-[#0B0B0D]"
                      >
                        <img
                          src={p.images[0]?.url || ''}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="h-16 w-12 shrink-0 bg-[#E4DFD6] object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#0B0B0D]">{p.name}</p>
                          <p className="mt-1 font-mono-num text-xs text-[#646368] tabular-nums">
                            {formatKes(p.priceKes)} · {p.category}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B0B0D]/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-80 max-w-[85vw] flex-col justify-between bg-[#FAF8F5] p-6 shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-[#E4DFD6] pb-4">
                <span className="font-display text-lg font-bold tracking-[0.14em] uppercase">
                  MOOD BOUTIQUE
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex h-11 w-11 items-center justify-center"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-6 flex flex-col gap-1">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => go(item.path)}
                    className="flex min-h-[44px] items-center justify-between border-b border-[#E4DFD6]/60 text-left text-sm font-semibold tracking-[0.14em] text-[#0B0B0D] uppercase"
                  >
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => go('/admin')}
                  className="mt-4 flex min-h-[44px] items-center text-left text-xs font-semibold tracking-[0.14em] text-[#646368] uppercase"
                >
                  Store Admin Portal
                </button>
              </div>
            </div>
            <div className="border-t border-[#E4DFD6] pt-4">
              <p className="text-[11px] tracking-[0.18em] text-[#646368] uppercase">
                WEAR THE MOOD.
              </p>
              <a
                href="https://www.instagram.com/mood_boutique2/"
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-xs font-semibold underline underline-offset-4"
              >
                @mood_boutique2
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
