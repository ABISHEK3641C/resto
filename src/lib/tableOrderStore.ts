import { DishItem } from '../data/restaurantData';

export type TableOrderStatus = 'pending' | 'preparing' | 'ready' | 'served' | 'cancelled';

export interface TableOrderItem {
  dishId?: string;
  name: string;
  qty: number;
  price: number;
}

export interface TableOrderRecord {
  orderId: string;
  tableNumber: number;
  items: TableOrderItem[];
  totalAmount: number;
  note: string;
  status: TableOrderStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface LocalDishRecord extends DishItem {
  isAvailable: boolean;
  sortOrder: number;
  fromDatabase?: boolean;
}

const ORDERS_STORAGE_KEY = 'magadh_table_orders_v1';
const DEMO_DISHES_KEY = 'magadh_demo_dishes_v1';
const DEMO_SETTINGS_KEY = 'magadh_demo_settings_v1';
const DEMO_OWNER_SESSION_KEY = 'magadh_demo_owner_session_v1';
const CHANNEL_NAME = 'magadh_live_sync';

const channel =
  typeof window !== 'undefined' && 'BroadcastChannel' in window
    ? new BroadcastChannel(CHANNEL_NAME)
    : null;

function notifySync(type: string) {
  try {
    channel?.postMessage({ type, ts: Date.now() });
    window.dispatchEvent(new CustomEvent('magadh-sync', { detail: { type } }));
  } catch {
    // Ignore broadcast failure in restricted frames
  }
}

export function subscribeLiveSync(callback: () => void): () => void {
  const onChannel = () => callback();
  const onStorage = (e: StorageEvent) => {
    if (
      e.key === ORDERS_STORAGE_KEY ||
      e.key === DEMO_DISHES_KEY ||
      e.key === DEMO_SETTINGS_KEY
    ) {
      callback();
    }
  };
  const onCustom = () => callback();

  channel?.addEventListener('message', onChannel);
  window.addEventListener('storage', onStorage);
  window.addEventListener('magadh-sync', onCustom);

  return () => {
    channel?.removeEventListener('message', onChannel);
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('magadh-sync', onCustom);
  };
}

export function loadLocalTableOrders(): TableOrderRecord[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TableOrderRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalTableOrders(orders: TableOrderRecord[]) {
  try {
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    notifySync('orders');
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertLocalTableOrder(order: TableOrderRecord) {
  const existing = loadLocalTableOrders();
  const idx = existing.findIndex((o) => o.orderId === order.orderId);
  if (idx >= 0) {
    existing[idx] = order;
  } else {
    existing.unshift(order);
  }
  saveLocalTableOrders(existing);
}

export function updateLocalTableOrderStatus(orderId: string, status: TableOrderStatus) {
  const existing = loadLocalTableOrders();
  const updated = existing.map((o) =>
    o.orderId === orderId ? { ...o, status, updatedAtMs: Date.now() } : o,
  );
  saveLocalTableOrders(updated);
}

export function removeLocalTableOrder(orderId: string) {
  const existing = loadLocalTableOrders();
  saveLocalTableOrders(existing.filter((o) => o.orderId !== orderId));
}

export function seedInitialDemoOrdersIfEmpty(): TableOrderRecord[] {
  const existing = loadLocalTableOrders();
  if (existing.length > 0) return existing;

  const now = Date.now();
  const seeded: TableOrderRecord[] = [
    {
      orderId: 'ord-demo-t1',
      tableNumber: 1,
      items: [
        { name: 'Sattu-Aloo Tikki & Lachha Paratha', qty: 2, price: 460 },
        { name: 'Aam Panna & Jeera Sattu Cooler', qty: 2, price: 290 },
      ],
      totalAmount: 1500,
      note: 'Extra pudina chutney for Table 1',
      status: 'preparing',
      createdAtMs: now - 420000,
      updatedAtMs: now - 180000,
    },
    {
      orderId: 'ord-demo-t4',
      tableNumber: 4,
      items: [
        { name: 'Desi Ghee Litti Chokha', qty: 1, price: 420 },
        { name: 'Champaran Ahuna Handi Mutton', qty: 1, price: 980 },
      ],
      totalAmount: 1400,
      note: 'Medium spice, extra desi ghee on litti',
      status: 'pending',
      createdAtMs: now - 120000,
      updatedAtMs: now - 120000,
    },
  ];
  saveLocalTableOrders(seeded);
  return seeded;
}

export function loadDemoDishesOverride(): LocalDishRecord[] | null {
  try {
    const raw = window.localStorage.getItem(DEMO_DISHES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalDishRecord[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDemoDishesOverride(dishes: LocalDishRecord[]) {
  try {
    window.localStorage.setItem(DEMO_DISHES_KEY, JSON.stringify(dishes));
    notifySync('dishes');
  } catch {
    // Ignore storage error
  }
}

export function loadDemoSettingsOverride(): {
  serviceStatus: 'open' | 'busy' | 'private_event' | 'closed';
  dinnerHours: string;
  todaysNote: string;
} | null {
  try {
    const raw = window.localStorage.getItem(DEMO_SETTINGS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveDemoSettingsOverride(settings: {
  serviceStatus: 'open' | 'busy' | 'private_event' | 'closed';
  dinnerHours: string;
  todaysNote: string;
}) {
  try {
    window.localStorage.setItem(DEMO_SETTINGS_KEY, JSON.stringify(settings));
    notifySync('settings');
  } catch {
    // Ignore storage error
  }
}

export function loadDemoOwnerSession(): boolean {
  try {
    return window.localStorage.getItem(DEMO_OWNER_SESSION_KEY) === 'active';
  } catch {
    return false;
  }
}

export function saveDemoOwnerSession(active: boolean) {
  try {
    if (active) {
      window.localStorage.setItem(DEMO_OWNER_SESSION_KEY, 'active');
    } else {
      window.localStorage.removeItem(DEMO_OWNER_SESSION_KEY);
    }
  } catch {
    // Ignore storage error
  }
}

const SCANNED_TABLE_KEY = 'magadh_active_table_v1';

export function loadScannedTableSession(): number | null {
  try {
    const raw = window.sessionStorage.getItem(SCANNED_TABLE_KEY);
    const num = Number(raw);
    return Number.isInteger(num) && num >= 1 && num <= 12 ? num : null;
  } catch {
    return null;
  }
}

export function saveScannedTableSession(tableNumber: number) {
  try {
    if (Number.isInteger(tableNumber) && tableNumber >= 1 && tableNumber <= 12) {
      window.sessionStorage.setItem(SCANNED_TABLE_KEY, String(tableNumber));
    }
  } catch {
    // Ignore storage error
  }
}

let audioCtxRef: AudioContext | null = null;

export function playKitchenOrderChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef) {
      audioCtxRef = new AudioCtx();
    }
    if (audioCtxRef.state === 'suspended') {
      void audioCtxRef.resume();
    }
    const now = audioCtxRef.currentTime;
    const notes = [659.25, 880]; // Brass kitchen bell E5 -> A5
    notes.forEach((freq, idx) => {
      if (!audioCtxRef) return;
      const osc = audioCtxRef.createOscillator();
      const gain = audioCtxRef.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(audioCtxRef.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.48);
    });
  } catch {
    // Ignore autoplay restriction before user interaction
  }
}

const preloadedUrls = new Set<string>();

export function preloadDishImages(urls: string[]) {
  if (typeof window === 'undefined') return;
  urls.forEach((url) => {
    if (!url || preloadedUrls.has(url)) return;
    preloadedUrls.add(url);
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.src = url;
    if (typeof img.decode === 'function') {
      void img.decode().catch(() => {
        // Ignore decode warning for in-flight image
      });
    }
  });
}
