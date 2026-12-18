import React, { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import {
  BarChart3, Cog, Edit3, Gift, LogIn, LogOut, Moon, Phone, Plus, ShoppingBag, Star, Sun,
  Trash2, Utensils, X,
} from 'lucide-react';
import { KT_ASSETS, MENU_CATEGORIES } from '../data/ktBitesMenu.ts';
import { dayKey, lastDays, orderDate } from '../lib/logic.ts';
import type {
  CafeSettings, MenuCategory, MenuItem, OrderRecord, OrderStatus, ReviewItem, RewardProgram,
} from '../types.ts';

type AdminPage = 'dashboard' | 'orders' | 'menu' | 'reviews' | 'rewards' | 'settings';

interface Props {
  darkMode: boolean;
  toggleDarkMode: () => void;
  isAdmin: boolean;
  signedInEmail: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onExit: () => void;
  needsPublish: boolean;
  onPublish: () => Promise<boolean>;
  orders: OrderRecord[];
  onUpdateOrder: (id: string, status: OrderStatus, paid: boolean) => Promise<boolean>;
  onDeleteOrder: (id: string) => Promise<boolean>;
  menu: MenuItem[];
  onSaveMenuItem: (item: MenuItem) => Promise<boolean>;
  onDeleteMenuItem: (id: string) => Promise<boolean>;
  reviews: ReviewItem[];
  onDeleteReview: (id: string) => Promise<boolean>;
  rewards: RewardProgram[];
  settings: CafeSettings;
  onSaveSettings: (next: CafeSettings) => Promise<boolean>;
}

const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  Pending: ['Ready', 'Completed', 'Cancelled'],
  Ready: ['Pending', 'Completed', 'Cancelled'],
  Completed: [],
  Cancelled: [],
};

const CATEGORY_IMAGE: Record<MenuCategory, string> = {
  Pizza: KT_ASSETS.pizza,
  Burger: KT_ASSETS.burgerFries,
  Fries: KT_ASSETS.burgerFries,
  Sandwich: KT_ASSETS.sandwichBreads,
  Breads: KT_ASSETS.sandwichBreads,
  Maggie: KT_ASSETS.maggiePasta,
  Pasta: KT_ASSETS.maggiePasta,
  'Cold beverages': KT_ASSETS.beverages,
  'Hot beverages': KT_ASSETS.beverages,
};

const SalesCharts: React.FC<{ orders: OrderRecord[] }> = ({ orders }) => {
  const sales = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLCanvasElement>(null);

  const data = useMemo(() => {
    const days = lastDays(7);
    const week = new Set(days.map(dayKey));
    const byDay = new Map<string, number>();
    const byItem = new Map<string, number>();
    orders.forEach((o) => {
      const d = orderDate(o);
      if (!d || o.status === 'Cancelled' || !week.has(dayKey(d))) return;
      byDay.set(dayKey(d), (byDay.get(dayKey(d)) ?? 0) + o.total);
      o.items.forEach((l) => byItem.set(l.name, (byItem.get(l.name) ?? 0) + l.quantity));
    });
    return {
      labels: days.map((d) => d.toLocaleDateString('en-IN', { weekday: 'short' })),
      values: days.map((d) => byDay.get(dayKey(d)) ?? 0),
      items: [...byItem].sort((a, b) => b[1] - a[1]).slice(0, 5),
    };
  }, [orders]);

  useEffect(() => {
    if (!sales.current || !top.current) return;
    Chart.defaults.color = '#a07c66';
    const line = new Chart(sales.current, {
      type: 'line',
      data: {
        labels: data.labels,
        datasets: [{ label: 'Sales (₹)', data: data.values, borderColor: '#d9822b', backgroundColor: 'rgba(217,130,43,0.18)', fill: true, tension: 0.35 }],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } },
    });
    const bar = new Chart(top.current, {
      type: 'bar',
      data: {
        labels: data.items.map(([name]) => name),
        datasets: [{ label: 'Sold', data: data.items.map(([, n]) => n), backgroundColor: '#d9822b', borderRadius: 8 }],
      },
      options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } },
    });
    return () => {
      line.destroy();
      bar.destroy();
    };
  }, [data]);

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <div className="glass rise rounded-3xl p-4">
        <h3 className="font-bold mb-3">Sales, last 7 days</h3>
        <div className="h-56"><canvas ref={sales} /></div>
      </div>
      <div className="glass rise rounded-3xl p-4">
        <h3 className="font-bold mb-3">Top items, last 7 days</h3>
        <div className="h-56"><canvas ref={top} /></div>
      </div>
    </div>
  );
};

export const AdminView: React.FC<Props> = (props) => {
  const { orders, menu, reviews, rewards, settings, isAdmin } = props;
  const [page, setPage] = useState<AdminPage>('dashboard');
  const [status, setStatus] = useState<'All' | OrderStatus>('All');
  const [category, setCategory] = useState<'All' | MenuCategory>('All');
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [draft, setDraft] = useState(settings);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const run = async (task: () => Promise<boolean>) => {
    setBusy(true);
    const ok = await task();
    setBusy(false);
    return ok;
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-5">
        <div className="glass-strong sheet-in rounded-3xl p-7 w-full max-w-sm text-center">
          <img src={KT_ASSETS.logo} alt="" className="w-20 h-20 rounded-full mx-auto mb-4 object-cover" />
          <h1 className="text-xl font-extrabold mb-2">Staff area</h1>
          <p className="text-sm opacity-70 mb-5">
            {props.signedInEmail ? `${props.signedInEmail} does not have admin access.` : 'Sign in with an approved Google account.'}
          </p>
          <button type="button" onClick={props.signedInEmail ? props.onSignOut : props.onSignIn} className="btn btn-gloss w-full py-3 mb-3">
            {props.signedInEmail ? <><LogOut className="w-4 h-4" /> Sign out</> : <><LogIn className="w-4 h-4" /> Sign in with Google</>}
          </button>
          <button type="button" onClick={props.onExit} className="btn btn-soft w-full py-3">Back to menu</button>
        </div>
      </div>
    );
  }

  const today = dayKey(new Date());
  const todays = orders.filter((o) => {
    const d = orderDate(o);
    return d && dayKey(d) === today && o.status !== 'Cancelled';
  });
  const pending = orders.filter((o) => o.status === 'Pending').length;
  const rating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '—';
  const stats = [
    { label: "Today's sales", value: `₹${todays.reduce((s, o) => s + o.total, 0).toLocaleString('en-IN')}` },
    { label: "Today's orders", value: todays.length },
    { label: 'Waiting now', value: pending },
    { label: 'Avg. rating', value: rating },
  ];

  const newItem = (): MenuItem => ({
    id: `item_${Date.now()}`, name: '', description: '', price: 99, category: 'Pizza', serving: 'Serves 1',
    image: KT_ASSETS.pizza, available: true, sortOrder: Math.max(0, ...menu.map((m) => m.sortOrder)) + 1,
  });

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim() || editing.price < 1) return;
    const ok = await run(() =>
      props.onSaveMenuItem({
        ...editing,
        name: editing.name.trim(),
        description: editing.description.trim() || 'Freshly prepared at KT Bites',
      })
    );
    if (ok) setEditing(null);
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', Icon: BarChart3 },
    { id: 'orders', label: 'Orders', Icon: ShoppingBag },
    { id: 'menu', label: 'Menu', Icon: Utensils },
    { id: 'reviews', label: 'Reviews', Icon: Star },
    { id: 'rewards', label: 'Rewards', Icon: Gift },
    { id: 'settings', label: 'Settings', Icon: Cog },
  ] as const;

  const orderCard = (o: OrderRecord) => (
    <article key={o.id} className={`glass rise rounded-3xl p-4 ${o.status === 'Pending' ? 'ring-2 ring-primary-500/60' : ''}`}>
      <div className="flex justify-between items-start gap-2">
        <div>
          <h3 className="font-extrabold tabular-nums">#{o.orderCode} · ₹{o.total}</h3>
          <p className="text-xs opacity-70">
            {orderDate(o)?.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })} · {o.orderType === 'pickup' ? 'Pickup' : 'Delivery'}
          </p>
        </div>
        <span className="btn-soft rounded-full px-3 py-1 text-xs font-bold">{o.status}</span>
      </div>
      <ul className="my-2 text-sm font-medium">
        {o.items.map((l) => <li key={l.id}>{l.quantity}× {l.name}</li>)}
      </ul>
      <p className="text-sm">{o.customerName}</p>
      <a href={`tel:+91${o.customerPhone}`} className="text-sm font-semibold text-primary-600 inline-flex items-center gap-1 tabular-nums">
        <Phone className="w-3.5 h-3.5" /> {o.customerPhone}
      </a>
      {o.address && <p className="text-sm break-words">📍 {o.address}</p>}
      {o.notes && <p className="text-sm break-words rounded-xl bg-primary-500/15 px-3 py-1.5 mt-2">Note: {o.notes}</p>}
      <div className="flex flex-wrap gap-2 mt-3">
        {NEXT_STATUS[o.status].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => (s !== 'Cancelled' && s !== 'Completed') || window.confirm(`Mark #${o.orderCode} as ${s}? This cannot be undone.`) ? void props.onUpdateOrder(o.id, s, o.paid) : undefined}
            className={`btn px-3 py-2 text-xs ${s === 'Ready' ? 'btn-gloss' : 'btn-soft'}`}
          >
            {s === 'Pending' ? 'Back to pending' : s}
          </button>
        ))}
        <button type="button" onClick={() => void props.onUpdateOrder(o.id, o.status, !o.paid)} className={`btn px-3 py-2 text-xs ${o.paid ? 'bg-green-700 text-white' : 'btn-soft'}`}>
          {o.paid ? 'Paid ✓' : 'Mark paid'}
        </button>
        <button type="button" aria-label="Delete order" onClick={() => window.confirm(`Delete #${o.orderCode} permanently?`) && void props.onDeleteOrder(o.id)} className="btn ml-auto px-2 py-2 text-red-600">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </article>
  );

  const field = (label: string, node: React.ReactNode) => (
    <label className="block text-sm font-semibold">
      {label}
      <span className="block mt-1 font-normal">{node}</span>
    </label>
  );
  const textSetting = (key: 'shopName' | 'tagline' | 'address' | 'phone' | 'googleReviewUrl', label: string) =>
    field(label, <input className="field" maxLength={key === 'googleReviewUrl' ? 300 : 200} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />);
  const numberSetting = (key: 'deliveryFee' | 'freeDeliveryThreshold' | 'minOrder', label: string) =>
    field(label, <input className="field" type="number" min={0} step={1} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: Math.max(0, Math.round(Number(e.target.value) || 0)) })} />);

  return (
    <div className="min-h-screen lg:flex">
      <nav className="glass-strong z-40 fixed bottom-3 inset-x-3 rounded-3xl p-1.5 flex justify-between lg:sticky lg:top-3 lg:bottom-auto lg:m-3 lg:w-56 lg:h-[calc(100vh-1.5rem)] lg:flex-col lg:justify-start lg:gap-2 lg:p-3">
        {tabs.map(({ id, label, Icon }) => (
          <button key={id} type="button" onClick={() => setPage(id)} aria-current={page === id ? 'page' : undefined} className={`btn relative flex-col gap-0.5! px-2 py-1.5 text-[10px] lg:flex-row lg:gap-3! lg:justify-start! lg:px-4 lg:py-3 lg:text-sm ${page === id ? 'btn-gloss' : 'opacity-75'}`}>
            <Icon className="w-4 h-4" />
            {label}
            {id === 'orders' && pending > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] rounded-full min-w-4 h-4 px-1 flex items-center justify-center">{pending}</span>
            )}
          </button>
        ))}
      </nav>

      <main className="flex-1 min-w-0 p-4 pb-28 lg:pb-4">
        <header className="flex items-center justify-between gap-3 mb-4">
          <h1 className="text-2xl font-extrabold">{tabs.find((t) => t.id === page)?.label}</h1>
          <div className="flex gap-2">
            <button type="button" onClick={props.toggleDarkMode} aria-label="Toggle dark mode" className="btn btn-soft w-9 h-9">
              {props.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button type="button" onClick={props.onExit} className="btn btn-soft px-3 h-9 text-xs">Menu view</button>
            <button type="button" onClick={props.onSignOut} aria-label="Sign out" className="btn btn-soft w-9 h-9"><LogOut className="w-4 h-4" /></button>
          </div>
        </header>

        {props.needsPublish && (
          <div className="glass-strong rise rounded-3xl p-5 mb-4">
            <h2 className="font-bold mb-1">Switch on online ordering</h2>
            <p className="text-sm opacity-75 mb-3">This publishes your price list. An empty database also gets the starter menu, rewards and settings. Check prices and settings afterwards.</p>
            <button type="button" disabled={busy} onClick={() => void run(props.onPublish)} className="btn btn-gloss px-5 py-2.5">{busy ? 'Publishing…' : 'Publish menu'}</button>
          </div>
        )}

        <div key={page} className="page-in">
          {page === 'dashboard' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {stats.map((s, i) => (
                  <div key={s.label} style={{ '--i': i } as React.CSSProperties} className="glass lift glare rise rounded-3xl p-4">
                    <p className="text-xs opacity-70">{s.label}</p>
                    <p className="text-2xl font-extrabold tabular-nums">{s.value}</p>
                  </div>
                ))}
              </div>
              <SalesCharts orders={orders} />
            </div>
          )}

          {page === 'orders' && (
            <>
              <p className="text-xs opacity-70 mb-2">Live orders from the last 30 days. Call to confirm any order that looks unusual.</p>
              <select className="field mb-3 max-w-xs" aria-label="Filter orders" value={status} onChange={(e) => setStatus(e.target.value as 'All' | OrderStatus)}>
                {['All', 'Pending', 'Ready', 'Completed', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}
              </select>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {orders.filter((o) => status === 'All' || o.status === status).map(orderCard)}
              </div>
              {orders.length === 0 && <p className="glass rounded-3xl p-6 text-center">No orders yet. New ones appear here with a chime.</p>}
            </>
          )}

          {page === 'menu' && (
            <>
              <div className="flex gap-2 mb-3">
                <select className="field" aria-label="Filter category" value={category} onChange={(e) => setCategory(e.target.value as 'All' | MenuCategory)}>
                  {MENU_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
                <button type="button" disabled={props.needsPublish} onClick={() => setEditing(newItem())} className="btn btn-gloss px-4 shrink-0"><Plus className="w-4 h-4" /> Add item</button>
              </div>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {menu.filter((m) => category === 'All' || m.category === category).map((m) => (
                  <div key={m.id} className="glass lift rounded-3xl p-3 flex items-center gap-3">
                    <img src={m.image} alt="" loading="lazy" className="w-16 h-16 rounded-2xl object-cover" />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm truncate">{m.name}</h3>
                      <p className="text-sm font-extrabold text-primary-600">₹{m.price}</p>
                      <button type="button" disabled={props.needsPublish} onClick={() => void props.onSaveMenuItem({ ...m, available: !m.available })} className={`text-xs font-bold cursor-pointer ${m.available ? 'text-green-700' : 'text-red-600'}`}>
                        {m.available ? '● Available' : '● Sold out'}
                      </button>
                    </div>
                    <button type="button" disabled={props.needsPublish} aria-label={`Edit ${m.name}`} onClick={() => setEditing(m)} className="btn btn-soft w-9 h-9"><Edit3 className="w-4 h-4" /></button>
                    <button type="button" disabled={props.needsPublish} aria-label={`Delete ${m.name}`} onClick={() => window.confirm(`Delete ${m.name}?`) && void props.onDeleteMenuItem(m.id)} className="btn w-9 h-9 text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            </>
          )}

          {page === 'reviews' && (
            <div className="space-y-3">
              {reviews.length === 0 && <p className="glass rounded-3xl p-6 text-center">No reviews yet.</p>}
              {reviews.map((r) => (
                <div key={r.id} className="glass rise rounded-3xl p-4 flex justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold">{r.name} · {r.rating}★</h3>
                    <p className="text-sm break-words">{r.comment}</p>
                  </div>
                  <button type="button" aria-label="Delete review" onClick={() => window.confirm('Delete this review?') && void props.onDeleteReview(r.id)} className="btn w-9 h-9 text-red-600 shrink-0"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}

          {page === 'rewards' && (
            <div className="grid gap-3 md:grid-cols-3">
              {rewards.map((r) => (
                <div key={r.id} className="glass lift rise rounded-3xl p-5">
                  <Gift className="w-6 h-6 text-primary-500 mb-2" />
                  <h3 className="font-bold">Day {r.streakDay} · {r.title}</h3>
                  <p className="text-sm opacity-70">Worth ₹{r.valueInr}. {r.description}</p>
                </div>
              ))}
              <p className="text-sm opacity-70 md:col-span-3">Check the customer's streak on their phone before giving a reward.</p>
            </div>
          )}

          {page === 'settings' && (
            <form
              className="max-w-3xl grid gap-4 md:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => props.onSaveSettings(draft));
              }}
            >
              <div className="glass rounded-3xl p-4 space-y-3">
                {textSetting('shopName', 'Cafe name')}
                {textSetting('tagline', 'Tagline')}
                {textSetting('address', 'Address')}
                {textSetting('phone', 'Phone')}
                {textSetting('googleReviewUrl', 'Google review link (https://…)')}
              </div>
              <div className="glass rounded-3xl p-4 space-y-3">
                <label className="flex items-center justify-between font-semibold">
                  Open for orders
                  <input type="checkbox" className="w-6 h-6 accent-primary-500" checked={draft.isOpen} onChange={(e) => setDraft({ ...draft, isOpen: e.target.checked })} />
                </label>
                {numberSetting('deliveryFee', 'Delivery fee (₹)')}
                {numberSetting('freeDeliveryThreshold', 'Free delivery over (₹)')}
                {numberSetting('minOrder', 'Minimum order (₹)')}
                <button type="submit" disabled={busy || props.needsPublish} className="btn btn-gloss w-full py-3">{busy ? 'Saving…' : 'Save changes'}</button>
              </div>
            </form>
          )}
        </div>
      </main>

      {editing && (
        <div className="fade-in fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4">
          <form onSubmit={saveItem} className="glass-strong sheet-in rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold">Menu item</h3>
              <button type="button" aria-label="Close" onClick={() => setEditing(null)} className="btn btn-soft w-9 h-9"><X className="w-4 h-4" /></button>
            </div>
            {field('Name', <input className="field" required maxLength={80} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />)}
            {field('Category', (
              <select className="field" value={editing.category} onChange={(e) => {
                const next = e.target.value as MenuCategory;
                setEditing({ ...editing, category: next, image: CATEGORY_IMAGE[next] });
              }}>
                {MENU_CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c}>{c}</option>)}
              </select>
            ))}
            {field('Price (₹)', <input className="field" type="number" required min={1} max={50000} step={1} value={editing.price || ''} onChange={(e) => setEditing({ ...editing, price: Math.round(Number(e.target.value)) })} />)}
            {field('Description', <textarea className="field" rows={2} maxLength={200} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />)}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="w-5 h-5 accent-primary-500" checked={editing.available} onChange={(e) => setEditing({ ...editing, available: e.target.checked })} />
              Available for ordering
            </label>
            <button type="submit" disabled={busy} className="btn btn-gloss w-full py-3">{busy ? 'Saving…' : 'Save item'}</button>
          </form>
        </div>
      )}
    </div>
  );
};
