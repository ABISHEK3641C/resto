import { Menu, UtensilsCrossed, X } from 'lucide-react';
import { useState } from 'react';

export type ActiveSection = 'story' | 'menu' | 'kitchen' | 'visit';

interface TopBarProps {
  activeSection: ActiveSection;
  onNavigate: (section: ActiveSection) => void;
  tableNumber: number;
  orderItemCount: number;
  onOpenTableOrder: () => void;
}

const NAV_ITEMS: { id: ActiveSection; label: string }[] = [
  { id: 'story', label: 'Restaurant' },
  { id: 'menu', label: 'Plate Menu' },
  { id: 'kitchen', label: 'The Kitchen' },
  { id: 'visit', label: 'Visit & Hours' },
];

export function TopBar({
  activeSection,
  onNavigate,
  tableNumber,
  orderItemCount,
  onOpenTableOrder,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleMobileNav = (section: ActiveSection) => {
    onNavigate(section);
    setMobileMenuOpen(false);
  };

  const tableLabel = `Table ${String(tableNumber).padStart(2, '0')}`;

  return (
    <header className="relative z-40 shrink-0 border-b border-[#C89B54]/20 bg-[#0F0F0E]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8 md:h-16 md:gap-8 lg:px-12">
        {/* Zone 1: Single-element Wordmark */}
        <button
          type="button"
          onClick={() => handleMobileNav('story')}
          className="font-serif text-2xl font-semibold tracking-tight text-[#F4F1EA] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B54] rounded-sm"
        >
          Magadh
        </button>

        {/* Zone 2: 4 Single-line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B54] rounded-sm ${
                  isActive ? 'text-[#F4F1EA]' : 'text-[#A39E93] hover:text-[#F4F1EA]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-px bg-[#C89B54] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action (Active Table Order) + Mobile Menu Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenTableOrder();
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#C89B54] px-3.5 py-2 text-xs font-semibold tracking-wide text-[#0F0F0E] transition-colors duration-150 hover:bg-[#DFB26A] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F1EA] tabular-nums"
          >
            <UtensilsCrossed className="h-3.5 w-3.5" />
            <span>
              {tableLabel}
              {orderItemCount > 0 ? ` · ${orderItemCount}` : ''}
            </span>
          </button>

          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-11 w-11 items-center justify-center rounded-md border border-white/15 text-[#F4F1EA] md:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B54]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Compact Mobile Drawer */}
      {mobileMenuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-x-0 top-14 bottom-0 z-40 bg-black/60 backdrop-blur-xs md:hidden"
          />
          <div className="absolute inset-x-0 top-14 z-50 border-b border-[#C89B54]/20 bg-[#151412] px-4 py-3 shadow-2xl md:hidden">
            <nav className="flex flex-col gap-1.5">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMobileNav(item.id)}
                    className={`flex min-h-[46px] items-center justify-between rounded-md px-3.5 text-left text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#C89B54]/15 text-[#C89B54]'
                        : 'text-[#D6D1C7] hover:bg-white/5 hover:text-[#F4F1EA]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && <span className="text-xs text-[#C89B54]">Active</span>}
                  </button>
                );
              })}
            </nav>
          </div>
        </>
      )}
    </header>
  );
}
