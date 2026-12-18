import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  FieldPath,
  Timestamp,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { AdminView } from './components/AdminView.tsx';
import { CustomerView, type CheckoutPayload, type CustomerPage } from './components/CustomerView.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Backdrop, useEffects } from './components/Effects.tsx';
import { INITIAL_MENU_ITEMS, INITIAL_REWARDS, INITIAL_SETTINGS } from './data/ktBitesMenu.ts';
import { ADMIN_EMAIL, auth, db, ensureSignedIn, googleProvider } from './firebase.ts';
import { cartTotals, resolveCart, setQuantity } from './lib/logic.ts';
import type {
  CafeSettings,
  CartLine,
  MenuItem,
  OrderRecord,
  OrderStatus,
  ReviewItem,
  RewardProgram,
} from './types.ts';

const ORDERS_KEY = 'kt_bites_order_tokens_v2';
const CART_KEY = 'kt_bites_cart_v2';
const THEME_KEY = 'kt_bites_dark';

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function useStored<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => load(key, fallback));
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or blocked: the app still works for this visit.
    }
  }, [key, value]);
  return [value, setValue] as const;
}

function playChime(): void {
  try {
    const ctx = new AudioContext();
    [659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + i * 0.14;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.1, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.32);
    });
    setTimeout(() => void ctx.close(), 800);
  } catch {
    // Browsers block audio until the page has been tapped once.
  }
}

const catalogEntry = (m: MenuItem) => ({ name: m.name, price: m.price, available: m.available });

function AppContent() {
  const [view, setView] = useState<'customer' | 'admin'>(() =>
    window.location.hash === '#admin' ? 'admin' : 'customer'
  );
  const [page, setPage] = useState<CustomerPage>('home');
  const [darkMode, setDarkMode] = useStored<boolean>(THEME_KEY, false);
  const [lines, setLines] = useStored<CartLine[]>(CART_KEY, []);
  const [orderIds, setOrderIds] = useStored<string[]>(ORDERS_KEY, []);

  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [notice, setNotice] = useState('');

  const [menu, setMenu] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [rewards, setRewards] = useState<RewardProgram[]>(INITIAL_REWARDS);
  const [settings, setSettings] = useState<CafeSettings>(INITIAL_SETTINGS);
  // null = still checking, false = owner has not published the menu yet.
  const [published, setPublished] = useState<boolean | null>(null);

  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [adminOrders, setAdminOrders] = useState<OrderRecord[]>([]);

  useEffects();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const onHash = () => setView(window.location.hash === '#admin' ? 'admin' : 'customer');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 4500);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(
    () =>
      onAuthStateChanged(auth, (next) => {
        setUser(next);
        setIsAdmin(false);
        if (!next || next.isAnonymous || !next.emailVerified) return;
        if (next.email === ADMIN_EMAIL) {
          setIsAdmin(true);
          return;
        }
        // Staff: a document at admins/{uid}, added in the Firebase console.
        getDoc(doc(db, 'admins', next.uid))
          .then((snap) => auth.currentUser?.uid === next.uid && setIsAdmin(snap.exists()))
          .catch(() => setIsAdmin(false));
      }),
    []
  );

  useEffect(() => {
    const warn = (what: string) => (error: Error) => console.warn(`${what} listener:`, error.message);
    const unsubs = [
      onSnapshot(
        doc(db, 'settings', 'cafe'),
        (snap) => {
          if (snap.exists()) setSettings({ ...INITIAL_SETTINGS, ...(snap.data() as CafeSettings) });
        },
        warn('Settings')
      ),
      // The price list is what makes ordering possible, so it marks "published".
      onSnapshot(
        doc(db, 'catalog', 'current'),
        (snap) => {
          if (snap.exists() || !snap.metadata.fromCache) setPublished(snap.exists());
        },
        warn('Catalog')
      ),
      onSnapshot(
        query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => setReviews(snap.docs.map((d) => ({ ...(d.data() as ReviewItem), id: d.id }))),
        warn('Reviews')
      ),
      onSnapshot(
        query(collection(db, 'rewards'), orderBy('streakDay'), limit(20)),
        (snap) => !snap.empty && setRewards(snap.docs.map((d) => ({ ...(d.data() as RewardProgram), id: d.id }))),
        warn('Rewards')
      ),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  useEffect(() => {
    if (!published) return;
    return onSnapshot(
      query(collection(db, 'menu_items'), orderBy('sortOrder')),
      (snap) => setMenu(snap.docs.map((d) => ({ ...(d.data() as MenuItem), id: d.id }))),
      (error) => console.warn('Menu listener:', error.message)
    );
  }, [published]);

  // A returning customer's anonymous session is restored by Firebase itself.
  useEffect(() => {
    if (orderIds.length > 0) void ensureSignedIn().catch(() => undefined);
  }, [orderIds.length]);

  useEffect(() => {
    setMyOrders([]);
    if (!user) return;
    const found = new Map<string, OrderRecord>();
    const publish = () =>
      setMyOrders(orderIds.flatMap((id) => (found.has(id) ? [found.get(id)!] : [])));
    const unsubs = orderIds.map((id) =>
      onSnapshot(
        doc(db, 'orders', id),
        (snap) => {
          if (snap.exists()) {
            found.set(id, { ...(snap.data({ serverTimestamps: 'estimate' }) as OrderRecord), id });
          } else {
            found.delete(id);
          }
          publish();
        },
        () => {
          // Deleted by the cafe, or placed from another account.
          found.delete(id);
          publish();
        }
      )
    );
    return () => unsubs.forEach((u) => u());
  }, [orderIds, user]);

  useEffect(() => {
    setAdminOrders([]);
    if (!isAdmin) return;
    const since = Timestamp.fromDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));
    let first = true;
    return onSnapshot(
      query(collection(db, 'orders'), where('createdAt', '>=', since), orderBy('createdAt', 'desc'), limit(500)),
      (snap) => {
        if (!first && snap.docChanges().some((c) => c.type === 'added')) playChime();
        first = false;
        setAdminOrders(
          snap.docs.map((d) => ({ ...(d.data({ serverTimestamps: 'estimate' }) as OrderRecord), id: d.id }))
        );
      },
      (error) => setNotice(`Could not load orders: ${error.message}`)
    );
  }, [isAdmin]);

  const cart = useMemo(() => resolveCart(lines, menu), [lines, menu]);

  const changeQuantity = useCallback(
    (id: string, quantity: number) => setLines((prev) => setQuantity(prev, id, quantity)),
    [setLines]
  );

  const placeOrder = useCallback(
    async (payload: CheckoutPayload) => {
      if (!published) throw new Error('Online ordering is not switched on yet. Please order at the counter.');
      const account = await ensureSignedIn();
      const { subtotal, deliveryFee, total } = cartTotals(cart, payload.orderType, settings);
      const quantity = cart.reduce((sum, i) => sum + i.quantity, 0);
      const orderId = `kt_${crypto.randomUUID().replace(/-/g, '')}`;

      const batch = writeBatch(db);
      batch.set(doc(db, 'rate_limits', account.uid), { orderId, lastOrderAt: serverTimestamp() });
      batch.set(doc(db, 'orders', orderId), {
        uid: account.uid,
        orderCode: `KT-${orderId.slice(3, 9).toUpperCase()}`,
        ...payload,
        itemsSummary: `${quantity} ${quantity === 1 ? 'item' : 'items'}`,
        items: cart.map(({ id, name, price, quantity: q }) => ({ id, name, price, quantity: q })),
        subtotal,
        deliveryFee,
        total,
        status: 'Pending',
        paid: false,
        timeLabel: new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
      } catch (error) {
        console.warn(error);
        throw new Error(
          'Order not placed. Wait a minute between orders, and check that prices and opening status have not just changed.'
        );
      }
      setOrderIds((prev) => [orderId, ...prev].slice(0, 20));
      setLines([]);
      setPage('orders');
    },
    [cart, published, settings, setLines, setOrderIds]
  );

  const submitReview = useCallback(async (review: { name: string; rating: number; comment: string }) => {
    const account = await ensureSignedIn();
    try {
      await setDoc(doc(db, 'reviews', account.uid), { ...review, createdAt: serverTimestamp() });
    } catch (error) {
      console.warn(error);
      throw new Error('Could not post. Each customer can leave one review.');
    }
  }, []);

  /** Runs an admin write and shows a readable message if it fails. */
  const adminWrite = useCallback(async (task: () => Promise<unknown>, success?: string) => {
    try {
      await task();
      if (success) setNotice(success);
      return true;
    } catch (error) {
      console.warn(error);
      setNotice('That change was not saved. Check your connection and admin access.');
      return false;
    }
  }, []);

  // Safe on a database that already has data: existing menu and settings are kept.
  const publishCafe = () =>
    adminWrite(async () => {
      const [catalog, shop, existingMenu, existingRewards] = await Promise.all([
        getDocFromServer(doc(db, 'catalog', 'current')),
        getDocFromServer(doc(db, 'settings', 'cafe')),
        getDocsFromServer(collection(db, 'menu_items')),
        getDocsFromServer(collection(db, 'rewards')),
      ]);
      if (catalog.exists()) return;
      const batch = writeBatch(db);
      const items = existingMenu.empty
        ? INITIAL_MENU_ITEMS
        : existingMenu.docs.map((d) => ({ ...(d.data() as MenuItem), id: d.id }));
      if (existingMenu.empty) items.forEach((m) => batch.set(doc(db, 'menu_items', m.id), m));
      batch.set(doc(db, 'catalog', 'current'), {
        items: Object.fromEntries(items.map((m) => [m.id, catalogEntry(m)])),
      });
      if (existingRewards.empty) INITIAL_REWARDS.forEach((r) => batch.set(doc(db, 'rewards', r.id), r));
      if (!shop.exists()) {
        batch.set(doc(db, 'settings', 'cafe'), { ...INITIAL_SETTINGS, updatedAt: serverTimestamp() });
      }
      await batch.commit();
    }, 'Your menu is live. Online ordering is on.');

  const saveMenuItem = (item: MenuItem) =>
    adminWrite(async () => {
      const batch = writeBatch(db);
      batch.set(doc(db, 'menu_items', item.id), item);
      batch.set(doc(db, 'catalog', 'current'), { items: { [item.id]: catalogEntry(item) } }, { merge: true });
      await batch.commit();
    }, `${item.name} saved`);

  const deleteMenuItem = (id: string) =>
    adminWrite(async () => {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'menu_items', id));
      batch.update(doc(db, 'catalog', 'current'), new FieldPath('items', id), deleteField());
      await batch.commit();
    }, 'Item removed');

  const updateOrder = (id: string, status: OrderStatus, paid: boolean) =>
    adminWrite(() => updateDoc(doc(db, 'orders', id), { status, paid, updatedAt: serverTimestamp() }));

  const toggleDarkMode = () => setDarkMode((d) => !d);
  const goTo = (next: 'customer' | 'admin') => {
    window.location.hash = next === 'admin' ? 'admin' : '';
    setView(next);
  };

  return (
    <div className="relative min-h-screen">
      <Backdrop />
      {view === 'customer' ? (
        <CustomerView
          page={page}
          setPage={setPage}
          darkMode={darkMode}
          toggleDarkMode={toggleDarkMode}
          menu={menu}
          cart={cart}
          changeQuantity={changeQuantity}
          orders={myOrders}
          onPlaceOrder={placeOrder}
          reviews={reviews}
          onSubmitReview={submitReview}
          rewards={rewards}
          settings={settings}
          onOpenAdmin={() => goTo('admin')}
        />
      ) : (
        <AdminView
          darkMode={darkMode}
          toggleDarkMode={toggleDarkMode}
          isAdmin={isAdmin}
          signedInEmail={user && !user.isAnonymous ? user.email : null}
          onSignIn={() =>
            void signInWithPopup(auth, googleProvider).catch(() => setNotice('Sign-in did not complete.'))
          }
          onSignOut={() => void signOut(auth)}
          onExit={() => goTo('customer')}
          needsPublish={published === false}
          onPublish={publishCafe}
          orders={adminOrders}
          onUpdateOrder={updateOrder}
          onDeleteOrder={(id) => adminWrite(() => deleteDoc(doc(db, 'orders', id)), 'Order deleted')}
          menu={menu}
          onSaveMenuItem={saveMenuItem}
          onDeleteMenuItem={deleteMenuItem}
          reviews={reviews}
          onDeleteReview={(id) => adminWrite(() => deleteDoc(doc(db, 'reviews', id)), 'Review deleted')}
          rewards={rewards}
          settings={settings}
          onSaveSettings={(next) =>
            adminWrite(
              () => setDoc(doc(db, 'settings', 'cafe'), { ...next, updatedAt: serverTimestamp() }),
              'Settings saved'
            )
          }
        />
      )}
      {notice && (
        <div role="status" className="glass-strong toast-in fixed top-4 left-1/2 z-[60] w-[90%] max-w-sm rounded-2xl px-4 py-3 text-center text-sm font-medium">
          {notice}
        </div>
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
