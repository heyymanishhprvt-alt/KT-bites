import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { ArrowLeftRight } from 'lucide-react';
import { AdminView } from './components/AdminView.tsx';
import { CustomerView, type CustomerPage } from './components/CustomerView.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import {
  DEMO_ADMIN_ORDERS,
  INITIAL_MENU_ITEMS,
  INITIAL_REVIEWS,
  INITIAL_REWARDS,
  INITIAL_SETTINGS,
  KT_ASSETS,
} from './data/ktBitesMenu.ts';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase.ts';
import type {
  CafeSettings,
  CartItem,
  MenuItem,
  OrderRecord,
  OrderStatus,
  ReviewItem,
  RewardProgram,
} from './types.ts';

const GUEST_TOKENS_KEY = 'kt_bites_order_tokens_v1';
const CART_STORAGE_KEY = 'kt_bites_cart_v1';

function playOrderAlertChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [659.25, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.08, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.32);
    });
  } catch {
    // Ignore audio context restrictions before user gesture
  }
}

function AppContent() {
  const [currentView, setCurrentView] = useState<'customer' | 'admin'>('customer');
  const [customerPage, setCustomerPage] = useState<CustomerPage>('home');
  const [darkMode, setDarkMode] = useState<boolean>(false);

  const [authReady, setAuthReady] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [menuItems, setMenuItems] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [rewards, setRewards] = useState<RewardProgram[]>(INITIAL_REWARDS);
  const [settings, setSettings] = useState<CafeSettings>(INITIAL_SETTINGS);

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [guestTokens, setGuestTokens] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_TOKENS_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [customerOrders, setCustomerOrders] = useState<OrderRecord[]>([]);
  const [adminOrders, setAdminOrders] = useState<OrderRecord[]>(DEMO_ADMIN_ORDERS);
  const prevPendingCountRef = useRef<number>(0);

  const isAdminAuthenticated = Boolean(
    currentUser?.emailVerified && currentUser?.email === ADMIN_EMAIL
  );

  // Sync cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  // Sync guest order tokens to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(GUEST_TOKENS_KEY, JSON.stringify(guestTokens));
    } catch {
      // Ignore storage quota errors
    }
  }, [guestTokens]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Public Firestore listeners (menu, reviews, rewards, settings)
  useEffect(() => {
    const unsubMenu = onSnapshot(
      query(collection(db, 'menu_items'), orderBy('sortOrder', 'asc'), limit(100)),
      (snapshot) => {
        if (!snapshot.empty) {
          const loaded = snapshot.docs.map((d) => ({
            ...(d.data() as Omit<MenuItem, 'id'>),
            id: d.id,
          }));
          setMenuItems(loaded);
        }
      },
      (error) => {
        console.warn('Menu listener fallback active:', error.message);
      }
    );

    const unsubReviews = onSnapshot(
      query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(50)),
      (snapshot) => {
        if (!snapshot.empty) {
          const loaded = snapshot.docs.map((d) => ({
            ...(d.data() as Omit<ReviewItem, 'id'>),
            id: d.id,
          }));
          setReviews(loaded);
        }
      },
      (error) => {
        console.warn('Reviews listener fallback active:', error.message);
      }
    );

    const unsubRewards = onSnapshot(
      query(collection(db, 'rewards'), orderBy('streakDay', 'asc'), limit(20)),
      (snapshot) => {
        if (!snapshot.empty) {
          const loaded = snapshot.docs.map((d) => ({
            ...(d.data() as Omit<RewardProgram, 'id'>),
            id: d.id,
          }));
          setRewards(loaded);
        }
      },
      (error) => {
        console.warn('Rewards listener fallback active:', error.message);
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'cafe'),
      (snapshot) => {
        if (snapshot.exists()) {
          setSettings(snapshot.data() as CafeSettings);
        }
      },
      (error) => {
        console.warn('Settings listener fallback active:', error.message);
      }
    );

    return () => {
      unsubMenu();
      unsubReviews();
      unsubRewards();
      unsubSettings();
    };
  }, []);

  // Track guest's own orders via private random tracking tokens
  useEffect(() => {
    if (guestTokens.length === 0) {
      setCustomerOrders([]);
      return;
    }

    const recentTokens = guestTokens.slice(0, 10);
    const orderMap = new Map<string, OrderRecord>();

    const unsubscribers = recentTokens.map((token) =>
      onSnapshot(
        doc(db, 'orders', token),
        (snapshot) => {
          if (snapshot.exists()) {
            orderMap.set(token, {
              ...(snapshot.data() as Omit<OrderRecord, 'id'>),
              id: snapshot.id,
            });
            const ordered = recentTokens
              .map((t) => orderMap.get(t))
              .filter((o): o is OrderRecord => Boolean(o));
            setCustomerOrders(ordered);
          }
        },
        (error) => {
          console.warn('Order tracking listener:', error.message);
        }
      )
    );

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [guestTokens]);

  // Admin live orders listener (strictly gated on verified admin auth)
  useEffect(() => {
    if (!authReady || !isAdminAuthenticated) {
      return;
    }

    const ordersQuery = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const liveOrders = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<OrderRecord, 'id'>),
          id: d.id,
        }));
        const pending = liveOrders.filter((o) => o.status === 'Pending').length;
        if (pending > prevPendingCountRef.current && currentView === 'admin') {
          playOrderAlertChime();
        }
        prevPendingCountRef.current = pending;
        setAdminOrders(liveOrders.length > 0 ? liveOrders : DEMO_ADMIN_ORDERS);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    return unsubscribe;
  }, [authReady, isAdminAuthenticated, currentView]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      return next;
    });
  }, []);

  const addToCart = useCallback((item: MenuItem, quantity = 1) => {
    if (!item.available) return;
    setCartItems((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.id === item.id ? { ...c, quantity: c.quantity + quantity } : c
        );
      }
      return [...prev, { ...item, quantity }];
    });
  }, []);

  const updateCartQuantity = useCallback((itemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      setCartItems((prev) => prev.filter((c) => c.id !== itemId));
      return;
    }
    setCartItems((prev) =>
      prev.map((c) => (c.id === itemId ? { ...c, quantity: newQuantity } : c))
    );
  }, []);

  const removeFromCart = useCallback((itemId: string) => {
    setCartItems((prev) => prev.filter((c) => c.id !== itemId));
  }, []);

  const handlePlaceOrder = useCallback(
    async (payload: {
      customerName: string;
      customerPhone: string;
      orderType: 'delivery' | 'pickup';
      address: string;
      notes: string;
    }) => {
      const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const deliveryFee =
        payload.orderType === 'pickup' || subtotal > settings.freeDeliveryThreshold
          ? 0
          : settings.deliveryFee;
      const total = subtotal + deliveryFee;
      const totalQty = cartItems.reduce((sum, item) => sum + item.quantity, 0);

      const trackingId = `kt_${crypto.randomUUID().replace(/-/g, '')}`;
      const orderCode = `KT-${Math.floor(1000 + Math.random() * 9000)}`;
      const timeLabel = new Date().toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
      });

      const orderDoc = {
        orderCode,
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        orderType: payload.orderType,
        address: payload.address,
        notes: payload.notes,
        itemsSummary: `${totalQty} ${totalQty === 1 ? 'item' : 'items'}`,
        items: cartItems.map((c) => ({
          id: c.id,
          name: c.name,
          price: c.price,
          quantity: c.quantity,
        })),
        subtotal,
        deliveryFee,
        total,
        status: 'Pending' as OrderStatus,
        paid: false,
        timeLabel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'orders', trackingId), orderDoc);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `orders/${trackingId}`);
      }

      setGuestTokens((prev) => [trackingId, ...prev.slice(0, 9)]);
      setCartItems([]);
      setCustomerPage('orders');
    },
    [cartItems, settings.deliveryFee, settings.freeDeliveryThreshold]
  );

  const handleSubmitReview = useCallback(
    async (payload: { name: string; rating: number; comment: string }) => {
      const reviewId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const reviewDoc = {
        name: payload.name,
        rating: payload.rating,
        comment: payload.comment,
        dateLabel: 'Just now',
        avatar: KT_ASSETS.logo,
        createdAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'reviews', reviewId), reviewDoc);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `reviews/${reviewId}`);
      }
    },
    []
  );

  const handleAdminSignIn = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const handleAdminSignOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  const handleUpdateOrder = useCallback(
    async (orderId: string, status: OrderStatus, paid: boolean) => {
      if (!isAdminAuthenticated) {
        setAdminOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status, paid } : o))
        );
        return;
      }
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status,
          paid,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [isAdminAuthenticated]
  );

  const handleDeleteOrder = useCallback(
    async (orderId: string) => {
      if (!isAdminAuthenticated) {
        setAdminOrders((prev) => prev.filter((o) => o.id !== orderId));
        return;
      }
      try {
        await deleteDoc(doc(db, 'orders', orderId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `orders/${orderId}`);
      }
    },
    [isAdminAuthenticated]
  );

  const handleSaveMenuItem = useCallback(
    async (item: MenuItem) => {
      setMenuItems((prev) => {
        const exists = prev.some((m) => m.id === item.id);
        return exists ? prev.map((m) => (m.id === item.id ? item : m)) : [...prev, item];
      });
      if (!isAdminAuthenticated) return;
      try {
        await setDoc(doc(db, 'menu_items', item.id), item);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `menu_items/${item.id}`);
      }
    },
    [isAdminAuthenticated]
  );

  const handleDeleteMenuItem = useCallback(
    async (itemId: string) => {
      setMenuItems((prev) => prev.filter((m) => m.id !== itemId));
      if (!isAdminAuthenticated) return;
      try {
        await deleteDoc(doc(db, 'menu_items', itemId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `menu_items/${itemId}`);
      }
    },
    [isAdminAuthenticated]
  );

  const handleDeleteReview = useCallback(
    async (reviewId: string) => {
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      if (!isAdminAuthenticated) return;
      try {
        await deleteDoc(doc(db, 'reviews', reviewId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
      }
    },
    [isAdminAuthenticated]
  );

  const handleSaveSettings = useCallback(
    async (next: CafeSettings) => {
      setSettings(next);
      if (!isAdminAuthenticated) return;
      try {
        await setDoc(doc(db, 'settings', 'cafe'), {
          ...next,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'settings/cafe');
      }
    },
    [isAdminAuthenticated]
  );

  return (
    <div className="min-h-screen">
      {currentView === 'customer' ? (
        <>
          <CustomerView
            customerPage={customerPage}
            setCustomerPage={setCustomerPage}
            darkMode={darkMode}
            toggleDarkMode={toggleDarkMode}
            menuItems={menuItems}
            cartItems={cartItems}
            addToCart={addToCart}
            updateCartQuantity={updateCartQuantity}
            removeFromCart={removeFromCart}
            customerOrders={customerOrders}
            onPlaceOrder={handlePlaceOrder}
            reviews={reviews}
            onSubmitReview={handleSubmitReview}
            rewards={rewards}
            settings={settings}
          />
          <div className="fixed bottom-20 right-4 sm:top-4 sm:bottom-auto sm:right-4 z-50">
            <button
              type="button"
              onClick={() => setCurrentView('admin')}
              className="bg-[#4A2410] text-[#F7E3B5] px-4 py-2 rounded-lg shadow-lg hover:bg-primary-600 hover:text-white transition-colors flex items-center gap-2 text-sm font-medium"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>Admin View</span>
            </button>
          </div>
        </>
      ) : (
        <AdminView
          darkMode={darkMode}
          toggleDarkMode={toggleDarkMode}
          isAdminAuthenticated={isAdminAuthenticated}
          adminEmail={currentUser?.email ?? null}
          onAdminSignIn={handleAdminSignIn}
          onAdminSignOut={handleAdminSignOut}
          onSwitchToCustomer={() => setCurrentView('customer')}
          orders={adminOrders}
          onUpdateOrder={handleUpdateOrder}
          onDeleteOrder={handleDeleteOrder}
          menuItems={menuItems}
          onSaveMenuItem={handleSaveMenuItem}
          onDeleteMenuItem={handleDeleteMenuItem}
          reviews={reviews}
          onDeleteReview={handleDeleteReview}
          rewards={rewards}
          settings={settings}
          onSaveSettings={handleSaveSettings}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
