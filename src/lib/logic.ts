import type { CafeSettings, CartItem, CartLine, MenuItem, OrderRecord } from '../types.ts';

// These limits mirror firestore.rules. Change both together.
export const MAX_LINES = 12;
export const MAX_QTY = 20;

export function setQuantity(lines: CartLine[], id: string, quantity: number): CartLine[] {
  const qty = Math.min(MAX_QTY, Math.floor(quantity));
  if (qty <= 0) return lines.filter((l) => l.id !== id);
  if (lines.some((l) => l.id === id)) {
    return lines.map((l) => (l.id === id ? { id, quantity: qty } : l));
  }
  return lines.length >= MAX_LINES ? lines : [...lines, { id, quantity: qty }];
}

/** The cart stores only IDs, so prices and availability always come from the live menu. */
export function resolveCart(lines: CartLine[], menu: MenuItem[]): CartItem[] {
  return lines.flatMap((line) => {
    const item = menu.find((m) => m.id === line.id);
    return item && item.available ? [{ ...item, quantity: line.quantity }] : [];
  });
}

export function cartTotals(
  items: CartItem[],
  orderType: 'delivery' | 'pickup',
  settings: Pick<CafeSettings, 'deliveryFee' | 'freeDeliveryThreshold'>
) {
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const deliveryFee =
    items.length === 0 || orderType === 'pickup' || subtotal > settings.freeDeliveryThreshold
      ? 0
      : settings.deliveryFee;
  return { subtotal, deliveryFee, total: subtotal + deliveryFee };
}

const PAIRINGS: Record<string, string[]> = {
  Pizza: ['Cold beverages', 'Breads'],
  Burger: ['Fries', 'Cold beverages'],
  Sandwich: ['Cold beverages', 'Hot beverages'],
  Maggie: ['Hot beverages', 'Breads'],
  Pasta: ['Breads', 'Cold beverages'],
  Fries: ['Cold beverages'],
  Breads: ['Hot beverages'],
  'Cold beverages': ['Fries', 'Sandwich'],
  'Hot beverages': ['Breads', 'Maggie'],
};

/** "Goes well with your order": cheapest items from categories that pair with the cart. */
export function suggestions(cart: CartItem[], menu: MenuItem[], max = 4): MenuItem[] {
  const have = new Set<string>(cart.map((c) => c.category));
  const wanted = [...new Set(cart.flatMap((c) => PAIRINGS[c.category] ?? []))].filter((c) => !have.has(c));
  const pools = wanted.map((cat) =>
    menu.filter((m) => m.category === cat && m.available).sort((a, b) => a.price - b.price)
  );
  const picks: MenuItem[] = [];
  for (let i = 0; picks.length < max && pools.some((p) => i < p.length); i++) {
    for (const pool of pools) if (pool[i] && picks.length < max) picks.push(pool[i]);
  }
  return picks;
}

export function orderDate(order: Pick<OrderRecord, 'createdAt'>): Date | null {
  const stamp = order.createdAt as { toDate?: () => Date } | undefined;
  return stamp?.toDate ? stamp.toDate() : null;
}

export const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

const daysBefore = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n);

/** Consecutive days, ending today or yesterday, with a paid order of at least minAmount. */
export function streakDays(orders: OrderRecord[], minAmount: number, now = new Date()): number {
  const days = new Set(
    orders
      .filter((o) => o.paid && o.status !== 'Cancelled' && o.subtotal >= minAmount)
      .flatMap((o) => {
        const d = orderDate(o);
        return d ? [dayKey(d)] : [];
      })
  );
  let offset = days.has(dayKey(now)) ? 0 : 1;
  let count = 0;
  while (days.has(dayKey(daysBefore(now, offset)))) {
    count++;
    offset++;
  }
  return count;
}

export function lastDays(n: number, now = new Date()): Date[] {
  return Array.from({ length: n }, (_, i) => daysBefore(now, n - 1 - i));
}
