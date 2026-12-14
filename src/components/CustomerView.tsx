import React, { useMemo, useState } from 'react';
import {
  Clock,
  Coffee,
  Gift,
  Home,
  Minus,
  Moon,
  Pizza,
  Plus,
  ShoppingCart,
  Star,
  Sun,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { KT_ASSETS, MENU_CATEGORIES } from '../data/ktBitesMenu.ts';
import type {
  CafeSettings,
  CartItem,
  MenuCategory,
  MenuItem,
  OrderRecord,
  ReviewItem,
  RewardProgram,
} from '../types.ts';

export type CustomerPage = 'home' | 'menu' | 'cart' | 'orders' | 'reviews' | 'rewards';

interface CustomerViewProps {
  customerPage: CustomerPage;
  setCustomerPage: (page: CustomerPage) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  menuItems: MenuItem[];
  cartItems: CartItem[];
  addToCart: (item: MenuItem, quantity?: number) => void;
  updateCartQuantity: (itemId: string, quantity: number) => void;
  removeFromCart: (itemId: string) => void;
  customerOrders: OrderRecord[];
  onPlaceOrder: (payload: {
    customerName: string;
    customerPhone: string;
    orderType: 'delivery' | 'pickup';
    address: string;
    notes: string;
  }) => Promise<void>;
  reviews: ReviewItem[];
  onSubmitReview: (payload: { name: string; rating: number; comment: string }) => Promise<void>;
  rewards: RewardProgram[];
  settings: CafeSettings;
}

export const CustomerView: React.FC<CustomerViewProps> = ({
  customerPage,
  setCustomerPage,
  darkMode,
  toggleDarkMode,
  menuItems,
  cartItems,
  addToCart,
  updateCartQuantity,
  removeFromCart,
  customerOrders,
  onPlaceOrder,
  reviews,
  onSubmitReview,
  rewards,
  settings,
}) => {
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [selectedCategory, setSelectedCategory] = useState<'All' | MenuCategory>('All');
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [itemQuantity, setItemQuantity] = useState<number>(1);
  const [showAddReview, setShowAddReview] = useState<boolean>(false);
  const [newReviewName, setNewReviewName] = useState<string>('');
  const [newReviewRating, setNewReviewRating] = useState<number>(5);
  const [newReviewComment, setNewReviewComment] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Checkout form state inside Cart
  const [orderType, setOrderType] = useState<'delivery' | 'pickup'>('delivery');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [checkoutError, setCheckoutError] = useState<string>('');
  const [placingOrder, setPlacingOrder] = useState<boolean>(false);

  const filteredMenuItems = useMemo(() => {
    if (selectedCategory === 'All') {
      return menuItems;
    }
    return menuItems.filter((item) => item.category === selectedCategory);
  }, [menuItems, selectedCategory]);

  const cartItemCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const cartSubtotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cartItems]
  );

  const deliveryFee = useMemo(() => {
    if (cartItems.length === 0 || orderType === 'pickup') return 0;
    return cartSubtotal > settings.freeDeliveryThreshold ? 0 : settings.deliveryFee;
  }, [cartItems.length, orderType, cartSubtotal, settings.freeDeliveryThreshold, settings.deliveryFee]);

  const cartTotal = cartSubtotal + deliveryFee;

  const openItemDetail = (item: MenuItem) => {
    setSelectedItem(item);
    setItemQuantity(1);
  };

  const handleAddFromDetail = () => {
    if (!selectedItem || !selectedItem.available) return;
    addToCart(selectedItem, itemQuantity);
    setSelectedItem(null);
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');

    if (!settings.isOpen) {
      setCheckoutError('KT Bites is currently closed. Please check back during opening hours.');
      return;
    }
    if (cartSubtotal < settings.minOrder) {
      setCheckoutError(`Minimum order is ₹${settings.minOrder} before delivery fee.`);
      return;
    }
    if (!customerName.trim()) {
      setCheckoutError('Please enter your name.');
      return;
    }
    if (!/^[0-9]{10}$/.test(customerPhone.trim())) {
      setCheckoutError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (orderType === 'delivery' && address.trim().length < 3) {
      setCheckoutError('Please enter your delivery address in Manendragarh.');
      return;
    }

    setPlacingOrder(true);
    try {
      await onPlaceOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        orderType,
        address: orderType === 'delivery' ? address.trim() : '',
        notes: notes.trim(),
      });
      setCustomerName('');
      setCustomerPhone('');
      setAddress('');
      setNotes('');
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Unable to place order. Please try again.');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      await onSubmitReview({
        name: newReviewName.trim() || 'Guest Customer',
        rating: newReviewRating,
        comment: newReviewComment.trim(),
      });
      setNewReviewName('');
      setNewReviewRating(5);
      setNewReviewComment('');
      setShowAddReview(false);
    } finally {
      setSubmittingReview(false);
    }
  };

  const getRewardIcon = (iconName: string) => {
    if (iconName === 'coffee') return <Coffee className="w-5 h-5 text-primary-500" />;
    if (iconName === 'pizza') return <Pizza className="w-5 h-5 text-primary-500" />;
    return <Utensils className="w-5 h-5 text-primary-500" />;
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      {/* Customer Navigation */}
      <nav className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
        <div className="max-w-md mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <img
                src={KT_ASSETS.logo}
                alt="KT Bites Logo"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-primary-100"
              />
              <h1 className="text-lg font-semibold text-[#4A2410] dark:text-[#F7E3B5]">
                KT Bites
              </h1>
            </div>
            <div className="flex items-center space-x-2">
              <select
                aria-label="Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'en' | 'hi')}
                className="text-sm bg-transparent border-none text-gray-600 dark:text-gray-300 focus:ring-0"
              >
                <option value="en">EN</option>
                <option value="hi">HI</option>
              </select>
              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label="Toggle dark mode"
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4 text-[#D9822B]" />
                ) : (
                  <Moon className="w-4 h-4 text-[#4A2410]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setCustomerPage('cart')}
                aria-label="Open Cart"
                className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
              >
                <ShoppingCart className="w-4 h-4" />
                {cartItemCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-primary-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center tabular-nums">
                    {cartItemCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Customer Pages Content */}
      <div className="max-w-md mx-auto pb-24">
        {/* Home Page */}
        {customerPage === 'home' && (
          <div className="p-4">
            <div className="text-center mb-8 pt-2">
              <img
                src={KT_ASSETS.logo}
                alt="KT Bites Cafe & Bistro"
                referrerPolicy="no-referrer"
                className="w-24 h-24 rounded-full mx-auto mb-4 shadow-lg object-cover border-2 border-[#F7E3B5]"
              />
              <h2 className="text-2xl font-bold text-[#4A2410] dark:text-white mb-2">
                {language === 'hi' ? 'KT Bites में आपका स्वागत है' : 'Welcome to KT Bites'}
              </h2>
              <p className="text-gray-600 dark:text-gray-300">
                Good Food Good Mood · Eat · Sip · Repeat
              </p>
              {!settings.isOpen && (
                <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
                  Currently closed for new orders
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <button
                type="button"
                onClick={() => setCustomerPage('menu')}
                className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow text-left"
              >
                <Utensils className="w-6 h-6 text-primary-500 mb-3" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Browse Menu</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Explore 9 categories</p>
              </button>
              <button
                type="button"
                onClick={() => setCustomerPage('orders')}
                className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow text-left"
              >
                <Clock className="w-6 h-6 text-primary-500 mb-3" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Track Order</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Check live status</p>
              </button>
            </div>

            <div className="bg-gradient-to-r from-[#4A2410] to-[#D9822B] rounded-2xl p-6 text-white mb-6">
              <h3 className="text-lg font-semibold mb-2">Streak Rewards!</h3>
              <p className="text-[#F7E3B5] mb-3 text-sm">
                Free Hot Coffee on Day 3, Plain Maggie on Day 5 &amp; Cheese Pizza on Day 9
              </p>
              <button
                type="button"
                onClick={() => setCustomerPage('rewards')}
                className="bg-white text-[#4A2410] px-4 py-2 rounded-lg font-medium text-sm hover:bg-[#F7E3B5] transition-colors"
              >
                View Rewards
              </button>
            </div>
          </div>
        )}

        {/* Menu Page */}
        {customerPage === 'menu' && (
          <div className="p-4">
            <h2 className="text-2xl font-bold text-[#4A2410] dark:text-white mb-6">Our Menu</h2>

            {/* Category Tabs */}
            <div className="flex space-x-2 mb-6 overflow-x-auto pb-1">
              {MENU_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 rounded-full whitespace-nowrap shrink-0 text-sm font-medium transition-colors ${
                    selectedCategory === category
                      ? 'bg-primary-500 text-white'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {/* Menu Items */}
            <div className="space-y-4">
              {filteredMenuItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => openItemDetail(item)}
                  className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="flex">
                    <div className="w-24 h-24 shrink-0 bg-[#F7E3B5]/40 dark:bg-gray-700">
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-24 h-24 object-cover"
                      />
                    </div>
                    <div className="flex-1 p-4 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span
                          aria-label="Vegetarian"
                          className="inline-flex items-center justify-center w-3.5 h-3.5 border border-[#5B7A2A] rounded-[2px] shrink-0"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#5B7A2A]" />
                        </span>
                        <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                          {item.name}
                        </h3>
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-2 line-clamp-2">
                        {item.serving} · {item.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-primary-500 tabular-nums">
                          ₹{item.price}
                        </span>
                        <button
                          type="button"
                          disabled={!item.available}
                          onClick={(e) => {
                            e.stopPropagation();
                            addToCart(item, 1);
                          }}
                          className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${
                            item.available
                              ? 'bg-primary-500 text-white hover:bg-primary-600'
                              : 'bg-gray-200 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                          }`}
                        >
                          {item.available ? (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              Add
                            </>
                          ) : (
                            'Sold out'
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Cart Page */}
        {customerPage === 'cart' && (
          <div className="p-4">
            <h2 className="text-2xl font-bold text-[#4A2410] dark:text-white mb-6">Your Cart</h2>

            {cartItems.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingCart className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">Your cart is empty</p>
                <button
                  type="button"
                  onClick={() => setCustomerPage('menu')}
                  className="mt-4 bg-primary-500 text-white px-6 py-2 rounded-lg font-medium hover:bg-primary-600 transition-colors"
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-4 mb-6">
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-gray-700"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center space-x-3 min-w-0">
                          <img
                            src={item.image}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                              {item.name}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 tabular-nums">
                              ₹{item.price}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3 shrink-0">
                          <div className="flex items-center space-x-2">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                              className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-700 dark:text-gray-200"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center font-medium text-gray-900 dark:text-white tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                              className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-700 dark:text-gray-200"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            aria-label="Remove item"
                            onClick={() => removeFromCart(item.id)}
                            className="text-red-500 hover:text-red-600 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleCheckoutSubmit}
                  className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-gray-700 space-y-4"
                >
                  <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 dark:bg-gray-700 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setOrderType('delivery')}
                      className={`py-2 rounded-lg text-sm font-medium transition-colors ${
                        orderType === 'delivery'
                          ? 'bg-primary-500 text-white'
                          : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      Home Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderType('pickup')}
                      className={`py-2 rounded-lg text-sm font-medium transition-colors ${
                        orderType === 'pickup'
                          ? 'bg-primary-500 text-white'
                          : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      Cafe Pickup
                    </button>
                  </div>

                  <div className="space-y-3">
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your Name"
                      className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                      required
                    />
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit Mobile Number"
                      className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white tabular-nums"
                      required
                    />
                    {orderType === 'delivery' && (
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Delivery Address in Manendragarh"
                        className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                        required
                      />
                    )}
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Cooking notes (optional)"
                      className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>

                  <div className="border-t border-gray-200 dark:border-gray-700 pt-3 space-y-1.5 text-sm">
                    <div className="flex justify-between text-gray-600 dark:text-gray-300">
                      <span>Subtotal</span>
                      <span className="tabular-nums">₹{cartSubtotal}</span>
                    </div>
                    <div className="flex justify-between text-gray-600 dark:text-gray-300">
                      <span>
                        Delivery Fee{' '}
                        {orderType === 'delivery' &&
                          `(Free over ₹${settings.freeDeliveryThreshold})`}
                      </span>
                      <span className="tabular-nums">
                        {deliveryFee === 0 ? 'Free' : `₹${deliveryFee}`}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-1">
                      <span className="text-lg font-semibold text-gray-900 dark:text-white">
                        Total (Pay Cash/UPI on delivery)
                      </span>
                      <span className="text-xl font-bold text-primary-500 tabular-nums">
                        ₹{cartTotal}
                      </span>
                    </div>
                  </div>

                  {cartSubtotal < settings.minOrder && (
                    <p className="text-xs text-[#4A2410] dark:text-[#F7E3B5]">
                      Add ₹{settings.minOrder - cartSubtotal} more to reach the ₹{settings.minOrder} minimum order.
                    </p>
                  )}

                  {checkoutError && (
                    <p className="text-xs text-red-600 dark:text-red-400">{checkoutError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={placingOrder}
                    className="w-full bg-primary-500 text-white py-3 rounded-xl font-semibold hover:bg-primary-600 transition-colors disabled:opacity-60"
                  >
                    {placingOrder ? 'Placing Order...' : 'Place Order'}
                  </button>
                </form>
              </>
            )}
          </div>
        )}

        {/* Order Tracking Page */}
        {customerPage === 'orders' && (
          <div className="p-4">
            <h2 className="text-2xl font-bold text-[#4A2410] dark:text-white mb-6">
              Order Tracking
            </h2>

            {customerOrders.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700 text-center">
                <Clock className="w-10 h-10 text-primary-500 mx-auto mb-3" />
                <p className="text-gray-600 dark:text-gray-300 mb-4">
                  No recent orders yet on this device.
                </p>
                <button
                  type="button"
                  onClick={() => setCustomerPage('menu')}
                  className="bg-primary-500 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-primary-600 transition-colors"
                >
                  Order from Menu
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {customerOrders.map((order) => {
                  const isExpanded = expandedOrderId === order.id;
                  const badgeClass =
                    order.status === 'Completed'
                      ? 'bg-[#5B7A2A]/15 text-[#5B7A2A] dark:bg-[#5B7A2A]/30 dark:text-[#F7E3B5]'
                      : order.status === 'Ready'
                        ? 'bg-[#F7E3B5] text-[#4A2410]'
                        : order.status === 'Cancelled'
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                          : 'bg-primary-100 text-[#4A2410] dark:bg-primary-900/40 dark:text-[#F7E3B5]';

                  return (
                    <div
                      key={order.id}
                      className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-gray-700"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-white tabular-nums">
                            Order #{order.orderCode}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {order.timeLabel} · {order.orderType === 'pickup' ? 'Pickup' : 'Delivery'}
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${badgeClass}`}>
                          {order.status}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold text-primary-500 tabular-nums">
                          ₹{order.total}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                          className="text-primary-500 text-sm font-medium"
                        >
                          {isExpanded ? 'Hide Details' : 'View Details'}
                        </button>
                      </div>
                      {isExpanded && (
                        <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                          {order.items.map((line) => (
                            <div key={line.id} className="flex justify-between">
                              <span>
                                {line.quantity}x {line.name}
                              </span>
                              <span className="tabular-nums">₹{line.price * line.quantity}</span>
                            </div>
                          ))}
                          <div className="pt-1 text-xs text-gray-500 dark:text-gray-400">
                            Payment: {order.paid ? 'Paid' : 'Cash / UPI on delivery'}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Reviews Page */}
        {customerPage === 'reviews' && (
          <div className="p-4">
            <h2 className="text-2xl font-bold text-[#4A2410] dark:text-white mb-6">Reviews</h2>

            <button
              type="button"
              onClick={() => setShowAddReview(true)}
              className="w-full bg-primary-500 text-white py-3 rounded-xl font-semibold mb-4 hover:bg-primary-600 transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Write a Review
            </button>

            {settings.googleReviewUrl && (
              <a
                href={settings.googleReviewUrl}
                target="_blank"
                rel="noreferrer"
                className="block w-full text-center border border-[#4A2410]/20 dark:border-gray-700 text-[#4A2410] dark:text-[#F7E3B5] py-2.5 rounded-xl font-medium text-sm mb-6 hover:bg-[#F7E3B5]/30 transition-colors"
              >
                Rate us on Google Reviews
              </a>
            )}

            <div className="space-y-6">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-gray-700"
                >
                  <div className="flex items-start space-x-3">
                    <img
                      src={review.avatar || KT_ASSETS.logo}
                      alt={review.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="font-semibold text-gray-900 dark:text-white">
                          {review.name}
                        </h4>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {review.dateLabel}
                        </span>
                      </div>
                      <div className="flex items-center mb-2 gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= review.rating
                                ? 'text-[#D9822B] fill-[#D9822B]'
                                : 'text-gray-300 dark:text-gray-600'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-gray-700 dark:text-gray-300 text-sm">{review.comment}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Rewards Page */}
        {customerPage === 'rewards' && (
          <div className="p-4">
            <h2 className="text-2xl font-bold text-[#4A2410] dark:text-white mb-6">Rewards</h2>

            <div className="bg-gradient-to-r from-[#4A2410] to-[#D9822B] rounded-2xl p-6 text-white mb-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">Your Streak Progress</h3>
                  <p className="text-2xl font-bold tabular-nums">
                    {customerOrders.filter((o) => o.paid).length} Qualifying Days
                  </p>
                </div>
                <Gift className="w-9 h-9 text-[#F7E3B5]" />
              </div>
              <div className="bg-black/20 rounded-lg p-3">
                <p className="text-sm text-[#F7E3B5]">
                  Orders of ₹{settings.minOrder}+ on consecutive days unlock free cafe treats
                </p>
                <div className="w-full bg-white/25 rounded-full h-2 mt-2">
                  <div
                    className="bg-[#F7E3B5] h-2 rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, Math.max(15, customerOrders.filter((o) => o.paid).length * 11))}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Streak Rewards
            </h3>
            <div className="space-y-4">
              {rewards.map((reward) => (
                <div
                  key={reward.id}
                  className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-gray-700"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-[#F7E3B5] dark:bg-[#4A2410] rounded-xl flex items-center justify-center shrink-0">
                        {getRewardIcon(reward.icon)}
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 dark:text-white">
                          Day {reward.streakDay} · {reward.title}
                        </h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400 tabular-nums">
                          Worth ₹{reward.valueInr} · {reward.description}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Customer Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 z-40">
        <div className="max-w-md mx-auto px-2 py-2">
          <div className="flex justify-around">
            {(
              [
                { id: 'home', label: 'Home', Icon: Home },
                { id: 'menu', label: 'Menu', Icon: Utensils },
                { id: 'orders', label: 'Orders', Icon: Clock },
                { id: 'reviews', label: 'Reviews', Icon: Star },
                { id: 'rewards', label: 'Rewards', Icon: Gift },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setCustomerPage(id)}
                className={`flex flex-col items-center py-1.5 px-3 rounded-lg transition-colors ${
                  customerPage === id
                    ? 'text-primary-500'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                <Icon className="w-5 h-5 mb-1" />
                <span className="text-xs font-medium">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Item Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-t-3xl sm:rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {selectedItem.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <img
                src={selectedItem.image}
                alt={selectedItem.name}
                referrerPolicy="no-referrer"
                className="w-full h-48 object-cover rounded-2xl mb-4"
              />
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                {selectedItem.serving} · {selectedItem.description}
              </p>
              <div className="flex items-center justify-between mb-6">
                <span className="text-2xl font-bold text-primary-500 tabular-nums">
                  ₹{selectedItem.price}
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setItemQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-800 dark:text-white"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center font-semibold text-gray-900 dark:text-white tabular-nums">
                    {itemQuantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setItemQuantity((q) => q + 1)}
                    className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-800 dark:text-white"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <button
                type="button"
                disabled={!selectedItem.available}
                onClick={handleAddFromDetail}
                className="w-full bg-primary-500 text-white py-3 rounded-xl font-semibold hover:bg-primary-600 transition-colors disabled:opacity-50"
              >
                {selectedItem.available ? `Add to Cart · ₹${selectedItem.price * itemQuantity}` : 'Sold Out'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Review Modal */}
      {showAddReview && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-t-3xl sm:rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <form onSubmit={handleReviewSubmit} className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Write a Review</h3>
                <button
                  type="button"
                  onClick={() => setShowAddReview(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={newReviewName}
                    onChange={(e) => setNewReviewName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Rating
                  </label>
                  <div className="flex space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewReviewRating(star)}
                        className="p-1"
                      >
                        <Star
                          className={`w-7 h-7 ${
                            star <= newReviewRating
                              ? 'text-[#D9822B] fill-[#D9822B]'
                              : 'text-gray-300 dark:text-gray-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Comment
                  </label>
                  <textarea
                    value={newReviewComment}
                    onChange={(e) => setNewReviewComment(e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    placeholder="Share your experience at KT Bites..."
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full bg-primary-500 text-white py-3 rounded-xl font-semibold hover:bg-primary-600 transition-colors disabled:opacity-60"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
