import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { DishItem, MENU_DISHES, RESTAURANT_IMAGES } from '../data/restaurantData';
import { auth, db, googleProvider } from '../lib/firebase';
import {
  loadDemoDishesOverride,
  loadDemoOwnerSession,
  loadDemoSettingsOverride,
  preloadDishImages,
  saveDemoOwnerSession,
  subscribeLiveSync,
} from '../lib/tableOrderStore';

export const PRIMARY_OWNER_EMAIL = 'akshatsharan60@gmail.com';
export const DEMO_OWNER_EMAIL = 'owner@magadhdining.in';
export const DEMO_OWNER_PIN = 'magadh2026';

export interface RestaurantDish extends DishItem {
  isAvailable: boolean;
  sortOrder: number;
  fromDatabase?: boolean;
}

export interface RestaurantSettingsData {
  serviceStatus: 'open' | 'busy' | 'private_event' | 'closed';
  dinnerHours: string;
  todaysNote: string;
}

const DEFAULT_SETTINGS: RestaurantSettingsData = {
  serviceStatus: 'open',
  dinnerHours: '18:30 — 23:30',
  todaysNote: 'Fresh Champaran Ahuna handis & Desi Ghee Litti Chokha served from 18:30.',
};

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  isOwner: boolean;
  isDemoOwner: boolean;
  isGoogleOwner: boolean;
  authBusy: boolean;
  authError: string | null;
  dishes: RestaurantDish[];
  allDishesForOwner: RestaurantDish[];
  dishesLoadedFromDb: boolean;
  settings: RestaurantSettingsData;
  signInWithGoogle: () => Promise<User | null>;
  signInDemoOwner: (email: string, password: string) => boolean;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
  refreshDishes: () => Promise<void>;
  refreshSettings: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

const FALLBACK_DISHES: RestaurantDish[] = MENU_DISHES.map((dish, idx) => ({
  ...dish,
  isAvailable: true,
  sortOrder: idx + 1,
  fromDatabase: false,
}));

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isDemoOwner, setIsDemoOwner] = useState<boolean>(() => loadDemoOwnerSession());
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [allDishesForOwner, setAllDishesForOwner] = useState<RestaurantDish[]>(() => {
    return loadDemoDishesOverride() || FALLBACK_DISHES;
  });
  const [dishesLoadedFromDb, setDishesLoadedFromDb] = useState(false);
  const [settings, setSettings] = useState<RestaurantSettingsData>(() => {
    return loadDemoSettingsOverride() || DEFAULT_SETTINGS;
  });

  const isGoogleOwner = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === PRIMARY_OWNER_EMAIL,
  );
  const isOwner = isGoogleOwner || isDemoOwner;

  // Preload all restaurant & plate images immediately so plate turns have 0ms image lag
  useEffect(() => {
    preloadDishImages([
      RESTAURANT_IMAGES.diningRoom,
      ...MENU_DISHES.map((d) => d.imageUrl),
    ]);
  }, []);

  const refreshDishes = useCallback(async () => {
    const demoOverride = loadDemoDishesOverride();
    try {
      const q = query(collection(db, 'dishes'), orderBy('sortOrder', 'asc'), limit(50));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const loaded: RestaurantDish[] = snap.docs.map((d) => {
          const data = d.data() as Omit<RestaurantDish, 'id'> & { id?: string };
          return {
            ...data,
            id: d.id,
            fromDatabase: true,
          };
        });
        setAllDishesForOwner(loaded);
        setDishesLoadedFromDb(true);
        preloadDishImages(loaded.map((d) => d.imageUrl));
        return;
      }
    } catch (error) {
      console.warn('Using bundled/demo Bihari menu catalog:', error);
    }

    setAllDishesForOwner(demoOverride || FALLBACK_DISHES);
    setDishesLoadedFromDb(false);
  }, []);

  const refreshSettings = useCallback(async () => {
    const demoSettings = loadDemoSettingsOverride();
    try {
      const snap = await getDoc(doc(db, 'restaurantSettings', 'magadh'));
      if (snap.exists()) {
        const data = snap.data() as Partial<RestaurantSettingsData>;
        setSettings({
          serviceStatus: data.serviceStatus || 'open',
          dinnerHours: data.dinnerHours || DEFAULT_SETTINGS.dinnerHours,
          todaysNote: data.todaysNote || DEFAULT_SETTINGS.todaysNote,
        });
        return;
      }
    } catch {
      // Fall back cleanly
    }
    if (demoSettings) {
      setSettings(demoSettings);
    }
  }, []);

  useEffect(() => {
    void refreshDishes();
    void refreshSettings();
  }, [refreshDishes, refreshSettings]);

  // Keep menu prices & kitchen settings in live sync across tabs for Demo Owner mode
  useEffect(() => {
    return subscribeLiveSync(() => {
      const demoDishes = loadDemoDishesOverride();
      if (demoDishes && !dishesLoadedFromDb) {
        setAllDishesForOwner(demoDishes);
      }
      const demoSettings = loadDemoSettingsOverride();
      if (demoSettings) {
        setSettings(demoSettings);
      }
    });
  }, [dishesLoadedFromDb]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user.email?.toLowerCase() === PRIMARY_OWNER_EMAIL) {
        setIsDemoOwner(false);
        saveDemoOwnerSession(false);
      }
      return cred.user;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message.includes('popup-closed-by-user')
            ? 'Google sign-in window was closed before completing login.'
            : err.message.includes('popup-blocked')
              ? 'Popup was blocked by browser. Please allow popups and try again.'
              : err.message
          : 'Unable to sign in right now.';
      setAuthError(msg);
      return null;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signInDemoOwner = useCallback((email: string, password: string): boolean => {
    setAuthError(null);
    if (
      email.trim().toLowerCase() === DEMO_OWNER_EMAIL &&
      password.trim() === DEMO_OWNER_PIN
    ) {
      setIsDemoOwner(true);
      saveDemoOwnerSession(true);
      return true;
    }
    setAuthError(
      `Invalid demo credentials. Use ${DEMO_OWNER_EMAIL} and password ${DEMO_OWNER_PIN}.`,
    );
    return false;
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      setIsDemoOwner(false);
      saveDemoOwnerSession(false);
      if (auth.currentUser) {
        await signOut(auth);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign out.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const publicDishes = allDishesForOwner.filter((d) => d.isAvailable !== false);

  return (
    <FirebaseContext.Provider
      value={{
        authReady,
        user,
        isOwner,
        isDemoOwner,
        isGoogleOwner,
        authBusy,
        authError,
        dishes: publicDishes.length > 0 ? publicDishes : FALLBACK_DISHES,
        allDishesForOwner,
        dishesLoadedFromDb,
        settings,
        signInWithGoogle,
        signInDemoOwner,
        signOutUser,
        clearAuthError,
        refreshDishes,
        refreshSettings,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }
  return ctx;
}
