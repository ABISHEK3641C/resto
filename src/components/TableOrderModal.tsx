import { CheckCircle2, ChefHat, Minus, Plus, UtensilsCrossed, X } from 'lucide-react';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { useFirebase } from '../context/FirebaseContext';
import { db } from '../lib/firebase';
import {
  loadLocalTableOrders,
  subscribeLiveSync,
  TableOrderRecord,
  TableOrderStatus,
  updateLocalTableOrderStatus,
  upsertLocalTableOrder,
} from '../lib/tableOrderStore';

interface TableOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableNumber: number;
  onChangeTableNumber: (table: number) => void;
  cartQuantities: Record<string, number>;
  onUpdateCartQty: (dishId: string, delta: number) => void;
  onClearCart: () => void;
}

function getOrderStatusText(status: TableOrderStatus) {
  switch (status) {
    case 'preparing':
      return { label: 'Preparing in Chulha', cls: 'text-[#E0A94F] border-[#C89B54]/40 bg-[#C89B54]/12' };
    case 'ready':
      return { label: 'Ready to Serve', cls: 'text-[#6EE7B7] border-[#16A34A]/40 bg-[#16A34A]/12' };
    case 'served':
      return { label: 'Served at Table', cls: 'text-[#A39E93] border-white/15 bg-white/5' };
    case 'cancelled':
      return { label: 'Cancelled', cls: 'text-[#FCA5A5] border-[#DC2626]/40 bg-[#DC2626]/10' };
    default:
      return { label: 'Sent to Owner', cls: 'text-[#FBBF24] border-[#D97706]/40 bg-[#D97706]/10' };
  }
}

export function TableOrderModal({
  isOpen,
  onClose,
  tableNumber,
  onChangeTableNumber,
  cartQuantities,
  onUpdateCartQty,
  onClearCart,
}: TableOrderModalProps) {
  const { dishes } = useFirebase();

  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [tableOrders, setTableOrders] = useState<TableOrderRecord[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const sync = () => {
      const all = loadLocalTableOrders().filter((o) => o.tableNumber === tableNumber);
      all.sort((a, b) => b.createdAtMs - a.createdAtMs);
      setTableOrders(all);
    };
    sync();
    const unsubLocal = subscribeLiveSync(sync);

    // Also listen to Firestore status updates for this table's recent orders (cross-device sync)
    const activeIds = loadLocalTableOrders()
      .filter((o) => o.tableNumber === tableNumber && !o.orderId.startsWith('ord-demo-'))
      .slice(0, 4)
      .map((o) => o.orderId);

    const unsubsRemote = activeIds.map((orderId) =>
      onSnapshot(
        doc(db, 'tableOrders', orderId),
        (snap) => {
          if (!snap.exists()) return;
          const remoteStatus = snap.data()?.status as TableOrderStatus | undefined;
          if (remoteStatus) {
            updateLocalTableOrderStatus(orderId, remoteStatus);
          }
        },
        () => {
          // Ignore snapshot permission/offline error silently
        },
      ),
    );

    return () => {
      unsubLocal();
      unsubsRemote.forEach((unsub) => unsub());
    };
  }, [isOpen, tableNumber, sentMessage]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cartItems = dishes
    .filter((d) => (cartQuantities[d.id] || 0) > 0)
    .map((d) => ({
      dish: d,
      qty: cartQuantities[d.id],
      lineTotal: d.price * cartQuantities[d.id],
    }));

  const totalAmount = cartItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const totalQty = cartItems.reduce((sum, item) => sum + item.qty, 0);

  const handleSendOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) {
      setError('Add at least one dish from the Plate Menu to order for this table.');
      return;
    }

    setError(null);
    setSubmitting(true);

    const now = Date.now();
    const orderId = `ord-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const cleanNote = note.trim().slice(0, 300);

    const itemsPayload = cartItems.slice(0, 20).map((item) => ({
      name: item.dish.name.slice(0, 100),
      qty: item.qty,
      price: item.dish.price,
    }));

    const localRecord: TableOrderRecord = {
      orderId,
      tableNumber,
      items: itemsPayload,
      totalAmount,
      note: cleanNote,
      status: 'pending',
      createdAtMs: now,
      updatedAtMs: now,
    };

    // Always persist & broadcast immediately so Demo Owner & Table stay synced in real time
    upsertLocalTableOrder(localRecord);

    // Also persist to Cloud Firestore when online
    try {
      await setDoc(doc(db, 'tableOrders', orderId), {
        orderId,
        tableNumber,
        items: itemsPayload,
        totalAmount,
        note: cleanNote,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Firestore order sync fallback to local channel:', err);
    } finally {
      setSubmitting(false);
    }

    setNote('');
    onClearCart();
    setSentMessage(
      `Order sent to kitchen for Table ${String(tableNumber).padStart(2, '0')} (${totalQty} items).`,
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="table-order-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="relative max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-[#C89B54]/25 bg-[#151412] p-5 shadow-2xl sm:rounded-xl sm:p-7">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden"
        />

        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3.5">
          <div>
            <p className="text-xs font-medium text-[#E0A94F]">Dine-In Table Service</p>
            <h2
              id="table-order-modal-title"
              className="mt-1 font-serif text-2xl font-medium text-[#F4F1EA] sm:text-3xl"
            >
              Table {String(tableNumber).padStart(2, '0')} Kitchen Order
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close table order drawer"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-md border border-white/15 text-[#A39E93] transition-colors hover:text-[#F4F1EA] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Table Picker */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0F0F0E] px-3.5 py-2.5">
          <label htmlFor="modal-table-select" className="text-xs font-medium text-[#C7C2B7]">
            Active Dining Table
          </label>
          <select
            id="modal-table-select"
            value={tableNumber}
            onChange={(e) => {
              onChangeTableNumber(Number(e.target.value));
              setSentMessage(null);
            }}
            className="min-h-[38px] rounded-md border border-[#C89B54]/40 bg-[#151412] px-3 py-1 font-mono text-xs font-semibold text-[#E0A94F] tabular-nums focus:outline-none"
          >
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((num) => (
              <option key={num} value={num}>
                Table {String(num).padStart(2, '0')}
              </option>
            ))}
          </select>
        </div>

        {sentMessage && (
          <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-[#16A34A]/40 bg-[#16A34A]/10 p-3.5 text-xs text-[#6EE7B7]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{sentMessage}</span>
          </div>
        )}

        {/* Current Tray */}
        <form onSubmit={handleSendOrder} className="mt-4 space-y-4">
          {cartItems.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#0F0F0E] p-6 text-center">
              <UtensilsCrossed className="mx-auto h-6 w-6 text-[#C89B54]" />
              <p className="mt-2 font-serif text-lg text-[#F4F1EA]">
                Your Table Tray is Empty
              </p>
              <p className="mt-1 text-xs text-[#A39E93]">
                Select any Bihari dish on the Plate Menu and tap &ldquo;Add to Table{' '}
                {String(tableNumber).padStart(2, '0')}&rdquo;.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#0F0F0E]">
              {cartItems.map(({ dish, qty, lineTotal }) => (
                <div
                  key={dish.id}
                  className="flex items-center justify-between gap-3 p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={dish.imageUrl}
                      alt={dish.name}
                      referrerPolicy="no-referrer"
                      className="h-11 w-11 rounded-full border border-[#C89B54]/30 object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-serif text-base font-medium text-[#F4F1EA]">
                        {dish.name}
                      </p>
                      <p className="font-mono text-xs text-[#A39E93] tabular-nums">
                        ₹{dish.price} × {qty} = ₹{lineTotal.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Decrease ${dish.name}`}
                      onClick={() => onUpdateCartQty(dish.id, -1)}
                      className="flex h-8 w-8 items-center justify-center rounded border border-white/15 bg-[#151412] text-[#F4F1EA] hover:border-[#C89B54] cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center font-mono text-xs font-semibold text-[#E0A94F] tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${dish.name}`}
                      onClick={() => onUpdateCartQty(dish.id, 1)}
                      className="flex h-8 w-8 items-center justify-center rounded border border-white/15 bg-[#151412] text-[#F4F1EA] hover:border-[#C89B54] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between px-4 py-3 text-sm font-medium">
                <span className="text-[#C7C2B7]">Table Total ({totalQty} items)</span>
                <span className="font-mono text-base font-semibold text-[#E0A94F] tabular-nums">
                  ₹{totalAmount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          )}

          {cartItems.length > 0 && (
            <>
              <div>
                <label htmlFor="order-note" className="block text-xs font-medium text-[#C7C2B7]">
                  Kitchen Instruction for Table {String(tableNumber).padStart(2, '0')} (Optional)
                </label>
                <input
                  id="order-note"
                  type="text"
                  maxLength={300}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Extra desi ghee, less spicy, serve litti hot..."
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3.5 py-2.5 text-base text-[#F4F1EA] placeholder:text-[#69655D] focus:border-[#C89B54] focus:outline-none sm:text-sm"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-[#E88A7A]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-[#C89B54] px-6 py-2.5 text-sm font-semibold text-[#0F0F0E] transition-colors hover:bg-[#DFB26A] disabled:opacity-60 cursor-pointer"
              >
                <ChefHat className="h-4 w-4" />
                <span>
                  {submitting
                    ? 'Sending to Kitchen...'
                    : `Send Order for Table ${String(tableNumber).padStart(2, '0')} · ₹${totalAmount.toLocaleString('en-IN')}`}
                </span>
              </button>
            </>
          )}
        </form>

        {/* Live Order Status Tracker for Active Table */}
        {tableOrders.length > 0 && (
          <div className="mt-6 border-t border-white/10 pt-5">
            <p className="text-xs font-medium text-[#E0A94F]">
              Live Kitchen Updates · Table {String(tableNumber).padStart(2, '0')}
            </p>
            <div className="mt-2.5 space-y-2.5">
              {tableOrders.slice(0, 4).map((ord) => {
                const st = getOrderStatusText(ord.status);
                return (
                  <div
                    key={ord.orderId}
                    className="rounded-lg border border-white/10 bg-[#0F0F0E] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[#D6D1C7] tabular-nums">
                        ₹{ord.totalAmount.toLocaleString('en-IN')} · {ord.items.length}{' '}
                        {ord.items.length === 1 ? 'dish' : 'dishes'}
                      </span>
                      <span className={`rounded border px-2 py-0.5 text-[11px] font-medium ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#A39E93]">
                      {ord.items.map((i) => `${i.name} × ${i.qty}`).join(' · ')}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
