import {
  ArrowLeft,
  BellRing,
  ChefHat,
  Clock,
  Lock,
  LogIn,
  LogOut,
  Plus,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEMO_OWNER_EMAIL,
  DEMO_OWNER_PIN,
  PRIMARY_OWNER_EMAIL,
  RestaurantDish,
  RestaurantSettingsData,
  useFirebase,
} from '../context/FirebaseContext';
import {
  CategoryId,
  DishItem,
  MENU_CATEGORIES,
  MENU_DISHES,
  RESTAURANT_IMAGES,
} from '../data/restaurantData';
import { db } from '../lib/firebase';
import {
  loadLocalTableOrders,
  playKitchenOrderChime,
  removeLocalTableOrder,
  saveDemoDishesOverride,
  saveDemoSettingsOverride,
  seedInitialDemoOrdersIfEmpty,
  subscribeLiveSync,
  TableOrderRecord,
  TableOrderStatus,
  updateLocalTableOrderStatus,
} from '../lib/tableOrderStore';
import { TableQrCodesPanel } from './TableQrCodesPanel';

interface OwnerPortalViewProps {
  onExitOwnerMode: () => void;
}

type OwnerTab = 'orders' | 'qr' | 'menu' | 'settings';
type StatusFilter = 'all' | 'pending' | 'preparing' | 'ready' | 'served';

const DISH_IMAGE_OPTIONS = [
  { label: 'Litti Chokha', url: RESTAURANT_IMAGES.littiChokha },
  { label: 'Champaran Handi Mutton', url: RESTAURANT_IMAGES.champaranHandi },
  { label: 'Bihari Boti & Kachori', url: RESTAURANT_IMAGES.botiKachori },
  { label: 'Sattu-Aloo Tikki & Paratha', url: RESTAURANT_IMAGES.sattuTikki },
  { label: 'Palak Patta Chaat', url: RESTAURANT_IMAGES.palakChaat },
  { label: 'Chulha Paneer & Tikka', url: RESTAURANT_IMAGES.tandoorPaneer },
  { label: 'Desi Murgh & Naan', url: RESTAURANT_IMAGES.murghNaan },
  { label: 'Shahi Handi Biryani', url: RESTAURANT_IMAGES.shahiBiryani },
  { label: 'Silao Khaja & Thekua', url: RESTAURANT_IMAGES.silaoKhaja },
  { label: 'Khoya Gulab Jamun', url: RESTAURANT_IMAGES.khoyaJamun },
  { label: 'Aam Panna & Sattu Cooler', url: RESTAURANT_IMAGES.aamPannaSattu },
  { label: 'Smoked Masala Chai', url: RESTAURANT_IMAGES.masalaChai },
];

function getOrderStatusStyle(status: TableOrderStatus) {
  switch (status) {
    case 'preparing':
      return 'text-[#E0A94F] border-[#C89B54]/40 bg-[#C89B54]/12';
    case 'ready':
      return 'text-[#6EE7B7] border-[#16A34A]/40 bg-[#16A34A]/10';
    case 'served':
      return 'text-[#A39E93] border-white/15 bg-white/5';
    case 'cancelled':
      return 'text-[#F87171] border-[#DC2626]/40 bg-[#DC2626]/10';
    default:
      return 'text-[#FBBF24] border-[#D97706]/40 bg-[#D97706]/10';
  }
}

function getOrderStatusLabel(status: TableOrderStatus) {
  switch (status) {
    case 'preparing':
      return 'Preparing';
    case 'ready':
      return 'Ready';
    case 'served':
      return 'Served';
    case 'cancelled':
      return 'Cancelled';
    default:
      return 'New Order';
  }
}

export function OwnerPortalView({ onExitOwnerMode }: OwnerPortalViewProps) {
  const {
    authReady,
    user,
    isOwner,
    isDemoOwner,
    isGoogleOwner,
    authBusy,
    authError,
    allDishesForOwner,
    dishesLoadedFromDb,
    settings,
    signInWithGoogle,
    signInDemoOwner,
    signOutUser,
    clearAuthError,
    refreshDishes,
    refreshSettings,
  } = useFirebase();

  const [demoEmail, setDemoEmail] = useState(DEMO_OWNER_EMAIL);
  const [demoPassword, setDemoPassword] = useState(DEMO_OWNER_PIN);

  const [activeTab, setActiveTab] = useState<OwnerTab>('orders');
  const [orders, setOrders] = useState<TableOrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [incomingOrderAlert, setIncomingOrderAlert] = useState<TableOrderRecord | null>(null);
  const [soundAlertEnabled, setSoundAlertEnabled] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const knownPendingIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedInitialOrdersRef = useRef(false);

  // Menu management state
  const [syncingMenu, setSyncingMenu] = useState(false);
  const [showAddDish, setShowAddDish] = useState(false);
  const [editingPrices, setEditingPrices] = useState<Record<string, string>>({});
  const [newDishName, setNewDishName] = useState('');
  const [newDishCategory, setNewDishCategory] = useState<CategoryId>('litti-chulha');
  const [newDishPrice, setNewDishPrice] = useState('450');
  const [newDishPrep, setNewDishPrep] = useState('15 min');
  const [newDishSubtitle, setNewDishSubtitle] = useState('');
  const [newDishDescription, setNewDishDescription] = useState('');
  const [newDishElements, setNewDishElements] = useState('Roasted Sattu, Desi Ghee, Mint Chutney');
  const [newDishPairing, setNewDishPairing] = useState('Aam Panna & Jeera Sattu Cooler');
  const [newDishImage, setNewDishImage] = useState(DISH_IMAGE_OPTIONS[0].url);
  const [savingDish, setSavingDish] = useState(false);

  // Kitchen settings state
  const [serviceStatus, setServiceStatus] = useState<RestaurantSettingsData['serviceStatus']>(
    settings.serviceStatus,
  );
  const [dinnerHours, setDinnerHours] = useState(settings.dinnerHours);
  const [todaysNote, setTodaysNote] = useState(settings.todaysNote);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setServiceStatus(settings.serviceStatus);
    setDinnerHours(settings.dinnerHours);
    setTodaysNote(settings.todaysNote);
  }, [settings]);

  const showToast = useCallback((msg: string) => {
    setActionFeedback(msg);
    window.setTimeout(() => {
      setActionFeedback((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const handleIncomingOrdersDetection = useCallback(
    (list: TableOrderRecord[]) => {
      const pendingOrders = list.filter((o) => o.status === 'pending');
      if (!hasLoadedInitialOrdersRef.current) {
        hasLoadedInitialOrdersRef.current = true;
        pendingOrders.forEach((o) => knownPendingIdsRef.current.add(o.orderId));
        return;
      }
      const brandNew = pendingOrders.find((o) => !knownPendingIdsRef.current.has(o.orderId));
      pendingOrders.forEach((o) => knownPendingIdsRef.current.add(o.orderId));
      if (brandNew) {
        setIncomingOrderAlert(brandNew);
        if (soundAlertEnabled) {
          playKitchenOrderChime();
        }
      }
    },
    [soundAlertEnabled],
  );

  // Load & sync live table orders (Demo mode reads localStorage + BroadcastChannel; Google Owner also syncs Cloud Firestore)
  useEffect(() => {
    if (!isOwner) {
      setOrders([]);
      hasLoadedInitialOrdersRef.current = false;
      knownPendingIdsRef.current.clear();
      return;
    }

    const syncLocal = () => {
      const localList = isDemoOwner ? seedInitialDemoOrdersIfEmpty() : loadLocalTableOrders();
      localList.sort((a, b) => b.createdAtMs - a.createdAtMs);
      handleIncomingOrdersDetection(localList);
      setOrders(localList);
    };

    syncLocal();
    const unsubLocal = subscribeLiveSync(syncLocal);

    if (!isGoogleOwner || !user) {
      return unsubLocal;
    }

    setOrdersLoading(true);
    const path = 'tableOrders';
    const q = query(collection(db, path), limit(60));
    const unsubFirestore = onSnapshot(
      q,
      (snapshot) => {
        const remoteRows: TableOrderRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data() as {
            orderId: string;
            tableNumber: number;
            items: TableOrderRecord['items'];
            totalAmount: number;
            note: string;
            status: TableOrderStatus;
            createdAt?: Timestamp | null;
            updatedAt?: Timestamp | null;
          };
          return {
            orderId: d.orderId || docSnap.id,
            tableNumber: d.tableNumber,
            items: d.items || [],
            totalAmount: d.totalAmount,
            note: d.note || '',
            status: d.status,
            createdAtMs: d.createdAt?.toMillis?.() ?? Date.now(),
            updatedAtMs: d.updatedAt?.toMillis?.() ?? Date.now(),
          };
        });

        // Merge local + remote by orderId so both local and multi-device orders show
        const mergedMap = new Map<string, TableOrderRecord>();
        loadLocalTableOrders().forEach((o) => mergedMap.set(o.orderId, o));
        remoteRows.forEach((o) => mergedMap.set(o.orderId, o));

        const merged = Array.from(mergedMap.values()).sort(
          (a, b) => b.createdAtMs - a.createdAtMs,
        );
        handleIncomingOrdersDetection(merged);
        setOrders(merged);
        setOrdersLoading(false);
      },
      (error) => {
        setOrdersLoading(false);
        console.warn('Firestore tableOrders listener warning:', error);
      },
    );

    return () => {
      unsubLocal();
      unsubFirestore();
    };
  }, [handleIncomingOrdersDetection, isDemoOwner, isGoogleOwner, isOwner, user]);

  const handleUpdateOrderStatus = async (orderId: string, nextStatus: TableOrderStatus) => {
    setBusyId(orderId);
    updateLocalTableOrderStatus(orderId, nextStatus);

    if (isGoogleOwner && user) {
      try {
        await updateDoc(doc(db, 'tableOrders', orderId), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Firestore order update skipped for local-only order:', err);
      }
    }

    setBusyId(null);
    showToast(`Order marked ${getOrderStatusLabel(nextStatus).toLowerCase()}.`);
  };

  const handleDeleteOrder = async (orderId: string) => {
    setBusyId(orderId);
    removeLocalTableOrder(orderId);

    if (isGoogleOwner && user) {
      try {
        await deleteDoc(doc(db, 'tableOrders', orderId));
      } catch (err) {
        console.warn('Firestore delete skipped:', err);
      }
    }

    setBusyId(null);
    showToast('Order cleared from ledger.');
  };

  const handleSyncDefaultDishes = async () => {
    if (!isOwner) return;
    setSyncingMenu(true);
    try {
      if (isGoogleOwner && user) {
        const batch = writeBatch(db);
        MENU_DISHES.forEach((dish, idx) => {
          const dishRef = doc(db, 'dishes', dish.id);
          batch.set(dishRef, {
            ...dish,
            isAvailable: true,
            sortOrder: idx + 1,
            updatedBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      } else {
        saveDemoDishesOverride(
          MENU_DISHES.map((d, idx) => ({ ...d, isAvailable: true, sortOrder: idx + 1 })),
        );
      }
      await refreshDishes();
      showToast('All 12 Bihari dishes synced.');
    } catch (error) {
      console.error('Failed to sync default dishes:', error);
      showToast('Could not sync dishes to cloud right now. Please try again.');
    } finally {
      setSyncingMenu(false);
    }
  };

  const handleToggleDishAvailability = async (dish: RestaurantDish) => {
    if (!isOwner) return;
    setBusyId(dish.id);
    try {
      if (isGoogleOwner && user) {
        if (!dishesLoadedFromDb) await handleSyncDefaultDishes();
        await updateDoc(doc(db, 'dishes', dish.id), {
          isAvailable: !dish.isAvailable,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        const updated = allDishesForOwner.map((d) =>
          d.id === dish.id ? { ...d, isAvailable: !d.isAvailable } : d,
        );
        saveDemoDishesOverride(updated);
      }
      await refreshDishes();
      showToast(`${dish.name} marked ${!dish.isAvailable ? 'available' : 'sold out'}.`);
    } catch (error) {
      console.error('Failed to toggle dish availability:', error);
      showToast('Could not update dish status right now.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveDishPrice = async (dish: RestaurantDish) => {
    if (!isOwner) return;
    const raw = editingPrices[dish.id];
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 50000) {
      showToast('Enter a valid price between ₹1 and ₹50,000.');
      return;
    }

    setBusyId(dish.id);
    try {
      const nextPrice = Math.round(parsed);
      if (isGoogleOwner && user) {
        if (!dishesLoadedFromDb) await handleSyncDefaultDishes();
        await updateDoc(doc(db, 'dishes', dish.id), {
          price: nextPrice,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        const updated = allDishesForOwner.map((d) =>
          d.id === dish.id ? { ...d, price: nextPrice } : d,
        );
        saveDemoDishesOverride(updated);
      }
      await refreshDishes();
      setEditingPrices((prev) => {
        const copy = { ...prev };
        delete copy[dish.id];
        return copy;
      });
      showToast(`Updated ${dish.name} price to ₹${nextPrice}.`);
    } catch (error) {
      console.error('Failed to update dish price:', error);
      showToast('Could not update dish price right now.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner) return;

    const cleanName = newDishName.trim().slice(0, 100);
    const cleanSubtitle = (newDishSubtitle.trim() || 'Chef Special Bihari Preparation').slice(0, 160);
    const cleanDesc = (
      newDishDescription.trim() ||
      'Prepared fresh to order over earthen chulha embers with traditional Bihari spices.'
    ).slice(0, 600);
    const parsedPrice = Number(newDishPrice);
    if (cleanName.length < 2) {
      showToast('Dish name must be at least 2 characters.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || parsedPrice > 50000) {
      showToast('Price must be between ₹1 and ₹50,000.');
      return;
    }

    const categoryMeta =
      MENU_CATEGORIES.find((c) => c.id === newDishCategory) || MENU_CATEGORIES[0];
    const slugBase = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    const dishId = `${slugBase || 'bihari-dish'}-${Date.now().toString(36)}`;
    const nextOrder = allDishesForOwner.length + 1;
    const courseNumber = String(nextOrder).padStart(2, '0');
    const elementsList = newDishElements
      .split(',')
      .map((s) => s.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 6);
    if (elementsList.length === 0) {
      elementsList.push('Desi Ghee', 'Bihari Masala');
    }

    const motifMap: Record<CategoryId, DishItem['motif']> = {
      'litti-chulha': 'lotus',
      'bhunjia-kabab': 'tandoor',
      'champaran-handi': 'handi',
      'mithila-mithai': 'mithai',
      'sattu-sharbat': 'chai',
    };

    const newDishPayload: RestaurantDish = {
      id: dishId,
      categoryId: categoryMeta.id,
      categoryName: categoryMeta.name,
      courseNumber,
      name: cleanName,
      subtitle: cleanSubtitle,
      description: cleanDesc,
      elements: elementsList,
      pairing: (newDishPairing.trim() || 'Smoked Cardamom Masala Chai').slice(0, 120),
      dietary: 'House Specialty',
      price: Math.round(parsedPrice),
      prepTime: (newDishPrep.trim() || '15 min').slice(0, 32),
      imageUrl: newDishImage,
      motif: motifMap[categoryMeta.id],
      isAvailable: true,
      sortOrder: nextOrder,
    };

    setSavingDish(true);
    try {
      if (isGoogleOwner && user) {
        if (!dishesLoadedFromDb) await handleSyncDefaultDishes();
        await setDoc(doc(db, 'dishes', dishId), {
          ...newDishPayload,
          updatedBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        saveDemoDishesOverride([...allDishesForOwner, newDishPayload]);
      }
      await refreshDishes();
      setNewDishName('');
      setNewDishSubtitle('');
      setNewDishDescription('');
      setShowAddDish(false);
      showToast(`Added "${cleanName}" to live menu.`);
    } catch (error) {
      console.error('Failed to create dish:', error);
      showToast('Could not save new dish right now.');
    } finally {
      setSavingDish(false);
    }
  };

  const handleDeleteDish = async (dish: RestaurantDish) => {
    if (!isOwner) return;
    setBusyId(dish.id);
    try {
      if (isGoogleOwner && user) {
        if (!dishesLoadedFromDb) await handleSyncDefaultDishes();
        await deleteDoc(doc(db, 'dishes', dish.id));
      } else {
        saveDemoDishesOverride(allDishesForOwner.filter((d) => d.id !== dish.id));
      }
      await refreshDishes();
      showToast(`Removed ${dish.name} from menu.`);
    } catch (error) {
      console.error('Failed to delete dish:', error);
      showToast('Could not remove dish right now.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner) return;
    const cleanHours = dinnerHours.trim().slice(0, 80);
    if (cleanHours.length < 3) {
      showToast('Please enter dining hours.');
      return;
    }
    const nextSettings = {
      serviceStatus,
      dinnerHours: cleanHours,
      todaysNote: todaysNote.trim().slice(0, 240),
    };
    setSavingSettings(true);
    try {
      saveDemoSettingsOverride(nextSettings);
      if (isGoogleOwner && user) {
        await setDoc(doc(db, 'restaurantSettings', 'magadh'), {
          ...nextSettings,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
      }
      await refreshSettings();
      showToast('Kitchen service status and hours updated.');
    } catch (error) {
      console.error('Failed to save settings:', error);
      showToast('Could not update cloud kitchen hours right now.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    signInDemoOwner(demoEmail, demoPassword);
  };

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      const tableStr = `table ${String(item.tableNumber).padStart(2, '0')} table ${item.tableNumber}`;
      const dishNames = item.items.map((i) => i.name.toLowerCase()).join(' ');
      return tableStr.includes(q) || dishNames.includes(q) || item.note.toLowerCase().includes(q);
    });
  }, [orders, searchQuery, statusFilter]);

  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'cancelled');
    const pendingCount = orders.filter((o) => o.status === 'pending').length;
    const preparingCount = orders.filter((o) => o.status === 'preparing').length;
    const activeTables = new Set(
      orders
        .filter((o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'ready')
        .map((o) => o.tableNumber),
    ).size;
    const totalRevenue = activeOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    return {
      pendingCount,
      preparingCount,
      activeTables,
      totalRevenue,
    };
  }, [orders]);

  const ownerHeader = (
    <header className="shrink-0 border-b border-[#C89B54]/20 bg-[#0F0F0E]/95 print:hidden">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8 md:h-16 lg:px-12">
        <div className="flex items-center gap-3">
          <span className="font-serif text-2xl font-semibold tracking-tight text-[#F4F1EA] whitespace-nowrap">
            Magadh
          </span>
          <span className="hidden text-xs text-[#E0A94F] sm:inline">
            Private Owner Console
          </span>
        </div>

        <button
          type="button"
          onClick={onExitOwnerMode}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-[#D6D1C7] transition-colors hover:border-[#C89B54] hover:text-[#F4F1EA] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Restaurant</span>
        </button>
      </div>
    </header>
  );

  if (!authReady && !isDemoOwner) {
    return (
      <div className="flex h-dvh w-screen flex-col bg-[#0F0F0E] text-[#F4F1EA]">
        {ownerHeader}
        <div className="flex flex-1 items-center justify-center px-4">
          <p className="font-serif text-2xl text-[#F4F1EA]">Loading Owner Console...</p>
        </div>
      </div>
    );
  }

  // 1. LOGGED OUT: Single Owner Login (Demo Account + Google Owner Sign-In)
  if (!isOwner && !user) {
    return (
      <div className="flex h-dvh w-screen flex-col bg-[#0F0F0E] text-[#F4F1EA]">
        {ownerHeader}
        <main className="flex-1 overflow-y-auto overscroll-y-contain">
          <div className="mx-auto flex min-h-full w-full max-w-[1040px] items-center justify-center px-4 py-8 sm:px-8">
            <div className="w-full max-w-md rounded-xl border border-[#C89B54]/25 bg-[#151412] p-6 sm:p-8">
              <div className="flex items-center gap-2 text-[#E0A94F]">
                <Lock className="h-4 w-4" />
                <span className="text-xs font-semibold tracking-wide">
                  Single-Owner Kitchen Console
                </span>
              </div>

              <h1 className="mt-3 font-serif text-3xl font-medium text-[#F4F1EA]">
                Owner Sign In
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A39E93]">
                Receive live table orders (Table 01–12), mark dishes preparing or served, and update
                menu prices.
              </p>

              {authError && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-[#DC2626]/40 bg-[#DC2626]/10 p-3 text-xs text-[#FCA5A5]"
                >
                  <p>{authError}</p>
                  <button
                    type="button"
                    onClick={clearAuthError}
                    className="mt-1.5 underline hover:text-white cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Demo Owner Account Login Form */}
              <form onSubmit={handleDemoSubmit} className="mt-5 space-y-3">
                <div className="rounded-lg border border-[#C89B54]/25 bg-[#0F0F0E] p-3 text-[11px] text-[#C7C2B7]">
                  <p className="font-semibold text-[#E0A94F]">Demo Owner Credentials</p>
                  <p className="mt-1 font-mono">
                    ID: {DEMO_OWNER_EMAIL} · Pass: {DEMO_OWNER_PIN}
                  </p>
                </div>

                <div>
                  <label htmlFor="demo-email" className="block text-xs text-[#C7C2B7]">
                    Owner Email
                  </label>
                  <input
                    id="demo-email"
                    type="email"
                    required
                    value={demoEmail}
                    onChange={(e) => setDemoEmail(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3 py-2 text-sm text-[#F4F1EA] focus:border-[#C89B54] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="demo-pass" className="block text-xs text-[#C7C2B7]">
                    Owner Password
                  </label>
                  <input
                    id="demo-pass"
                    type="password"
                    required
                    value={demoPassword}
                    onChange={(e) => setDemoPassword(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3 py-2 font-mono text-sm text-[#F4F1EA] focus:border-[#C89B54] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-[#C89B54] px-5 py-2.5 text-sm font-semibold text-[#0F0F0E] transition-colors hover:bg-[#DFB26A] cursor-pointer"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Login with Demo Owner Account</span>
                </button>
              </form>

              <div className="my-5 flex items-center gap-3 text-[11px] text-[#69655D]">
                <div className="h-px flex-1 bg-white/10" />
                <span>or Google Owner</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signInWithGoogle()}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-white/15 bg-[#0F0F0E] px-4 py-2 text-xs font-medium text-[#E7E2D8] transition-colors hover:border-[#C89B54] hover:text-[#E0A94F] disabled:opacity-60 cursor-pointer"
              >
                <span>
                  {authBusy
                    ? 'Signing In...'
                    : `Continue with Google (${PRIMARY_OWNER_EMAIL})`}
                </span>
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // 2. LOGGED IN WITH WRONG GOOGLE EMAIL
  if (user && !isOwner) {
    return (
      <div className="flex h-dvh w-screen flex-col bg-[#0F0F0E] text-[#F4F1EA]">
        {ownerHeader}
        <main className="flex-1 overflow-y-auto overscroll-y-contain">
          <div className="mx-auto flex min-h-full w-full max-w-[1040px] items-center justify-center px-4 py-10 sm:px-8">
            <div className="w-full max-w-md rounded-xl border border-[#DC2626]/35 bg-[#151412] p-6 sm:p-8">
              <div className="flex items-center gap-2 text-[#F87171]">
                <ShieldAlert className="h-5 w-5" />
                <span className="text-xs font-semibold tracking-wide">Access Denied</span>
              </div>

              <h1 className="mt-3 font-serif text-2xl font-medium text-[#F4F1EA]">
                Single Owner Account Required
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#A39E93]">
                Signed in as <span className="font-mono text-[#E7E2D8]">{user.email}</span>. Only{' '}
                <span className="font-mono text-[#E0A94F]">{PRIMARY_OWNER_EMAIL}</span> or the Demo
                Owner account can open the Magadh Console.
              </p>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signOutUser()}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md bg-[#C89B54] px-4 py-2 text-xs font-semibold text-[#0F0F0E] hover:bg-[#DFB26A] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
                <button
                  type="button"
                  onClick={onExitOwnerMode}
                  className="min-h-[44px] flex-1 rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#D6D1C7] hover:text-white cursor-pointer"
                >
                  Back to Site
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // 3. OWNER CONSOLE (Table Orders + QR Codes + Menu + Hours)
  const OWNER_TABS: { id: OwnerTab; label: string; icon: typeof UtensilsCrossed }[] = [
    { id: 'orders', label: 'Table Orders', icon: UtensilsCrossed },
    { id: 'qr', label: 'Table QR Codes', icon: QrCode },
    { id: 'menu', label: 'Menu & Prices', icon: ChefHat },
    { id: 'settings', label: 'Kitchen Hours', icon: Clock },
  ];

  const handleTestTableQr = (tableNum: number) => {
    const url = new URL(window.location.href);
    url.pathname = '/';
    url.hash = '';
    url.searchParams.delete('owner');
    url.searchParams.set('table', String(tableNum));
    window.history.pushState({}, '', url.toString());
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-[#0F0F0E] text-[#F4F1EA] print:h-auto print:overflow-visible print:bg-white print:text-black">
      {ownerHeader}

      <div className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 flex-col overflow-y-auto overscroll-y-contain lg:flex-row lg:overflow-hidden print:block print:overflow-visible">
        <aside className="shrink-0 border-b border-white/10 bg-[#131210] px-4 py-3 lg:flex lg:w-[250px] lg:flex-col lg:justify-between lg:border-r lg:border-b-0 lg:px-5 lg:py-6 print:hidden">
          <div>
            <div className="flex items-center justify-between gap-3 lg:block">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#E0A94F]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{isDemoOwner ? 'Demo Owner Mode' : 'Verified Owner'}</span>
                </div>
                <h2 className="mt-0.5 font-serif text-xl font-medium text-[#F4F1EA]">
                  {user?.displayName || 'Magadh Owner'}
                </h2>
                <p className="hidden truncate font-mono text-[11px] text-[#8C877D] lg:mt-0.5 lg:block">
                  {user?.email || DEMO_OWNER_EMAIL}
                </p>
              </div>

              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signOutUser()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs text-[#D6D1C7] hover:border-white/30 lg:hidden cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>

            <nav
              aria-label="Owner workspace sections"
              className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto lg:mt-6 lg:flex-col lg:items-stretch lg:gap-1"
            >
              {OWNER_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex min-h-[42px] items-center justify-between gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#C89B54] font-semibold text-[#0F0F0E]'
                        : 'text-[#B8B2A6] hover:bg-white/5 hover:text-[#F4F1EA]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{tab.label}</span>
                    </span>
                    {tab.id === 'orders' && metrics.pendingCount > 0 && (
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          active ? 'text-[#0F0F0E]' : 'text-[#FBBF24]'
                        }`}
                      >
                        {metrics.pendingCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="hidden space-y-3 border-t border-white/10 pt-4 lg:block">
            <button
              type="button"
              onClick={onExitOwnerMode}
              className="flex min-h-[40px] w-full items-center justify-center rounded-md border border-white/15 px-3 py-2 text-xs font-medium text-[#E7E2D8] hover:border-[#C89B54] hover:text-[#E0A94F] cursor-pointer"
            >
              Open Public Menu
            </button>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signOutUser()}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-md border border-white/10 bg-[#191816] px-3 py-2 text-xs font-medium text-[#D6D1C7] hover:border-white/25 hover:text-white cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-6 print:overflow-visible print:p-2">
          {incomingOrderAlert && (
            <div
              role="alert"
              className="mb-4 flex flex-col justify-between gap-3 rounded-xl border border-[#FBBF24]/50 bg-[#D97706]/15 px-4 py-3 text-xs text-[#F4F1EA] sm:flex-row sm:items-center print:hidden"
            >
              <div className="flex items-center gap-2.5">
                <BellRing className="h-4 w-4 shrink-0 text-[#FBBF24]" />
                <span>
                  <strong className="font-semibold text-[#FBBF24]">
                    New Order · Table {String(incomingOrderAlert.tableNumber).padStart(2, '0')}
                  </strong>{' '}
                  · {incomingOrderAlert.items.map((i) => `${i.name} × ${i.qty}`).join(', ')} (₹
                  {incomingOrderAlert.totalAmount.toLocaleString('en-IN')})
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('orders');
                    setIncomingOrderAlert(null);
                  }}
                  className="rounded-md bg-[#C89B54] px-3 py-1.5 text-xs font-semibold text-[#0F0F0E] hover:bg-[#DFB26A] cursor-pointer"
                >
                  View Order
                </button>
                <button
                  type="button"
                  onClick={() => setIncomingOrderAlert(null)}
                  className="text-xs text-[#D6D1C7] hover:text-white cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {actionFeedback && (
            <div
              role="status"
              className="mb-4 flex items-center justify-between rounded-lg border border-[#C89B54]/40 bg-[#C89B54]/12 px-4 py-2.5 text-xs font-medium text-[#F4F1EA] print:hidden"
            >
              <span>{actionFeedback}</span>
              <button
                type="button"
                onClick={() => setActionFeedback(null)}
                className="text-[#E0A94F] hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* TAB 1: LIVE TABLE ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs text-[#E0A94F]">Live Table Kitchen Feed</p>
                  <h2 className="font-serif text-2xl font-medium text-[#F4F1EA] sm:text-3xl">
                    Incoming Table Orders
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = !soundAlertEnabled;
                    setSoundAlertEnabled(next);
                    if (next) playKitchenOrderChime();
                  }}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    soundAlertEnabled
                      ? 'border-[#C89B54]/40 bg-[#C89B54]/12 text-[#E0A94F]'
                      : 'border-white/15 bg-[#151412] text-[#A39E93]'
                  }`}
                >
                  {soundAlertEnabled ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Kitchen Bell On</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5" />
                      <span>Bell Muted</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 border-y border-white/10 py-4 sm:grid-cols-4 sm:gap-6">
                <div>
                  <p className="text-xs text-[#8C877D]">New Orders</p>
                  <p className="mt-1 font-mono text-2xl font-medium text-[#FBBF24] tabular-nums">
                    {metrics.pendingCount}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#8C877D]">In Chulha</p>
                  <p className="mt-1 font-mono text-2xl font-medium text-[#E0A94F] tabular-nums">
                    {metrics.preparingCount}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#8C877D]">Active Tables</p>
                  <p className="mt-1 font-mono text-2xl font-medium text-[#6EE7B7] tabular-nums">
                    {metrics.activeTables}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#8C877D]">Table Bill Total</p>
                  <p className="mt-1 font-mono text-2xl font-medium text-[#F4F1EA] tabular-nums">
                    ₹{metrics.totalRevenue.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                  {(['all', 'pending', 'preparing', 'ready', 'served'] as StatusFilter[]).map(
                    (status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setStatusFilter(status)}
                        className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          statusFilter === status
                            ? 'bg-[#C89B54] font-semibold text-[#0F0F0E]'
                            : 'border border-white/10 bg-[#151412] text-[#B8B2A6] hover:text-white'
                        }`}
                      >
                        {status === 'pending' ? 'New' : status}
                      </button>
                    ),
                  )}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8C877D]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Table 1 or dish..."
                    className="min-h-[40px] w-full rounded-md border border-white/15 bg-[#151412] py-2 pr-3 pl-8 text-sm text-[#F4F1EA] placeholder:text-[#69655D] focus:border-[#C89B54] focus:outline-none sm:text-xs"
                  />
                </div>
              </div>

              {ordersLoading && orders.length === 0 ? (
                <div className="space-y-3">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="h-20 animate-pulse rounded-xl border border-white/10 bg-[#151412]"
                    />
                  ))}
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#151412] p-8 text-center">
                  <UtensilsCrossed className="mx-auto h-7 w-7 text-[#C89B54]" />
                  <p className="mt-3 font-serif text-xl text-[#F4F1EA]">No Orders Yet</p>
                  <p className="mt-1 text-xs text-[#A39E93]">
                    Orders placed from any Table on the Plate Menu will appear here live.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#151412]">
                  {filteredOrders.map((ord) => (
                    <div
                      key={ord.orderId}
                      className="flex flex-col justify-between gap-4 p-4 lg:flex-row lg:items-center"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-sm font-semibold text-[#E0A94F] tabular-nums">
                            Table {String(ord.tableNumber).padStart(2, '0')}
                          </span>
                          <span
                            className={`rounded border px-2 py-0.5 text-[11px] font-medium ${getOrderStatusStyle(
                              ord.status,
                            )}`}
                          >
                            {getOrderStatusLabel(ord.status)}
                          </span>
                          <span className="font-mono text-xs text-[#F4F1EA] tabular-nums">
                            ₹{ord.totalAmount.toLocaleString('en-IN')}
                          </span>
                        </div>

                        <p className="text-sm font-medium text-[#F4F1EA]">
                          {ord.items.map((item) => `${item.name} × ${item.qty}`).join(' · ')}
                        </p>

                        {ord.note && (
                          <p className="text-xs text-[#A39E93]">Kitchen Note: {ord.note}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {ord.status === 'pending' && (
                          <button
                            type="button"
                            disabled={busyId === ord.orderId}
                            onClick={() => void handleUpdateOrderStatus(ord.orderId, 'preparing')}
                            className="min-h-[38px] rounded-md bg-[#C89B54] px-3 py-1.5 text-xs font-semibold text-[#0F0F0E] hover:bg-[#DFB26A] cursor-pointer"
                          >
                            Start Preparing
                          </button>
                        )}
                        {(ord.status === 'pending' || ord.status === 'preparing') && (
                          <button
                            type="button"
                            disabled={busyId === ord.orderId}
                            onClick={() => void handleUpdateOrderStatus(ord.orderId, 'ready')}
                            className="min-h-[38px] rounded-md border border-[#16A34A]/40 bg-[#16A34A]/10 px-3 py-1.5 text-xs font-medium text-[#6EE7B7] hover:bg-[#16A34A]/20 cursor-pointer"
                          >
                            Ready
                          </button>
                        )}
                        {ord.status !== 'served' && ord.status !== 'cancelled' && (
                          <button
                            type="button"
                            disabled={busyId === ord.orderId}
                            onClick={() => void handleUpdateOrderStatus(ord.orderId, 'served')}
                            className="min-h-[38px] rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-[#D6D1C7] hover:border-white/30 cursor-pointer"
                          >
                            Mark Served
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove Table ${ord.tableNumber} order`}
                          disabled={busyId === ord.orderId}
                          onClick={() => void handleDeleteOrder(ord.orderId)}
                          className="flex h-[38px] w-[38px] items-center justify-center rounded-md border border-white/10 text-[#8C877D] hover:border-[#DC2626]/40 hover:text-[#FCA5A5] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: TABLE QR CODES */}
          {activeTab === 'qr' && <TableQrCodesPanel onTestTableUrl={handleTestTableQr} />}

          {/* TAB 3: MENU & PRICING */}
          {activeTab === 'menu' && (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs text-[#E0A94F]">Live Plate Menu Catalog</p>
                  <h2 className="font-serif text-2xl font-medium text-[#F4F1EA] sm:text-3xl">
                    Dishes &amp; Pricing ({allDishesForOwner.length})
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isGoogleOwner && !dishesLoadedFromDb && (
                    <button
                      type="button"
                      disabled={syncingMenu}
                      onClick={() => void handleSyncDefaultDishes()}
                      className="min-h-[42px] rounded-md border border-[#C89B54]/50 bg-[#C89B54]/10 px-3.5 py-2 text-xs font-medium text-[#E0A94F] hover:bg-[#C89B54]/20 whitespace-nowrap cursor-pointer"
                    >
                      {syncingMenu ? 'Syncing...' : 'Sync 12 Dishes to Cloud'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAddDish((prev) => !prev)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md bg-[#C89B54] px-4 py-2 text-xs font-semibold text-[#0F0F0E] hover:bg-[#DFB26A] whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{showAddDish ? 'Close Form' : 'Add New Dish'}</span>
                  </button>
                </div>
              </div>

              {showAddDish && (
                <form
                  onSubmit={handleCreateDish}
                  className="space-y-4 rounded-xl border border-[#C89B54]/30 bg-[#151412] p-5"
                >
                  <h3 className="font-serif text-xl font-medium text-[#F4F1EA]">
                    Add New Bihari Dish
                  </h3>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-[#C7C2B7]">Dish Name</label>
                      <input
                        type="text"
                        required
                        value={newDishName}
                        onChange={(e) => setNewDishName(e.target.value)}
                        placeholder="e.g. Mithila Makhana Kheer"
                        className="mt-1 min-h-[42px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3 py-2 text-sm text-[#F4F1EA] focus:border-[#C89B54] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#C7C2B7]">Category</label>
                      <select
                        value={newDishCategory}
                        onChange={(e) => setNewDishCategory(e.target.value as CategoryId)}
                        className="mt-1 min-h-[42px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3 py-2 text-sm text-[#F4F1EA] focus:border-[#C89B54] focus:outline-none"
                      >
                        {MENU_CATEGORIES.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#C7C2B7]">Price (₹)</label>
                      <input
                        type="number"
                        min={1}
                        max={50000}
                        required
                        value={newDishPrice}
                        onChange={(e) => setNewDishPrice(e.target.value)}
                        className="mt-1 min-h-[42px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3 py-2 font-mono text-sm text-[#F4F1EA] tabular-nums focus:border-[#C89B54] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-[#C7C2B7]">Short Subtitle</label>
                      <input
                        type="text"
                        value={newDishSubtitle}
                        onChange={(e) => setNewDishSubtitle(e.target.value)}
                        placeholder="Roasted Foxnuts · Kesar Milk · Cardamom"
                        className="mt-1 min-h-[42px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3 py-2 text-sm text-[#F4F1EA] focus:border-[#C89B54] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#C7C2B7]">Prep Time</label>
                      <input
                        type="text"
                        value={newDishPrep}
                        onChange={(e) => setNewDishPrep(e.target.value)}
                        placeholder="15 min"
                        className="mt-1 min-h-[42px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3 py-2 font-mono text-sm text-[#F4F1EA] focus:border-[#C89B54] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#C7C2B7]">Description</label>
                    <textarea
                      rows={2}
                      value={newDishDescription}
                      onChange={(e) => setNewDishDescription(e.target.value)}
                      placeholder="Describe cooking craft, chulha roasting, and flavors..."
                      className="mt-1 w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3 py-2 text-sm text-[#F4F1EA] focus:border-[#C89B54] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs text-[#C7C2B7]">
                        Elements (comma separated)
                      </label>
                      <input
                        type="text"
                        value={newDishElements}
                        onChange={(e) => setNewDishElements(e.target.value)}
                        className="mt-1 min-h-[42px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3 py-2 text-sm text-[#F4F1EA] focus:border-[#C89B54] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#C7C2B7]">Pairing</label>
                      <input
                        type="text"
                        value={newDishPairing}
                        onChange={(e) => setNewDishPairing(e.target.value)}
                        className="mt-1 min-h-[42px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3 py-2 text-sm text-[#F4F1EA] focus:border-[#C89B54] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#C7C2B7]">Plated Photo</label>
                      <select
                        value={newDishImage}
                        onChange={(e) => setNewDishImage(e.target.value)}
                        className="mt-1 min-h-[42px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3 py-2 text-sm text-[#F4F1EA] focus:border-[#C89B54] focus:outline-none"
                      >
                        {DISH_IMAGE_OPTIONS.map((opt) => (
                          <option key={opt.url} value={opt.url}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddDish(false)}
                      className="min-h-[42px] rounded-md px-4 py-2 text-xs text-[#A39E93] hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingDish}
                      className="min-h-[42px] rounded-md bg-[#C89B54] px-5 py-2 text-xs font-semibold text-[#0F0F0E] hover:bg-[#DFB26A] cursor-pointer"
                    >
                      {savingDish ? 'Saving Dish...' : 'Publish to Plate Menu'}
                    </button>
                  </div>
                </form>
              )}

              <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#151412]">
                {allDishesForOwner.map((dish) => {
                  const priceInput = editingPrices[dish.id] ?? String(dish.price);
                  const priceChanged =
                    editingPrices[dish.id] !== undefined &&
                    Number(editingPrices[dish.id]) !== dish.price;

                  return (
                    <div
                      key={dish.id}
                      className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={dish.imageUrl}
                          alt={dish.name}
                          referrerPolicy="no-referrer"
                          className={`h-14 w-14 rounded-full border object-cover shrink-0 ${
                            dish.isAvailable ? 'border-[#C89B54]/40' : 'border-white/10 opacity-45'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] text-[#E0A94F] tabular-nums">
                              {dish.courseNumber} · {dish.categoryName}
                            </span>
                            {!dish.isAvailable && (
                              <span className="rounded border border-[#DC2626]/40 bg-[#DC2626]/10 px-1.5 py-0.5 text-[10px] text-[#FCA5A5]">
                                Sold Out
                              </span>
                            )}
                          </div>
                          <p className="truncate font-serif text-lg font-medium text-[#F4F1EA]">
                            {dish.name}
                          </p>
                          <p className="truncate text-xs text-[#A39E93]">{dish.subtitle}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs text-[#8C877D]">₹</span>
                          <input
                            type="number"
                            min={1}
                            max={50000}
                            aria-label={`Price for ${dish.name}`}
                            value={priceInput}
                            onChange={(e) =>
                              setEditingPrices((prev) => ({ ...prev, [dish.id]: e.target.value }))
                            }
                            className="h-[38px] w-20 rounded-md border border-white/15 bg-[#0F0F0E] px-2.5 font-mono text-xs text-[#F4F1EA] tabular-nums focus:border-[#C89B54] focus:outline-none"
                          />
                          {priceChanged && (
                            <button
                              type="button"
                              disabled={busyId === dish.id}
                              onClick={() => void handleSaveDishPrice(dish)}
                              className="h-[38px] rounded-md bg-[#C89B54] px-2.5 text-xs font-semibold text-[#0F0F0E] hover:bg-[#DFB26A] cursor-pointer"
                            >
                              Save
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={busyId === dish.id}
                          onClick={() => void handleToggleDishAvailability(dish)}
                          className={`min-h-[38px] rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                            dish.isAvailable
                              ? 'border-[#16A34A]/40 bg-[#16A34A]/10 text-[#6EE7B7]'
                              : 'border-white/15 bg-[#0F0F0E] text-[#A39E93]'
                          }`}
                        >
                          {dish.isAvailable ? 'Available' : 'Sold Out'}
                        </button>

                        <button
                          type="button"
                          aria-label={`Delete ${dish.name}`}
                          disabled={busyId === dish.id}
                          onClick={() => void handleDeleteDish(dish)}
                          className="flex h-[38px] w-[38px] items-center justify-center rounded-md border border-white/10 text-[#8C877D] hover:border-[#DC2626]/40 hover:text-[#FCA5A5] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: KITCHEN HOURS */}
          {activeTab === 'settings' && (
            <div className="max-w-2xl space-y-5">
              <div>
                <p className="text-xs text-[#E0A94F]">Dining Room Operations</p>
                <h2 className="font-serif text-2xl font-medium text-[#F4F1EA] sm:text-3xl">
                  Service Status &amp; Evening Hours
                </h2>
              </div>

              <form
                onSubmit={handleSaveSettings}
                className="space-y-4 rounded-xl border border-white/10 bg-[#151412] p-5 sm:p-6"
              >
                <div>
                  <label className="block text-xs font-medium text-[#C7C2B7]">
                    Tonight&apos;s Kitchen Status
                  </label>
                  <select
                    value={serviceStatus}
                    onChange={(e) =>
                      setServiceStatus(e.target.value as RestaurantSettingsData['serviceStatus'])
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3.5 py-2 text-sm text-[#F4F1EA] focus:border-[#C89B54] focus:outline-none"
                  >
                    <option value="open">Open for Dinner Service</option>
                    <option value="busy">High Demand — Limited Walk-Ins</option>
                    <option value="private_event">Private Bhoj Event</option>
                    <option value="closed">Kitchen Closed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C7C2B7]">
                    Dinner Service Hours
                  </label>
                  <input
                    type="text"
                    required
                    value={dinnerHours}
                    onChange={(e) => setDinnerHours(e.target.value)}
                    placeholder="18:30 — 23:30"
                    className="mt-1.5 min-h-[44px] w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3.5 py-2 font-mono text-sm text-[#F4F1EA] tabular-nums focus:border-[#C89B54] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C7C2B7]">
                    Chef&apos;s Notice for Guests (shown on Visit &amp; Hours)
                  </label>
                  <textarea
                    rows={3}
                    value={todaysNote}
                    onChange={(e) => setTodaysNote(e.target.value)}
                    placeholder="Fresh Champaran Ahuna handis sealed at 18:30..."
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0F0F0E] px-3.5 py-2 text-sm text-[#F4F1EA] focus:border-[#C89B54] focus:outline-none"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#C89B54] px-6 py-2.5 text-sm font-semibold text-[#0F0F0E] hover:bg-[#DFB26A] cursor-pointer"
                  >
                    <ChefHat className="h-4 w-4" />
                    <span>{savingSettings ? 'Saving...' : 'Save Kitchen Hours'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
