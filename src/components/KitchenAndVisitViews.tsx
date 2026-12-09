import { ArrowRight, Clock, Flame, MapPin, Users } from 'lucide-react';
import { useState } from 'react';
import { useFirebase } from '../context/FirebaseContext';
import { KITCHEN_PILLARS, RESTAURANT_IMAGES } from '../data/restaurantData';

interface KitchenViewProps {
  onOpenPlateMenu: () => void;
}

export function KitchenView({ onOpenPlateMenu }: KitchenViewProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section className="h-full w-full overflow-y-auto overscroll-y-contain lg:overflow-hidden">
      <div className="mx-auto flex min-h-full w-full max-w-[1440px] flex-col justify-between px-4 py-4 sm:px-8 sm:py-8 lg:h-full lg:px-12">
        <div className="grid grid-cols-1 items-stretch gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:gap-12">
          {/* Left: Bihari Culinary Pillars */}
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-xs tracking-wide text-[#E0A94F]">
              Bihari Craft · Chef Kundan Singh &amp; Ananya Jha
            </p>
            <h2
              className="mt-2.5 max-w-2xl font-serif font-medium leading-[1.08] tracking-tight text-[#F4F1EA] text-balance sm:mt-3"
              style={{ fontSize: 'clamp(1.75rem, 3.4vw, 3.1rem)' }}
            >
              Rooted in earthen chulhas, sealed Champaran handis, and Mithila hospitality.
            </h2>
            <p className="mt-3 max-w-[64ch] text-xs leading-relaxed text-[#C7C2B7] sm:mt-4 sm:text-base">
              Every spice is roasted over slow wood embers and ground fresh each morning. We honour
              traditional Magadh and Mithila recipes—bringing rustic depth to an intimate dining room.
            </p>

            <div className="mt-5 divide-y divide-white/10 border-y border-white/10 sm:mt-7">
              {KITCHEN_PILLARS.map((pillar) => (
                <div
                  key={pillar.index}
                  className="grid grid-cols-1 gap-1.5 py-3.5 sm:grid-cols-12 sm:items-baseline sm:gap-6 sm:py-4"
                >
                  <div className="flex items-baseline gap-3 sm:col-span-5">
                    <span className="font-mono text-xs text-[#E0A94F] tabular-nums">
                      {pillar.index}.
                    </span>
                    <h3 className="font-serif text-lg font-medium text-[#F4F1EA] sm:text-xl">
                      {pillar.title}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-[#A39E93] sm:col-span-7 sm:text-sm">
                    {pillar.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center gap-6 sm:mt-6">
              <button
                type="button"
                onClick={onOpenPlateMenu}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-3 rounded-md bg-[#C89B54] px-5 py-2.5 text-sm font-semibold text-[#0F0F0E] transition-colors duration-150 hover:bg-[#DFB26A] active:scale-[0.98] whitespace-nowrap sm:w-auto cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F1EA]"
              >
                <span>Inspect the Plate Menu</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right: Framed Bihari Chulha Kitchen */}
          <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-[#C89B54]/25 bg-[#171614] lg:col-span-5 lg:aspect-auto lg:h-full">
            {!imgError ? (
              <img
                src={RESTAURANT_IMAGES.diningRoom}
                alt="Chefs cooking at the glowing clay chulha and earthen handis at Magadh"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover object-[50%_45%]"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
                <Flame className="h-10 w-10 text-[#C89B54]" />
                <p className="mt-3 font-serif text-2xl text-[#F4F1EA]">The Chulha Kitchen</p>
              </div>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
              <p className="text-xs font-medium text-[#E0A94F]">Earthen Chulha Pass</p>
              <p className="mt-1 font-serif text-lg text-[#F4F1EA] sm:text-xl">
                Clay pots sealed fresh for every seating
              </p>
              <p className="mt-1 text-xs text-[#C7C2B7]">
                Watch dough-sealed Champaran handis unsealed live and littis dipped in pure desi ghee.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

interface VisitViewProps {
  onOpenTableOrder: () => void;
  onOpenPlateMenu: () => void;
}

export function VisitView({ onOpenTableOrder, onOpenPlateMenu }: VisitViewProps) {
  const { settings } = useFirebase();

  const statusText =
    settings.serviceStatus === 'open'
      ? 'Open Tonight'
      : settings.serviceStatus === 'busy'
        ? 'High Demand'
        : settings.serviceStatus === 'private_event'
          ? 'Private Bhoj Event'
          : 'Closed Tonight';

  return (
    <section className="h-full w-full overflow-y-auto overscroll-y-contain lg:overflow-hidden">
      <div className="mx-auto flex min-h-full w-full max-w-[1440px] flex-col justify-center px-4 py-4 sm:px-8 sm:py-8 lg:h-full lg:px-12">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-12">
          {/* Left: Patna Location & Private Dining */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs tracking-wide text-[#E0A94F]">
              Patna Heritage Bungalow · Dine-In Table Service
            </p>
            <h2
              className="mt-2 font-serif font-medium leading-[1.08] tracking-tight text-[#F4F1EA] text-balance sm:mt-3"
              style={{ fontSize: 'clamp(1.75rem, 3.4vw, 3.1rem)' }}
            >
              Warm Madhubani hospitality in the heart of Fraser Road.
            </h2>
            <p className="mt-3 max-w-[58ch] text-xs leading-relaxed text-[#C7C2B7] sm:mt-4 sm:text-base">
              Set inside a restored heritage courtyard bungalow in Patna, Magadh welcomes guests into
              sandstone arches, hand-painted Mithila art, brass tableware, and slow-fired Bihari
              feasts.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-white/10 pt-4 sm:mt-7 sm:grid-cols-2 sm:gap-6 sm:pt-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#E0A94F]">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Dining Room Address</span>
                </div>
                <p className="mt-1.5 text-sm text-[#F4F1EA]">18 Fraser Road, Dakbungalow</p>
                <p className="text-xs text-[#A39E93] sm:text-sm">Patna, Bihar 800001</p>
                <p className="mt-1.5 font-mono text-xs text-[#A39E93] tabular-nums">
                  +91 612 220 4810 · pranam@magadhdining.in
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#E0A94F]">
                  <Users className="h-3.5 w-3.5" />
                  <span>The Mithila Chamber</span>
                </div>
                <p className="mt-1.5 text-sm text-[#F4F1EA]">
                  12 Dining Tables · Live Chulha Ordering
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#A39E93]">
                  Select your table number on the Plate Menu and send hot Bihari dishes straight to
                  our chulha pass.
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-7 sm:gap-4">
              <button
                type="button"
                onClick={onOpenPlateMenu}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-md bg-[#C89B54] px-5 py-2.5 text-sm font-semibold text-[#0F0F0E] transition-colors duration-150 hover:bg-[#DFB26A] active:scale-[0.98] whitespace-nowrap sm:flex-initial cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F1EA]"
              >
                Open Plate Menu
              </button>
              <button
                type="button"
                onClick={onOpenTableOrder}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-md border border-white/15 px-5 py-2.5 text-sm font-medium text-[#F4F1EA] transition-colors duration-150 hover:border-[#C89B54]/60 hover:text-[#C89B54] whitespace-nowrap sm:flex-initial cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B54]"
              >
                Active Table Order
              </button>
            </div>
          </div>

          {/* Right: Structured Service Schedule Table */}
          <div className="flex flex-col justify-center rounded-xl border border-[#C89B54]/20 bg-[#151412] p-5 sm:p-8 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <div className="flex items-center gap-2 text-sm font-medium text-[#F4F1EA]">
                <Clock className="h-4 w-4 text-[#E0A94F]" />
                <span>Weekly Service Schedule</span>
              </div>
              <span className="text-[11px] font-medium text-[#E0A94F] sm:text-xs">
                {statusText}
              </span>
            </div>

            <div className="divide-y divide-white/10">
              <div className="flex items-center justify-between py-3 text-xs sm:py-4 sm:text-sm">
                <span className="text-[#D6D1C7]">Tue — Sun Lunch</span>
                <span className="font-mono text-[#F4F1EA] tabular-nums">12:00 — 15:30</span>
              </div>
              <div className="flex items-center justify-between py-3 text-xs sm:py-4 sm:text-sm">
                <span className="text-[#D6D1C7]">Evening Dinner Service</span>
                <span className="font-mono text-[#F4F1EA] tabular-nums">{settings.dinnerHours}</span>
              </div>
              <div className="flex items-center justify-between py-3 text-xs sm:py-4 sm:text-sm">
                <span className="text-[#D6D1C7]">Evening Litti &amp; Chai</span>
                <span className="font-mono text-[#F4F1EA] tabular-nums">17:00 — 19:30</span>
              </div>
              <div className="flex items-center justify-between py-3 text-xs sm:py-4 sm:text-sm">
                <span className="text-[#8C877D]">Monday</span>
                <span className="font-mono text-[#8C877D]">Closed for Spice Roasting</span>
              </div>
            </div>

            <div className="mt-3 border-t border-white/10 pt-3 text-[11px] leading-relaxed text-[#A39E93] sm:mt-4 sm:pt-4 sm:text-xs">
              {settings.todaysNote}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
