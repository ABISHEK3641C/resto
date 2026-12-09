/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { KitchenView, VisitView } from './components/KitchenAndVisitViews';
import { OwnerPortalView } from './components/OwnerPortalView';
import { PlateMenuView } from './components/PlateMenuView';
import { RestaurantStoryView } from './components/RestaurantStoryView';
import { TableOrderModal } from './components/TableOrderModal';
import { ActiveSection, TopBar } from './components/TopBar';
import { FirebaseProvider } from './context/FirebaseContext';

import { loadScannedTableSession, saveScannedTableSession } from './lib/tableOrderStore';

function checkIsOwnerRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return path === '/owner' || hash === '#owner' || hash === '#/owner' || params.has('owner');
}

function parseTableFromUrl(): number | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const queryTable = Number(params.get('table'));
  if (Number.isInteger(queryTable) && queryTable >= 1 && queryTable <= 12) {
    return queryTable;
  }

  const hashMatch = window.location.hash.match(/table[=/-](\d{1,2})/i);
  if (hashMatch) {
    const num = Number(hashMatch[1]);
    if (Number.isInteger(num) && num >= 1 && num <= 12) return num;
  }

  const pathMatch = window.location.pathname.match(/\/table\/(\d{1,2})\/?$/i);
  if (pathMatch) {
    const num = Number(pathMatch[1]);
    if (Number.isInteger(num) && num >= 1 && num <= 12) return num;
  }

  return null;
}

function getInitialTableState(): { table: number; fromQr: boolean } {
  const urlTable = parseTableFromUrl();
  if (urlTable !== null) {
    saveScannedTableSession(urlTable);
    return { table: urlTable, fromQr: true };
  }
  const saved = loadScannedTableSession();
  if (saved !== null) {
    return { table: saved, fromQr: false };
  }
  return { table: 1, fromQr: false };
}

export default function App() {
  const initialTableState = getInitialTableState();
  const [isOwnerMode, setIsOwnerMode] = useState<boolean>(checkIsOwnerRoute);
  const [activeSection, setActiveSection] = useState<ActiveSection>(
    initialTableState.fromQr && !checkIsOwnerRoute() ? 'menu' : 'story',
  );
  const [tableNumber, setTableNumber] = useState<number>(initialTableState.table);
  const [qrDetectedTable, setQrDetectedTable] = useState<boolean>(initialTableState.fromQr);
  const [orderDrawerOpen, setOrderDrawerOpen] = useState(false);
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>({});

  useEffect(() => {
    const syncRoute = () => {
      setIsOwnerMode(checkIsOwnerRoute());
      const scanned = parseTableFromUrl();
      if (scanned !== null) {
        setTableNumber(scanned);
        setQrDetectedTable(true);
        saveScannedTableSession(scanned);
        if (!checkIsOwnerRoute()) {
          setActiveSection('menu');
        }
      }
    };
    const handleShortcut = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        if (checkIsOwnerRoute()) {
          window.location.hash = '';
        } else {
          window.location.hash = '#owner';
        }
        syncRoute();
      }
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('keydown', handleShortcut);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('keydown', handleShortcut);
    };
  }, []);

  const handleChangeTableNumber = (nextTable: number) => {
    setTableNumber(nextTable);
    setQrDetectedTable(false);
    saveScannedTableSession(nextTable);
  };

  const handleExitOwnerMode = () => {
    const url = new URL(window.location.href);
    if (url.pathname.replace(/\/+$/, '') === '/owner') {
      url.pathname = '/';
    }
    url.hash = '';
    url.searchParams.delete('owner');
    window.history.pushState({}, '', url.toString());
    setIsOwnerMode(false);
  };

  const handleUpdateCartQty = (dishId: string, delta: number) => {
    setCartQuantities((prev) => {
      const next = (prev[dishId] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[dishId];
        return copy;
      }
      return { ...prev, [dishId]: next };
    });
  };

  const handleClearCart = () => setCartQuantities({});

  const orderItemCount = Object.values(cartQuantities).reduce((sum, q) => sum + q, 0);

  return (
    <FirebaseProvider>
      {isOwnerMode ? (
        <OwnerPortalView onExitOwnerMode={handleExitOwnerMode} />
      ) : (
        <div className="flex h-dvh w-screen flex-col overflow-hidden bg-[#0F0F0E] text-[#F4F1EA]">
          <TopBar
            activeSection={activeSection}
            onNavigate={setActiveSection}
            tableNumber={tableNumber}
            orderItemCount={orderItemCount}
            onOpenTableOrder={() => setOrderDrawerOpen(true)}
          />

          <main className="relative min-h-0 flex-1 overflow-hidden">
            <AnimatePresence mode="wait">
              {activeSection === 'story' && (
                <motion.div
                  key="story"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full w-full"
                >
                  <RestaurantStoryView
                    onOpenPlateMenu={() => setActiveSection('menu')}
                    onOpenKitchen={() => setActiveSection('kitchen')}
                  />
                </motion.div>
              )}

              {activeSection === 'menu' && (
                <motion.div
                  key="menu"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full w-full overflow-hidden"
                >
                  <PlateMenuView
                    tableNumber={tableNumber}
                    qrDetectedTable={qrDetectedTable}
                    onChangeTableNumber={handleChangeTableNumber}
                    cartQuantities={cartQuantities}
                    onUpdateCartQty={handleUpdateCartQty}
                    onOpenTableOrder={() => setOrderDrawerOpen(true)}
                  />
                </motion.div>
              )}

              {activeSection === 'kitchen' && (
                <motion.div
                  key="kitchen"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full w-full"
                >
                  <KitchenView onOpenPlateMenu={() => setActiveSection('menu')} />
                </motion.div>
              )}

              {activeSection === 'visit' && (
                <motion.div
                  key="visit"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full w-full"
                >
                  <VisitView
                    onOpenTableOrder={() => setOrderDrawerOpen(true)}
                    onOpenPlateMenu={() => setActiveSection('menu')}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          <TableOrderModal
            isOpen={orderDrawerOpen}
            onClose={() => setOrderDrawerOpen(false)}
            tableNumber={tableNumber}
            onChangeTableNumber={handleChangeTableNumber}
            cartQuantities={cartQuantities}
            onUpdateCartQty={handleUpdateCartQty}
            onClearCart={handleClearCart}
          />
        </div>
      )}
    </FirebaseProvider>
  );
}
