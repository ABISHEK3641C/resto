import { ArrowDown, ArrowRight, UtensilsCrossed } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { RESTAURANT_IMAGES } from '../data/restaurantData';

interface RestaurantStoryViewProps {
  onOpenPlateMenu: () => void;
  onOpenKitchen: () => void;
}

export function RestaurantStoryView({
  onOpenPlateMenu,
  onOpenKitchen,
}: RestaurantStoryViewProps) {
  const [imgError, setImgError] = useState(false);
  const scrollRef = useRef<HTMLElement | null>(null);
  const wheelAccumRef = useRef(0);
  const triggeredRef = useRef(false);
  const touchStateRef = useRef<{
    startY: number;
    startedAtBottom: boolean;
    hitBottomY: number | null;
  }>({
    startY: 0,
    startedAtBottom: false,
    hitBottomY: null,
  });

  const triggerMenuOnce = useCallback(() => {
    if (triggeredRef.current) return;
    triggeredRef.current = true;
    onOpenPlateMenu();
  }, [onOpenPlateMenu]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const isAtBottom = () => el.scrollTop + el.clientHeight >= el.scrollHeight - 8;

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY <= 0) {
        wheelAccumRef.current = 0;
        return;
      }
      if (isAtBottom()) {
        e.preventDefault();
        wheelAccumRef.current += e.deltaY;
        if (wheelAccumRef.current >= 45) {
          triggerMenuOnce();
        }
      } else {
        wheelAccumRef.current = 0;
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const atBottom = isAtBottom();
      touchStateRef.current = {
        startY: e.touches[0].clientY,
        startedAtBottom: atBottom,
        hitBottomY: atBottom ? e.touches[0].clientY : null,
      };
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      if (isAtBottom() && touchStateRef.current.hitBottomY === null) {
        touchStateRef.current.hitBottomY = e.touches[0].clientY;
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.changedTouches.length === 0) return;
      const endY = e.changedTouches[0].clientY;
      const { startY, startedAtBottom, hitBottomY } = touchStateRef.current;
      const swipeUpFromStart = startY - endY;
      const extraSwipeAfterBottom = hitBottomY !== null ? hitBottomY - endY : 0;

      if (
        (startedAtBottom && swipeUpFromStart > 28) ||
        (isAtBottom() && extraSwipeAfterBottom > 42)
      ) {
        triggerMenuOnce();
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: true });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
    };
  }, [triggerMenuOnce]);

  return (
    <section
      ref={scrollRef}
      className="h-full w-full overflow-y-auto overscroll-y-contain lg:overflow-hidden"
    >
      <div className="mx-auto flex min-h-full w-full max-w-[1440px] flex-col justify-between px-4 py-4 sm:px-8 sm:py-6 lg:h-full lg:px-12 lg:py-7">
        {/* Main 2-Column Split */}
        <div className="grid grid-cols-1 items-stretch gap-5 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:gap-12">
          {/* Right on Desktop / Top on Mobile: Eye-Catching Bihari Dining Room */}
          <div className="order-1 relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#C89B54]/25 bg-[#171614] shadow-[0_18px_50px_rgba(0,0,0,0.6)] sm:aspect-[16/9] lg:order-2 lg:col-span-6 lg:aspect-auto lg:h-full">
            {!imgError ? (
              <img
                src={RESTAURANT_IMAGES.diningRoom}
                alt="Magadh Bihari fine dining hall with Madhubani paintings, brass lanterns, and open chulha kitchen"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#231B12] to-[#111110] p-6 text-center">
                <UtensilsCrossed className="h-9 w-9 text-[#C89B54]" />
                <p className="mt-2 font-serif text-xl text-[#F4F1EA]">Magadh Dining Hall</p>
                <p className="mt-1 text-xs text-[#A39E93]">Madhubani Art &amp; Clay Chulha Hearth</p>
              </div>
            )}

            {/* Measured Scrim for 4.5:1+ Legibility */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"
            />

            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-6">
              <div>
                <p className="text-[11px] font-medium text-[#E0A94F] sm:text-xs">
                  Patna Heritage Dining
                </p>
                <p className="mt-0.5 font-serif text-lg text-[#F4F1EA] sm:text-2xl">
                  Madhubani Hall &amp; Clay Chulha Pass
                </p>
              </div>
              <p className="hidden text-right text-xs text-[#D6D1C7] sm:block">
                Fraser Road · Est. 2019
              </p>
            </div>
          </div>

          {/* Left on Desktop / Middle on Mobile: Bihari Story & Primary CTA */}
          <div className="order-2 flex flex-col justify-center lg:order-1 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2 text-[11px] tracking-wide text-[#E0A94F] sm:text-xs">
              <span>Fraser Road, Patna</span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span className="text-[#C7C2B7]">Royal Bihari Kitchen</span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span className="text-[#C7C2B7]">Est. 2019</span>
            </div>

            <h1
              className="mt-2.5 max-w-xl font-serif font-medium leading-[1.06] tracking-tight text-[#F4F1EA] text-balance sm:mt-4"
              style={{ fontSize: 'clamp(1.85rem, 4vw, 3.6rem)' }}
            >
              Soulful Bihari flavours, cooked over embers and sealed in clay.
            </h1>

            <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-[#C7C2B7] sm:mt-5 sm:text-base sm:leading-relaxed">
              At Magadh, Chef Kundan Singh and Chef Ananya Jha honour Bihar’s timeless kitchen
              craft—from ghee-dipped chulha Litti Chokha and smoky Champaran Ahuna handis to crisp
              Silao Khaja and chilled sattu coolers, served amid warm Madhubani art and brass
              hospitality.
            </p>

            {/* Editorial Recognition Line (Unboxed, No Pills) */}
            <div className="mt-4 border-t border-[#C89B54]/20 pt-3.5 sm:mt-6 sm:pt-5">
              <p className="text-xs text-[#A39E93]">
                Desi Ghee Litti Chokha
                <span className="mx-2 text-[#C89B54]/50" aria-hidden="true">
                  /
                </span>
                Champaran Ahuna Handi
                <span className="mx-2 text-[#C89B54]/50" aria-hidden="true">
                  /
                </span>
                Silao Khaja &amp; Sattu Bar
              </p>
            </div>

            {/* Primary Action & Secondary Link */}
            <div className="mt-5 flex flex-wrap items-center gap-3.5 sm:mt-7 sm:gap-5">
              <button
                type="button"
                onClick={triggerMenuOnce}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2.5 rounded-md bg-[#C89B54] px-5 py-3 text-sm font-semibold text-[#0F0F0E] shadow-[0_8px_24px_rgba(200,155,84,0.28)] transition-colors duration-150 hover:bg-[#DFB26A] active:scale-[0.98] whitespace-nowrap sm:flex-initial cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F1EA]"
              >
                <span>Explore Plate Menu</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onOpenKitchen}
                className="inline-flex min-h-[46px] items-center justify-center rounded-md border border-white/15 px-4 py-2.5 text-sm font-medium text-[#E7E2D8] transition-colors duration-150 hover:border-[#C89B54]/60 hover:text-[#C89B54] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B54]"
              >
                Kitchen Craft
              </button>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Provenance & Service Strip */}
        <div className="mt-6 shrink-0 border-t border-white/10 pt-4 lg:mt-6 lg:pt-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
            <div>
              <p className="text-[11px] text-[#8C877D] sm:text-xs">Service Hours</p>
              <p className="mt-0.5 text-xs font-medium text-[#F4F1EA] tabular-nums sm:mt-1 sm:text-sm">
                Tue–Sun · 12:00–23:30
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#8C877D] sm:text-xs">Bihari Plate Menu</p>
              <p className="mt-0.5 text-xs font-medium text-[#F4F1EA] tabular-nums sm:mt-1 sm:text-sm">
                5 Categories · 12 Dishes
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#8C877D] sm:text-xs">Signature Craft</p>
              <p className="mt-0.5 text-xs font-medium text-[#F4F1EA] sm:mt-1 sm:text-sm">
                Clay Chulha &amp; Ahuna Handi
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#8C877D] sm:text-xs">Address</p>
              <p className="mt-0.5 text-xs font-medium text-[#F4F1EA] sm:mt-1 sm:text-sm">
                18 Fraser Road, Patna
              </p>
            </div>
          </div>

          {/* End-of-page scroll trigger cue */}
          <div className="mt-4 flex justify-center border-t border-white/5 pt-3">
            <button
              type="button"
              onClick={triggerMenuOnce}
              className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-[#E0A94F] transition-colors hover:text-[#F4F1EA] cursor-pointer"
            >
              <span>Scroll down at page end to open the Plate Menu</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
