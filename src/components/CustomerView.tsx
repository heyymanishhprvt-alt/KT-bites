import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock, Coffee, Gift, Home, Minus, Moon, Pizza, Plus, Search, ShoppingCart, Star, Sun,
  Trash2, Utensils, X,
} from 'lucide-react';
import { KT_ASSETS, MENU_CATEGORIES } from '../data/ktBitesMenu.ts';
import { MAX_LINES, MAX_QTY, cartTotals, orderDate, streakDays, suggestions } from '../lib/logic.ts';
import type {
  CafeSettings, CartItem, MenuCategory, MenuItem, OrderRecord, ReviewItem, RewardProgram,
} from '../types.ts';

export type CustomerPage = 'home' | 'menu' | 'cart' | 'orders' | 'reviews' | 'rewards';

export interface CheckoutPayload {
  customerName: string;
  customerPhone: string;
  orderType: 'delivery' | 'pickup';
  address: string;
  notes: string;
}

interface Props {
  page: CustomerPage;
  setPage: (page: CustomerPage) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  menu: MenuItem[];
  cart: CartItem[];
  changeQuantity: (id: string, quantity: number) => void;
  orders: OrderRecord[];
  onPlaceOrder: (payload: CheckoutPayload) => Promise<void>;
  reviews: ReviewItem[];
  onSubmitReview: (review: { name: string; rating: number; comment: string }) => Promise<void>;
  rewards: RewardProgram[];
  settings: CafeSettings;
  onOpenAdmin: () => void;
}

const DETAILS_KEY = 'kt_bites_details_v1';

function savedDetails(): { name: string; phone: string; address: string } {
  try {
    return { name: '', phone: '', address: '', ...JSON.parse(localStorage.getItem(DETAILS_KEY) ?? '{}') };
  } catch {
    return { name: '', phone: '', address: '' };
  }
}

const delay = (i: number) => ({ '--i': Math.min(i, 8) }) as React.CSSProperties;

const Stars: React.FC<{ rating: number; size?: string }> = ({ rating, size = 'w-4 h-4' }) => (
  <span className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map((s) => (
      <Star key={s} className={`${size} ${s <= rating ? 'text-primary-500 fill-primary-500' : 'opacity-25'}`} />
    ))}
  </span>
);

const Stepper: React.FC<{ value: number; onChange: (v: number) => void }> = ({ value, onChange }) => (
  <span className="flex items-center gap-1">
    <button type="button" aria-label="Decrease quantity" onClick={() => onChange(value - 1)} className="btn btn-soft w-9 h-9">
      <Minus className="w-3.5 h-3.5" />
    </button>
    <span key={value} className="pop w-7 text-center font-semibold tabular-nums">{value}</span>
    <button type="button" aria-label="Increase quantity" disabled={value >= MAX_QTY} onClick={() => onChange(value + 1)} className="btn btn-soft w-9 h-9">
      <Plus className="w-3.5 h-3.5" />
    </button>
  </span>
);

const Sheet: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fade-in fixed inset-0 bg-black/55 z-50 flex items-end sm:items-center justify-center p-3" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="glass-strong sheet-in rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold">{title}</h3>
          <button type="button" aria-label="Close" onClick={onClose} className="btn btn-soft w-9 h-9">
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

const STEPS = ['Pending', 'Ready', 'Completed'] as const;
const STEP_LABELS = { Pending: 'Received', Ready: 'Ready', Completed: 'Done' };

export const CustomerView: React.FC<Props> = ({
  page, setPage, darkMode, toggleDarkMode, menu, cart, changeQuantity, orders, onPlaceOrder,
  reviews, onSubmitReview, rewards, settings, onOpenAdmin,
}) => {
  const [hindi, setHindi] = useState(false);
  const [category, setCategory] = useState<'All' | MenuCategory>('All');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<MenuItem | null>(null);
  const [quantity, setQuantityValue] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);

  const [orderType, setOrderType] = useState<'delivery' | 'pickup'>('delivery');
  const [details, setDetails] = useState(savedDetails);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [reviewing, setReviewing] = useState(false);
  const [review, setReview] = useState({ name: '', rating: 5, comment: '' });
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    return menu.filter(
      (m) =>
        (category === 'All' || m.category === category) &&
        (!term || `${m.name} ${m.description} ${m.category}`.toLowerCase().includes(term))
    );
  }, [menu, category, search]);

  const count = cart.reduce((sum, i) => sum + i.quantity, 0);
  const { subtotal, deliveryFee, total } = cartTotals(cart, orderType, settings);
  const picks = useMemo(() => suggestions(cart, menu), [cart, menu]);
  const streak = streakDays(orders, settings.minOrder);
  const goal = rewards.find((r) => r.streakDay > streak) ?? rewards[rewards.length - 1];

  const qtyOf = (id: string) => cart.find((c) => c.id === id)?.quantity ?? 0;
  const cartFull = cart.length >= MAX_LINES;
  const add = (item: MenuItem, extra = 1) => {
    if (item.available) changeQuantity(item.id, qtyOf(item.id) + extra);
  };

  const reorder = (order: OrderRecord) => {
    order.items.forEach((l) => {
      if (menu.some((m) => m.id === l.id && m.available)) changeQuantity(l.id, l.quantity);
    });
    setPage('cart');
  };

  const checkout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const name = details.name.trim();
    const address = details.address.trim();
    const problem = !settings.isOpen
      ? 'We are closed right now. Please order during opening hours.'
      : subtotal < settings.minOrder
        ? `Minimum order is ₹${settings.minOrder} before delivery fee.`
        : !name
          ? 'Please enter your name.'
          : !/^[6-9][0-9]{9}$/.test(details.phone)
            ? 'Please enter a valid 10-digit mobile number.'
            : orderType === 'delivery' && address.length < 3
              ? 'Please enter your delivery address.'
              : '';
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      try {
        localStorage.setItem(DETAILS_KEY, JSON.stringify(details));
      } catch {
        // Remembering details is optional.
      }
      await onPlaceOrder({
        customerName: name,
        customerPhone: details.phone,
        orderType,
        address: orderType === 'delivery' ? address : '',
        notes: notes.trim(),
      });
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place the order.');
    } finally {
      setBusy(false);
    }
  };

  const postReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !review.comment.trim()) return;
    setBusy(true);
    setReviewError('');
    try {
      await onSubmitReview({ name: review.name.trim() || 'Guest', rating: review.rating, comment: review.comment.trim() });
      setReview({ name: '', rating: 5, comment: '' });
      setReviewing(false);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Could not post your review.');
    } finally {
      setBusy(false);
    }
  };

  const rewardIcon = (name: string) => {
    const Icon = name === 'coffee' ? Coffee : name === 'pizza' ? Pizza : Utensils;
    return <Icon className="w-5 h-5 text-primary-500" />;
  };

  const heading = 'text-2xl font-extrabold mb-4';
  const muted = 'text-sm opacity-70';

  return (
    <div className="min-h-screen">
      <header className="glass-strong sticky top-0 z-40 border-x-0 border-t-0">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <button type="button" onClick={() => setPage('home')} className="flex items-center gap-3 cursor-pointer">
            <img src={KT_ASSETS.logo} alt="" className="w-9 h-9 rounded-full object-cover ring-2 ring-primary-100" />
            <span className="text-lg font-extrabold">KT Bites</span>
          </button>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setHindi((h) => !h)} aria-label="Change language" className="btn btn-soft h-9 px-3 text-xs">
              {hindi ? 'EN' : 'हि'}
            </button>
            <button type="button" onClick={toggleDarkMode} aria-label="Toggle dark mode" className="btn btn-soft w-9 h-9">
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button type="button" onClick={() => setPage('cart')} aria-label={`Open cart, ${count} items`} className="btn btn-soft relative w-9 h-9">
              <ShoppingCart className="w-4 h-4" />
              {count > 0 && (
                <span key={count} className="pop absolute -top-1.5 -right-1.5 bg-primary-600 text-white text-xs rounded-full min-w-5 h-5 px-1 flex items-center justify-center tabular-nums">
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main key={page} className="page-in max-w-3xl mx-auto p-4 pb-40">
        {page === 'home' && (
          <>
            <section className="relative overflow-hidden rounded-[2rem] h-80 mb-5 shadow-2xl">
              <img src={KT_ASSETS.pizza} alt="" className="hero-photo absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="absolute inset-x-3 bottom-3 rounded-3xl p-4 text-white border border-white/25 bg-white/10 backdrop-blur-md">
                <h1 className="text-2xl font-extrabold">{hindi ? 'KT Bites में आपका स्वागत है' : settings.shopName}</h1>
                <p className="text-sm text-primary-100 mb-3">{settings.tagline}</p>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => setPage('menu')} className="btn btn-gloss px-5 py-2.5 text-sm">
                    {hindi ? 'ऑर्डर करें' : 'Order now'}
                  </button>
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${settings.isOpen ? 'bg-green-400' : 'bg-red-400'}`} />
                    {settings.isOpen ? 'Open now' : 'Closed for orders'}
                  </span>
                </div>
              </div>
            </section>

            <div className="no-scrollbar flex gap-3 overflow-x-auto py-2 mb-4">
              {MENU_CATEGORIES.slice(1).map((c, i) => (
                <button key={c} type="button" style={delay(i)} onClick={() => { setCategory(c); setPage('menu'); }} className="glass lift glare rise shrink-0 rounded-2xl px-4 py-3 text-sm font-semibold cursor-pointer">
                  {c}
                </button>
              ))}
            </div>

            <button type="button" onClick={() => setPage('rewards')} className="lift glare rise w-full text-left rounded-3xl p-5 text-white bg-gradient-to-br from-primary-900 via-primary-700 to-primary-500 shadow-xl cursor-pointer">
              <span className="flex items-center gap-2 font-bold mb-1"><Gift className="w-5 h-5" /> Streak rewards</span>
              <span className="block text-sm text-primary-100">
                Order on consecutive days and earn free treats. View your streak →
              </span>
            </button>

            <p className="mt-6 text-center text-xs opacity-60">
              {settings.address}
              <br />
              <button type="button" onClick={onOpenAdmin} className="underline cursor-pointer mt-2">Staff login</button>
            </p>
          </>
        )}

        {page === 'menu' && (
          <>
            <h2 className={heading}>Our menu</h2>
            <label className="relative block mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search paneer, coffee, fries…" aria-label="Search menu" className="field pl-9!" />
            </label>
            <div className="no-scrollbar flex gap-2 mb-4 overflow-x-auto py-1">
              {MENU_CATEGORIES.map((c) => (
                <button key={c} type="button" onClick={() => setCategory(c)} className={`btn px-4 py-2 text-sm whitespace-nowrap shrink-0 ${category === c ? 'btn-gloss' : 'glass'}`}>
                  {c}
                </button>
              ))}
            </div>
            {shown.length === 0 && <p className="glass rounded-3xl p-6 text-center">Nothing matches that. Try another word.</p>}
            <div key={category} className="grid gap-3 sm:grid-cols-2">
              {shown.map((item, i) => (
                <article key={item.id} style={delay(i)} className="glass lift glare rise rounded-3xl p-3 flex gap-3">
                  <button type="button" aria-label={`View ${item.name}`} onClick={() => { setSelected(item); setQuantityValue(1); }} className="w-24 h-24 shrink-0 overflow-hidden rounded-2xl cursor-pointer">
                    <img src={item.image} alt="" loading="lazy" className={`zoom w-full h-full object-cover ${item.available ? '' : 'grayscale'}`} />
                  </button>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <h3 className="font-bold leading-snug">
                      <span aria-label="Vegetarian" className="inline-block w-2.5 h-2.5 mr-1.5 rounded-full bg-green-600 ring-2 ring-green-600/30" />
                      {item.name}
                    </h3>
                    <p className="text-xs opacity-65 line-clamp-2 mb-auto">{item.description}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-lg font-extrabold text-primary-600 tabular-nums">₹{item.price}</span>
                      {!item.available ? (
                        <span className="text-xs font-semibold opacity-60">Sold out</span>
                      ) : qtyOf(item.id) > 0 ? (
                        <Stepper value={qtyOf(item.id)} onChange={(v) => changeQuantity(item.id, v)} />
                      ) : (
                        <button type="button" disabled={cartFull} onClick={() => add(item)} className="btn btn-gloss px-4 py-2 text-sm">
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {page === 'cart' && (
          <>
            <h2 className={heading}>Your cart</h2>
            {cart.length === 0 ? (
              <div className="glass rounded-3xl text-center py-12">
                <ShoppingCart className="w-12 h-12 opacity-30 mx-auto mb-3" />
                <p className="mb-4">Your cart is empty</p>
                <button type="button" onClick={() => setPage('menu')} className="btn btn-gloss px-6 py-2.5">Browse menu</button>
              </div>
            ) : (
              <>
                <div className="space-y-3 mb-4">
                  {cart.map((item) => (
                    <div key={item.id} className="glass rise rounded-2xl p-3 flex items-center gap-3">
                      <img src={item.image} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-sm truncate">{item.name}</h3>
                        <p className={`${muted} tabular-nums`}>₹{item.price * item.quantity}</p>
                      </div>
                      <Stepper value={item.quantity} onChange={(v) => changeQuantity(item.id, v)} />
                      <button type="button" aria-label={`Remove ${item.name}`} onClick={() => changeQuantity(item.id, 0)} className="text-red-500 p-1 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                {cartFull && <p className={`${muted} mb-3`}>One order holds up to {MAX_LINES} different items.</p>}

                {!cartFull && picks.length > 0 && (
                  <section className="mb-4">
                    <h3 className="font-bold mb-1">Goes well with your order</h3>
                    <div className="no-scrollbar flex gap-3 overflow-x-auto py-2">
                      {picks.map((p) => (
                        <button key={p.id} type="button" onClick={() => add(p)} className="glass lift shrink-0 w-32 rounded-2xl p-2 text-left cursor-pointer">
                          <img src={p.image} alt="" className="w-full h-16 rounded-xl object-cover mb-1" />
                          <span className="block text-xs font-semibold truncate">{p.name}</span>
                          <span className="text-xs text-primary-600 font-bold">+ ₹{p.price}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                <form onSubmit={checkout} noValidate className="glass-strong rounded-3xl p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {(['delivery', 'pickup'] as const).map((t) => (
                      <button key={t} type="button" aria-pressed={orderType === t} onClick={() => setOrderType(t)} className={`btn py-2.5 text-sm ${orderType === t ? 'btn-gloss' : 'btn-soft'}`}>
                        {t === 'delivery' ? 'Home delivery' : 'Cafe pickup'}
                      </button>
                    ))}
                  </div>
                  <input className="field" autoComplete="name" maxLength={80} placeholder="Your name" aria-label="Your name" value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} />
                  <input className="field tabular-nums" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="10-digit mobile number" aria-label="Mobile number" value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
                  {orderType === 'delivery' && (
                    <input className="field rise" autoComplete="street-address" maxLength={240} placeholder="Delivery address" aria-label="Delivery address" value={details.address} onChange={(e) => setDetails({ ...details, address: e.target.value })} />
                  )}
                  <input className="field" maxLength={240} placeholder="Cooking notes (optional)" aria-label="Cooking notes" value={notes} onChange={(e) => setNotes(e.target.value)} />

                  <dl className="text-sm space-y-1 pt-1 tabular-nums">
                    <div className="flex justify-between"><dt>Subtotal</dt><dd>₹{subtotal}</dd></div>
                    <div className="flex justify-between">
                      <dt>Delivery {orderType === 'delivery' && `(free over ₹${settings.freeDeliveryThreshold})`}</dt>
                      <dd>{deliveryFee === 0 ? 'Free' : `₹${deliveryFee}`}</dd>
                    </div>
                    <div className="flex justify-between text-lg font-extrabold pt-1"><dt>Total</dt><dd className="text-primary-600">₹{total}</dd></div>
                  </dl>
                  <p className={muted}>Pay by cash or UPI when you receive it.</p>
                  {subtotal < settings.minOrder && (
                    <p className="text-sm font-semibold">Add ₹{settings.minOrder - subtotal} more to reach the ₹{settings.minOrder} minimum.</p>
                  )}
                  {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}
                  <button type="submit" disabled={busy || !settings.isOpen} className="btn btn-gloss w-full py-3.5">
                    {busy ? 'Placing order…' : settings.isOpen ? `Place order · ₹${total}` : 'Closed for orders'}
                  </button>
                </form>
              </>
            )}
          </>
        )}

        {page === 'orders' && (
          <>
            <h2 className={heading}>Your orders</h2>
            {orders.length === 0 && (
              <div className="glass rounded-3xl p-6 text-center">
                <Clock className="w-10 h-10 text-primary-500 mx-auto mb-3" />
                <p className="mb-4">No recent orders on this device.</p>
                <button type="button" onClick={() => setPage('menu')} className="btn btn-gloss px-5 py-2.5 text-sm">Order from menu</button>
              </div>
            )}
            <div className="space-y-3">
              {orders.map((order, i) => {
                const step = STEPS.indexOf(order.status as (typeof STEPS)[number]);
                const open = expanded === order.id;
                return (
                  <article key={order.id} style={delay(i)} className="glass rise rounded-3xl p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-bold tabular-nums">#{order.orderCode}</h3>
                        <p className={muted}>
                          {orderDate(order)?.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {order.timeLabel} · {order.orderType === 'pickup' ? 'Pickup' : 'Delivery'}
                        </p>
                      </div>
                      <span className="text-lg font-extrabold text-primary-600 tabular-nums">₹{order.total}</span>
                    </div>
                    {order.status === 'Cancelled' ? (
                      <p className="text-sm font-semibold text-red-600">Cancelled by the cafe</p>
                    ) : (
                      <ol className="grid grid-cols-3 gap-2" aria-label={`Status: ${STEP_LABELS[STEPS[step] ?? 'Pending']}`}>
                        {STEPS.map((s, n) => (
                          <li key={s} className="text-center text-xs font-semibold">
                            <span className={`block h-2 rounded-full mb-1 transition-colors duration-700 ${n <= step ? 'bg-primary-500' : 'bg-primary-500/20'} ${n === step && n < 2 ? 'pulse-ring' : ''}`} />
                            {STEP_LABELS[s]}
                          </li>
                        ))}
                      </ol>
                    )}
                    <div className="flex gap-2 mt-3">
                      <button type="button" onClick={() => setExpanded(open ? null : order.id)} className="btn btn-soft flex-1 py-2 text-sm">{open ? 'Hide details' : 'View details'}</button>
                      <button type="button" onClick={() => reorder(order)} className="btn btn-gloss flex-1 py-2 text-sm">Order again</button>
                    </div>
                    {open && (
                      <div className="rise mt-3 space-y-1 text-sm tabular-nums">
                        {order.items.map((l) => (
                          <div key={l.id} className="flex justify-between"><span>{l.quantity}× {l.name}</span><span>₹{l.price * l.quantity}</span></div>
                        ))}
                        <p className={muted}>{order.paid ? 'Paid' : 'Pay by cash or UPI'}</p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}

        {page === 'reviews' && (
          <>
            <h2 className={heading}>Reviews</h2>
            <button type="button" onClick={() => setReviewing(true)} className="btn btn-gloss w-full py-3 mb-3"><Plus className="w-4 h-4" /> Write a review</button>
            {settings.googleReviewUrl.startsWith('https://') && (
              <a href={settings.googleReviewUrl} target="_blank" rel="noreferrer" className="btn glass w-full py-3 mb-4 text-sm">Rate us on Google</a>
            )}
            {reviews.length === 0 && <p className="glass rounded-3xl p-6 text-center">No reviews yet. Be the first.</p>}
            <div className="space-y-3">
              {reviews.map((r, i) => (
                <article key={r.id} style={delay(i)} className="glass lift rise rounded-3xl p-4">
                  <div className="flex justify-between items-center mb-1">
                    <h3 className="font-bold">{r.name}</h3>
                    <span className={muted}>{orderDate(r)?.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) ?? 'Just now'}</span>
                  </div>
                  <Stars rating={r.rating} />
                  <p className="text-sm mt-2 break-words">{r.comment}</p>
                </article>
              ))}
            </div>
          </>
        )}

        {page === 'rewards' && (
          <>
            <h2 className={heading}>Rewards</h2>
            <div className="rise rounded-3xl p-5 mb-4 text-white bg-gradient-to-br from-primary-900 via-primary-700 to-primary-500 shadow-xl">
              <p className="text-sm text-primary-100">Your streak</p>
              <p className="text-4xl font-extrabold tabular-nums mb-3">{streak} {streak === 1 ? 'day' : 'days'}</p>
              {goal && (
                <>
                  <div className="h-3 rounded-full bg-white/25 overflow-hidden">
                    <div className="h-full rounded-full bg-primary-100 transition-all duration-1000" style={{ width: `${Math.min(100, (streak / goal.streakDay) * 100)}%` }} />
                  </div>
                  <p className="text-sm mt-2 text-primary-100">
                    {streak >= goal.streakDay ? `You earned ${goal.title}. Show this at the counter.` : `${goal.streakDay - streak} more for ${goal.title}`}
                  </p>
                </>
              )}
              <p className="text-xs mt-2 text-primary-100">Counts paid orders of ₹{settings.minOrder}+ on consecutive days, on this device.</p>
            </div>
            <div className="space-y-3">
              {rewards.map((r, i) => (
                <div key={r.id} style={delay(i)} className="glass lift glare rise rounded-3xl p-4 flex items-center gap-3">
                  <span className="w-12 h-12 rounded-2xl bg-primary-500/15 flex items-center justify-center shrink-0">{rewardIcon(r.icon)}</span>
                  <div>
                    <h3 className="font-bold">Day {r.streakDay} · {r.title}</h3>
                    <p className={muted}>Worth ₹{r.valueInr} · {r.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      {count > 0 && page !== 'cart' && (
        <div className="fixed bottom-24 inset-x-3 z-40 max-w-md mx-auto">
          <button type="button" onClick={() => setPage('cart')} className="btn btn-gloss sheet-in w-full px-5 py-3.5 justify-between!">
            <span className="tabular-nums">{count} {count === 1 ? 'item' : 'items'} · ₹{subtotal}</span>
            <span className="flex items-center gap-1.5">View cart <ShoppingCart className="w-4 h-4" /></span>
          </button>
        </div>
      )}

      <nav className="fixed bottom-3 inset-x-3 z-40 max-w-md mx-auto glass-strong rounded-3xl p-1.5 flex justify-around">
        {([
          { id: 'home', label: hindi ? 'होम' : 'Home', Icon: Home },
          { id: 'menu', label: hindi ? 'मेनू' : 'Menu', Icon: Utensils },
          { id: 'orders', label: hindi ? 'ऑर्डर' : 'Orders', Icon: Clock },
          { id: 'reviews', label: hindi ? 'रिव्यू' : 'Reviews', Icon: Star },
          { id: 'rewards', label: hindi ? 'इनाम' : 'Rewards', Icon: Gift },
        ] as const).map(({ id, label, Icon }) => (
          <button key={id} type="button" aria-current={page === id ? 'page' : undefined} onClick={() => setPage(id)} className={`btn flex-col gap-0.5! px-3 py-1.5 ${page === id ? 'btn-gloss' : 'opacity-70'}`}>
            <Icon className="w-5 h-5" />
            <span className="text-[11px]">{label}</span>
          </button>
        ))}
      </nav>

      {selected && (
        <Sheet title={selected.name} onClose={() => setSelected(null)}>
          <img src={selected.image} alt={selected.name} className="w-full h-48 object-cover rounded-2xl mb-3" />
          <p className="text-sm opacity-75 mb-3">{selected.serving} · {selected.description}</p>
          <div className="flex items-center justify-between mb-4">
            <span className="text-2xl font-extrabold text-primary-600 tabular-nums">₹{selected.price}</span>
            <Stepper value={quantity} onChange={(v) => setQuantityValue(Math.max(1, Math.min(MAX_QTY, v)))} />
          </div>
          <button
            type="button"
            disabled={!selected.available || (cartFull && !qtyOf(selected.id))}
            onClick={() => { add(selected, quantity); setSelected(null); }}
            className="btn btn-gloss w-full py-3.5"
          >
            {selected.available ? `Add to cart · ₹${selected.price * quantity}` : 'Sold out'}
          </button>
        </Sheet>
      )}

      {reviewing && (
        <Sheet title="Write a review" onClose={() => setReviewing(false)}>
          <form onSubmit={postReview} className="space-y-3">
            <input className="field" maxLength={80} placeholder="Your name" aria-label="Your name" value={review.name} onChange={(e) => setReview({ ...review, name: e.target.value })} />
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} type="button" aria-label={`${s} stars`} onClick={() => setReview({ ...review, rating: s })} className="p-1 cursor-pointer transition-transform active:scale-125">
                  <Star className={`w-8 h-8 ${s <= review.rating ? 'text-primary-500 fill-primary-500' : 'opacity-25'}`} />
                </button>
              ))}
            </div>
            <textarea className="field" rows={4} maxLength={500} required placeholder="How was it?" aria-label="Comment" value={review.comment} onChange={(e) => setReview({ ...review, comment: e.target.value })} />
            {reviewError && <p role="alert" className="text-sm font-semibold text-red-600">{reviewError}</p>}
            <button type="submit" disabled={busy} className="btn btn-gloss w-full py-3">{busy ? 'Posting…' : 'Post review'}</button>
          </form>
        </Sheet>
      )}
    </div>
  );
};
