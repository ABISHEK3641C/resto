import {
  ChevronLeft,
  ChevronRight,
  Disc3,
  Hand,
  LayoutGrid,
  Minus,
  Plus,
  UtensilsCrossed,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFirebase } from '../context/FirebaseContext';
import { DishItem } from '../data/restaurantData';

interface PlateMenuViewProps {
  tableNumber: number;
  qrDetectedTable?: boolean;
  onChangeTableNumber: (table: number) => void;
  cartQuantities: Record<string, number>;
  onUpdateCartQty: (dishId: string, delta: number) => void;
  onOpenTableOrder: () => void;
}

function DishMotifSvg({ motif }: { motif: DishItem['motif'] }) {
  switch (motif) {
    case 'lotus':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11 text-[#C89B54]" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M32 12C37 22 39 32 32 46C25 32 27 22 32 12Z" />
          <path d="M32 46C21 41 16 32 18 20C25 23 29 31 32 46Z" strokeOpacity="0.8" />
          <path d="M32 46C43 41 48 32 46 20C39 23 35 31 32 46Z" strokeOpacity="0.8" />
        </svg>
      );
    case 'tandoor':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11 text-[#C89B54]" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M32 11C39 21 46 27 46 38C46 47 39.7 53 32 53C24.3 53 18 47 18 38C18 29 24 24 27 18C29 22 31 24 32 24C32 18 32 14 32 11Z" />
        </svg>
      );
    case 'handi':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11 text-[#C89B54]" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M21 24H43L48 31C50 39 45 49 32 49C19 49 14 39 16 31L21 24Z" />
          <path d="M19 24C19 20 24 18 32 18C40 18 45 20 45 24" />
        </svg>
      );
    case 'mithai':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11 text-[#C89B54]" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M32 10L52 32L32 54L12 32L32 10Z" />
        </svg>
      );
    case 'chai':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11 text-[#C89B54]" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M18 26H46L42 46C41 49 38 51 32 51C26 51 23 49 22 46L18 26Z" />
        </svg>
      );
  }
}

export function PlateMenuView({
  tableNumber,
  qrDetectedTable = false,
  onChangeTableNumber,
  cartQuantities,
  onUpdateCartQty,
  onOpenTableOrder,
}: PlateMenuViewProps) {
  const { dishes } = useFirebase();
  const totalDishes = dishes.length;
  const stepAngle = 360 / totalDishes;

  const [viewMode, setViewMode] = useState<'plate' | 'grid'>('plate');
  const [activeIndex, setActiveIndex] = useState(0);
  const [dialRotation, setDialRotation] = useState(0);
  const [liveDragDeg, setLiveDragDeg] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [spinDirection, setSpinDirection] = useState<1 | -1>(1);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const wheelAccumRef = useRef(0);
  const lastStepTimeRef = useRef(0);
  const plateStageRef = useRef<HTMLDivElement | null>(null);
  const platterThumbRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const dragStateRef = useRef<{
    pointerId: number | null;
    lastAngleDeg: number;
    lastX: number;
    accumDeg: number;
  }>({
    pointerId: null,
    lastAngleDeg: 0,
    lastX: 0,
    accumDeg: 0,
  });

  const safeIndex = activeIndex % totalDishes;
  const activeDish = dishes[safeIndex];
  const activeDishQty = cartQuantities[activeDish.id] || 0;

  const totalCartItems = dishes.reduce((sum, d) => sum + (cartQuantities[d.id] || 0), 0);
  const totalCartAmount = dishes.reduce(
    (sum, d) => sum + (cartQuantities[d.id] || 0) * d.price,
    0,
  );

  useEffect(() => {
    if (activeIndex >= totalDishes) {
      setActiveIndex(0);
    }
  }, [activeIndex, totalDishes]);

  useEffect(() => {
    platterThumbRefs.current[activeDish.id]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [activeDish.id]);

  const stepDish = useCallback(
    (delta: number) => {
      if (delta === 0) return;
      setSpinDirection(delta > 0 ? 1 : -1);
      setActiveIndex((prev) => (((prev + delta) % totalDishes) + totalDishes) % totalDishes);
      setDialRotation((prev) => prev - delta * stepAngle);
    },
    [stepAngle, totalDishes],
  );

  const jumpToIndex = useCallback(
    (targetIndex: number) => {
      if (targetIndex === safeIndex) return;
      let diff = targetIndex - safeIndex;
      if (diff > totalDishes / 2) diff -= totalDishes;
      if (diff < -totalDishes / 2) diff += totalDishes;

      setSpinDirection(diff >= 0 ? 1 : -1);
      setActiveIndex(targetIndex);
      setDialRotation((prev) => prev - diff * stepAngle);
    },
    [safeIndex, stepAngle, totalDishes],
  );

  useEffect(() => {
    if (viewMode !== 'plate') return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const now = performance.now();
      const dominantDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;

      if (Math.abs(dominantDelta) < 2) return;

      wheelAccumRef.current += dominantDelta;

      if (now - lastStepTimeRef.current < 240) {
        return;
      }

      if (wheelAccumRef.current >= 44) {
        lastStepTimeRef.current = now;
        wheelAccumRef.current = 0;
        stepDish(1);
      } else if (wheelAccumRef.current <= -44) {
        lastStepTimeRef.current = now;
        wheelAccumRef.current = 0;
        stepDish(-1);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        stepDish(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        stepDish(-1);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [stepDish, viewMode]);

  const getPointerAngle = (clientX: number, clientY: number) => {
    const el = plateStageRef.current;
    if (!el) return { angle: 0, radius: 0 };
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    return {
      angle: Math.atan2(dy, dx) * (180 / Math.PI),
      radius: Math.hypot(dx, dy),
    };
  };

  const handlePlatePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;

    const { angle } = getPointerAngle(e.clientX, e.clientY);
    dragStateRef.current = {
      pointerId: e.pointerId,
      lastAngleDeg: angle,
      lastX: e.clientX,
      accumDeg: 0,
    };
    setIsDragging(true);
    setLiveDragDeg(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePlatePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || dragStateRef.current.pointerId !== e.pointerId) return;

    const { angle, radius } = getPointerAngle(e.clientX, e.clientY);
    let deltaDeg = 0;

    if (radius > 24) {
      deltaDeg = angle - dragStateRef.current.lastAngleDeg;
      if (deltaDeg > 180) deltaDeg -= 360;
      if (deltaDeg < -180) deltaDeg += 360;
    } else {
      deltaDeg = (e.clientX - dragStateRef.current.lastX) * 0.65;
    }

    dragStateRef.current.lastAngleDeg = angle;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.accumDeg += deltaDeg;

    setLiveDragDeg(dragStateRef.current.accumDeg);
  };

  const finishPlateDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || dragStateRef.current.pointerId !== e.pointerId) return;

    const totalDragged = dragStateRef.current.accumDeg;
    dragStateRef.current.pointerId = null;
    setIsDragging(false);
    setLiveDragDeg(0);

    if (Math.abs(totalDragged) >= 10) {
      let steps = Math.round(-totalDragged / stepAngle);
      if (steps === 0) {
        steps = totalDragged < 0 ? 1 : -1;
      }
      stepDish(steps);
    }
  };

  const currentRotation = dialRotation + liveDragDeg;

  return (
    <section className="mx-auto flex h-full w-full max-w-[1440px] flex-col justify-between overflow-hidden px-4 py-2.5 sm:px-8 sm:py-4 lg:px-12 lg:py-5">
      {/* Clean Top Controls Row: Table Selector + All Photos Toggle (No category name clutter) */}
      <div className="flex shrink-0 items-center justify-between gap-2 pb-1 sm:pb-2">
        <div className="flex items-center gap-2">
          <label htmlFor="plate-table-select" className="text-xs text-[#A39E93] whitespace-nowrap">
            Ordering for
          </label>
          <select
            id="plate-table-select"
            value={tableNumber}
            onChange={(e) => onChangeTableNumber(Number(e.target.value))}
            className="min-h-[38px] rounded-md border border-[#C89B54]/40 bg-[#191816] px-2.5 py-1 font-mono text-xs font-semibold text-[#E0A94F] tabular-nums focus:outline-none cursor-pointer"
          >
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((num) => (
              <option key={num} value={num}>
                Table {String(num).padStart(2, '0')}
              </option>
            ))}
          </select>
          {qrDetectedTable && (
            <span className="hidden text-[11px] font-medium text-[#6EE7B7] sm:inline whitespace-nowrap">
              · Detected from Table QR
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setViewMode((prev) => (prev === 'plate' ? 'grid' : 'plate'))}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-white/15 bg-[#191816] px-3 py-1.5 text-xs font-medium text-[#F4F1EA] transition-colors hover:border-[#C89B54] hover:text-[#E0A94F] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {viewMode === 'plate' ? (
            <>
              <LayoutGrid className="h-3.5 w-3.5 text-[#E0A94F]" />
              <span className="tabular-nums">All {totalDishes} Photos</span>
            </>
          ) : (
            <>
              <Disc3 className="h-3.5 w-3.5 text-[#E0A94F]" />
              <span>Plate View</span>
            </>
          )}
        </button>
      </div>

      {viewMode === 'grid' ? (
        /* Full-Menu Photographed Grid View */
        <div className="min-h-0 flex-1 overflow-y-auto py-4 pr-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {dishes.map((dish, idx) => {
              const qty = cartQuantities[dish.id] || 0;
              const isCurrent = idx === safeIndex;
              return (
                <div
                  key={dish.id}
                  className={`group flex flex-col overflow-hidden rounded-xl border bg-[#151412] transition-colors ${
                    isCurrent ? 'border-[#C89B54]' : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      jumpToIndex(idx);
                      setViewMode('plate');
                    }}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[#0F0F0E] text-left cursor-pointer"
                  >
                    <img
                      src={dish.imageUrl}
                      alt={dish.name}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent"
                    />
                    <span className="absolute bottom-2.5 left-3 font-mono text-[11px] text-[#E0A94F] tabular-nums">
                      {dish.courseNumber} · {dish.categoryName}
                    </span>
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-serif text-lg font-medium text-[#F4F1EA]">
                          {dish.name}
                        </h3>
                        <span className="font-mono text-sm font-medium text-[#E0A94F] tabular-nums shrink-0">
                          ₹{dish.price}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-[#A39E93]">{dish.subtitle}</p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          jumpToIndex(idx);
                          setViewMode('plate');
                        }}
                        className="text-xs font-medium text-[#E0A94F] hover:underline cursor-pointer"
                      >
                        Open on Plate
                      </button>
                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => onUpdateCartQty(dish.id, 1)}
                          className="rounded-md border border-[#C89B54]/40 px-2.5 py-1 text-xs font-medium text-[#F4F1EA] hover:bg-[#C89B54] hover:text-[#0F0F0E] cursor-pointer"
                        >
                          + Add
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Remove ${dish.name}`}
                            onClick={() => onUpdateCartQty(dish.id, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded border border-white/15 bg-[#0F0F0E] text-[#F4F1EA] cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-semibold text-[#E0A94F] tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            aria-label={`Add ${dish.name}`}
                            onClick={() => onUpdateCartQty(dish.id, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded border border-white/15 bg-[#0F0F0E] text-[#F4F1EA] cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Signature Rotating Plate Stage */
        <>
          <div className="grid min-h-0 flex-1 grid-cols-1 items-center gap-2 py-1.5 sm:gap-4 sm:py-2 lg:grid-cols-12 lg:gap-10">
            {/* Hand-Rotatable Plate with Pre-Decoded Instant Photos */}
            <div className="order-1 flex flex-col items-center justify-center lg:order-2 lg:col-span-7">
              <div className="relative flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute h-[90%] w-[90%] rounded-full bg-[radial-gradient(circle,rgba(224,169,79,0.18)_0%,rgba(15,15,14,0)_72%)]"
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 z-30 flex flex-col items-center"
                >
                  <div className="h-3 w-0.5 bg-[#E0A94F]" />
                  <div className="h-1.5 w-1.5 rotate-45 bg-[#E0A94F]" />
                </div>

                <div
                  ref={plateStageRef}
                  onPointerDown={handlePlatePointerDown}
                  onPointerMove={handlePlatePointerMove}
                  onPointerUp={finishPlateDrag}
                  onPointerCancel={finishPlateDrag}
                  className="relative flex h-[min(48vw,198px)] w-[min(48vw,198px)] touch-none select-none items-center justify-center cursor-grab active:cursor-grabbing sm:h-[min(42vh,360px)] sm:w-[min(42vh,360px)] lg:h-[min(56vh,470px)] lg:w-[min(56vh,470px)]"
                >
                  {/* Rotating Outer Orbital Dial */}
                  <div
                    style={{
                      transform: `rotate(${currentRotation}deg)`,
                      transition: isDragging
                        ? 'none'
                        : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="absolute inset-0 rounded-full border border-[#C89B54]/25"
                  >
                    {dishes.map((dish, index) => {
                      const angle = index * stepAngle;
                      const isCurrent = index === safeIndex;
                      const isFirstOfCategory =
                        index === 0 ||
                        dishes[index - 1].categoryId !== dish.categoryId;

                      return (
                        <div
                          key={dish.id}
                          style={{ transform: `rotate(${angle}deg)` }}
                          className="pointer-events-none absolute inset-0"
                        >
                          <button
                            type="button"
                            onClick={() => jumpToIndex(index)}
                            aria-label={`Select ${dish.name}`}
                            style={{ transform: 'translateX(-50%)' }}
                            className="pointer-events-auto group absolute left-1/2 -top-3.5 flex h-8 w-8 items-center justify-center cursor-pointer focus-visible:outline-none"
                          >
                            <span
                              className={`block rounded-full transition-all duration-200 ${
                                isCurrent
                                  ? 'h-3 w-3 bg-[#E0A94F] shadow-[0_0_14px_rgba(224,169,79,0.9)]'
                                  : isFirstOfCategory
                                    ? 'h-2 w-2 bg-[#F4F1EA]/80 group-hover:bg-[#E0A94F]'
                                    : 'h-1.5 w-1.5 bg-white/35 group-hover:bg-[#E7E2D8]'
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Physical Ceramic Dinner Plate Container */}
                  <div className="relative flex h-[86%] w-[86%] items-center justify-center rounded-full bg-gradient-to-br from-[#332E28] via-[#1E1C19] to-[#121110] p-[3.5%] shadow-[0_24px_50px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.16)]">
                    <div
                      style={{
                        transform: `rotate(${currentRotation}deg)`,
                        transition: isDragging
                          ? 'none'
                          : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[2%] rounded-full border border-dashed border-[#E0A94F]/40"
                    />

                    {/* Inner Plate Well: ALL dish images pre-mounted & GPU-cached for 0ms instant switching */}
                    <div
                      style={{
                        transform: isDragging ? `rotate(${liveDragDeg * 0.45}deg)` : 'rotate(0deg)',
                        transition: isDragging
                          ? 'none'
                          : 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                      className="relative h-full w-full overflow-hidden rounded-full border border-[#C89B54]/20 bg-[#151412] shadow-[inset_0_8px_24px_rgba(0,0,0,0.65)]"
                    >
                      {dishes.map((dish, idx) => {
                        const isActive = idx === safeIndex;
                        const hasFailed = Boolean(failedImages[dish.id]);

                        return (
                          <div
                            key={dish.id}
                            aria-hidden={!isActive}
                            style={{
                              transition: 'opacity 180ms ease-out, transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
                            }}
                            className={`absolute inset-0 h-full w-full ${
                              isActive
                                ? 'z-10 opacity-100 scale-100'
                                : 'z-0 opacity-0 scale-95 pointer-events-none'
                            }`}
                          >
                            {!hasFailed ? (
                              <img
                                src={dish.imageUrl}
                                alt={`${dish.name} plated Bihari specialty`}
                                loading="eager"
                                decoding="sync"
                                draggable={false}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedImages((prev) => ({ ...prev, [dish.id]: true }))
                                }
                                className="pointer-events-none h-full w-full scale-[1.08] object-cover select-none"
                              />
                            ) : (
                              <div className="flex h-full w-full flex-col items-center justify-center bg-[#191816] p-6 text-center">
                                <DishMotifSvg motif={dish.motif} />
                                <p className="mt-2 font-serif text-lg text-[#F4F1EA]">
                                  {dish.name}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-20 rounded-full shadow-[inset_0_0_26px_rgba(0,0,0,0.38)]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#A39E93] sm:mt-3 sm:text-xs">
                <Hand className="h-3.5 w-3.5 text-[#E0A94F] shrink-0" />
                <span className="hidden sm:inline">
                  Drag plate with hand, scroll wheel, or tap any dish below
                </span>
                <span className="sm:hidden tabular-nums">
                  Turn plate with finger · {activeDish.courseNumber}/{totalDishes}
                </span>
              </div>
            </div>

            {/* Dish Info + Table Order Action Controls */}
            <div className="order-2 flex min-h-0 flex-col justify-between lg:order-1 lg:col-span-5 lg:justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDish.id}
                  initial={{ opacity: 0, y: spinDirection * 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: spinDirection * -6 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#E0A94F] sm:text-xs">
                    <span>{activeDish.categoryName}</span>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">
                      Course {activeDish.courseNumber}
                    </span>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <span className="text-[#A39E93] tabular-nums">Prep {activeDish.prepTime}</span>
                  </div>

                  <div className="mt-1 flex items-baseline justify-between gap-3 sm:mt-2">
                    <h2
                      className="font-serif font-medium leading-[1.08] tracking-tight text-[#F4F1EA] text-balance"
                      style={{ fontSize: 'clamp(1.4rem, 3vw, 2.75rem)' }}
                    >
                      {activeDish.name}
                    </h2>
                    <span className="font-mono text-lg font-medium text-[#E0A94F] tabular-nums lg:hidden shrink-0">
                      ₹{activeDish.price.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <p className="mt-0.5 text-xs font-medium text-[#D6D1C7] sm:mt-1 sm:text-sm">
                    {activeDish.subtitle}
                  </p>

                  <p className="mt-1.5 line-clamp-2 max-w-[54ch] text-xs leading-relaxed text-[#A39E93] sm:mt-3 sm:line-clamp-none sm:text-sm">
                    {activeDish.description}
                  </p>

                  <div className="mt-2.5 space-y-1 border-y border-white/10 py-2 text-[11px] sm:mt-4 sm:space-y-2 sm:py-3 sm:text-xs">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[#8C877D] shrink-0">Elements</span>
                      <span className="truncate text-right text-[#E7E2D8]">
                        {activeDish.elements.join(' · ')}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[#8C877D] shrink-0">Pairing</span>
                      <span className="truncate text-right text-[#D6D1C7]">
                        {activeDish.pairing}
                      </span>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Thumb-Zone Table Order Bar */}
              <div className="mt-2.5 flex items-center justify-between gap-2 sm:mt-4 sm:gap-4">
                <div className="flex items-center gap-2 sm:gap-3">
                  <span className="hidden font-mono text-2xl font-medium text-[#F4F1EA] tabular-nums lg:inline">
                    ₹{activeDish.price.toLocaleString('en-IN')}
                  </span>

                  {activeDishQty === 0 ? (
                    <button
                      type="button"
                      onClick={() => onUpdateCartQty(activeDish.id, 1)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[#C89B54]/60 bg-[#C89B54]/12 px-3.5 py-2 text-xs font-semibold text-[#E0A94F] transition-colors duration-150 hover:bg-[#C89B54] hover:text-[#0F0F0E] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B54]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add to Table {String(tableNumber).padStart(2, '0')}</span>
                    </button>
                  ) : (
                    <div className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[#C89B54] bg-[#C89B54]/15 px-2 py-1">
                      <button
                        type="button"
                        aria-label={`Remove ${activeDish.name}`}
                        onClick={() => onUpdateCartQty(activeDish.id, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded bg-[#151412] text-[#F4F1EA] hover:text-[#E0A94F] cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[20px] text-center font-mono text-xs font-semibold text-[#E0A94F] tabular-nums">
                        {activeDishQty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Add more ${activeDish.name}`}
                        onClick={() => onUpdateCartQty(activeDish.id, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded bg-[#151412] text-[#F4F1EA] hover:text-[#E0A94F] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {totalCartItems > 0 && (
                    <button
                      type="button"
                      onClick={onOpenTableOrder}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md bg-[#C89B54] px-3 py-2 text-xs font-semibold text-[#0F0F0E] transition-colors hover:bg-[#DFB26A] whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
                    >
                      <UtensilsCrossed className="h-3.5 w-3.5" />
                      <span>
                        Order ({totalCartItems}) · ₹{totalCartAmount.toLocaleString('en-IN')}
                      </span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label="Previous dish on plate"
                    onClick={() => stepDish(-1)}
                    className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#171614] text-[#F4F1EA] transition-colors duration-150 hover:border-[#C89B54] hover:text-[#C89B54] active:scale-95 cursor-pointer sm:h-11 sm:w-11"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next dish on plate"
                    onClick={() => stepDish(1)}
                    className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#171614] text-[#F4F1EA] transition-colors duration-150 hover:border-[#C89B54] hover:text-[#C89B54] active:scale-95 cursor-pointer sm:h-11 sm:w-11"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Circular Plate Photo Strip */}
          <div className="no-scrollbar flex shrink-0 items-center gap-2.5 overflow-x-auto border-t border-white/10 pt-2.5 pb-0.5 sm:justify-center sm:gap-3 sm:pt-3">
            {dishes.map((dish, idx) => {
              const active = idx === safeIndex;
              const qty = cartQuantities[dish.id] || 0;
              return (
                <button
                  key={dish.id}
                  ref={(el) => {
                    platterThumbRefs.current[dish.id] = el;
                  }}
                  type="button"
                  aria-label={`View ${dish.name}`}
                  onClick={() => jumpToIndex(idx)}
                  className="group relative flex shrink-0 flex-col items-center gap-1 cursor-pointer focus-visible:outline-none"
                >
                  <div
                    className={`h-10 w-10 overflow-hidden rounded-full border-2 transition-all duration-200 sm:h-11 sm:w-11 ${
                      active
                        ? 'scale-105 border-[#E0A94F] shadow-[0_0_12px_rgba(224,169,79,0.5)]'
                        : 'border-white/15 opacity-70 hover:opacity-100 hover:border-white/40'
                    }`}
                  >
                    <img
                      src={dish.imageUrl}
                      alt={dish.name}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  {qty > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C89B54] px-1 font-mono text-[10px] font-bold text-[#0F0F0E] tabular-nums">
                      {qty}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
