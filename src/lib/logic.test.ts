import { describe, expect, test } from 'bun:test';
import { MAX_LINES, cartTotals, resolveCart, setQuantity, streakDays, suggestions } from './logic.ts';
import { INITIAL_MENU_ITEMS as menu } from '../data/ktBitesMenu.ts';
import type { OrderRecord } from '../types.ts';

const settings = { deliveryFee: 20, freeDeliveryThreshold: 199 };
const at = (day: number, extra: Partial<OrderRecord> = {}) =>
  ({ paid: true, status: 'Completed', subtotal: 120, createdAt: { toDate: () => new Date(2026, 11, day, 12) }, ...extra }) as OrderRecord;

describe('cart', () => {
  test('caps quantity and number of lines, removes at zero', () => {
    expect(setQuantity([], 'a', 99)).toEqual([{ id: 'a', quantity: 20 }]);
    expect(setQuantity([{ id: 'a', quantity: 2 }], 'a', 0)).toEqual([]);
    const full = Array.from({ length: MAX_LINES }, (_, i) => ({ id: `${i}`, quantity: 1 }));
    expect(setQuantity(full, 'new', 1)).toHaveLength(MAX_LINES);
  });
  test('uses live prices and drops sold-out or deleted items', () => {
    const live = menu.map((m) => (m.id === 'hot_tea' ? { ...m, price: 25 } : m.id === 'pizza_cheese' ? { ...m, available: false } : m));
    const cart = resolveCart([{ id: 'hot_tea', quantity: 2 }, { id: 'pizza_cheese', quantity: 1 }, { id: 'gone', quantity: 1 }], live);
    expect(cartTotals(cart, 'delivery', settings)).toEqual({ subtotal: 50, deliveryFee: 20, total: 70 });
  });
  test('delivery is free only above the threshold, and for pickup', () => {
    const cart = resolveCart([{ id: 'pizza_cheese', quantity: 2 }], menu);
    expect(cartTotals(cart, 'delivery', settings).deliveryFee).toBe(0);
    expect(cartTotals(cart, 'pickup', settings).deliveryFee).toBe(0);
  });
  test('suggests other categories', () => {
    const picks = suggestions(resolveCart([{ id: 'burger_aloo_tikki', quantity: 1 }], menu), menu);
    expect(picks.length).toBe(4);
    expect(picks.every((p) => p.category !== 'Burger')).toBe(true);
  });
});

describe('streak', () => {
  const now = new Date(2026, 11, 14, 18);
  test('counts consecutive days, ignoring duplicates and gaps', () => {
    expect(streakDays([at(14), at(14), at(13), at(12), at(10)], 99, now)).toBe(3);
  });
  test('survives until the end of the next day', () => {
    expect(streakDays([at(13), at(12)], 99, now)).toBe(2);
    expect(streakDays([at(12)], 99, now)).toBe(0);
  });
  test('ignores unpaid, cancelled and small orders', () => {
    expect(streakDays([at(14, { paid: false }), at(14, { status: 'Cancelled' }), at(14, { subtotal: 50 })], 99, now)).toBe(0);
  });
});
