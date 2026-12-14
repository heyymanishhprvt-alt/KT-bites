import React, { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import {
  BarChart3,
  Bell,
  Check,
  Cog,
  Edit3,
  Gift,
  IndianRupee,
  LogIn,
  LogOut,
  Moon,
  Plus,
  ShoppingBag,
  Star,
  Sun,
  Trash2,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { KT_ASSETS, MENU_CATEGORIES } from '../data/ktBitesMenu.ts';
import type {
  CafeSettings,
  MenuCategory,
  MenuItem,
  OrderRecord,
  OrderStatus,
  ReviewItem,
  RewardProgram,
} from '../types.ts';

export type AdminPage = 'dashboard' | 'orders' | 'menu' | 'reviews' | 'rewards' | 'settings';

interface AdminViewProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
  isAdminAuthenticated: boolean;
  adminEmail: string | null;
  onAdminSignIn: () => Promise<void>;
  onAdminSignOut: () => Promise<void>;
  onSwitchToCustomer: () => void;
  orders: OrderRecord[];
  onUpdateOrder: (orderId: string, status: OrderStatus, paid: boolean) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  menuItems: MenuItem[];
  onSaveMenuItem: (item: MenuItem) => Promise<void>;
  onDeleteMenuItem: (itemId: string) => Promise<void>;
  reviews: ReviewItem[];
  onDeleteReview: (reviewId: string) => Promise<void>;
  rewards: RewardProgram[];
  settings: CafeSettings;
  onSaveSettings: (next: CafeSettings) => Promise<void>;
}

export const AdminView: React.FC<AdminViewProps> = ({
  darkMode,
  toggleDarkMode,
  isAdminAuthenticated,
  adminEmail,
  onAdminSignIn,
  onAdminSignOut,
  onSwitchToCustomer,
  orders,
  onUpdateOrder,
  onDeleteOrder,
  menuItems,
  onSaveMenuItem,
  onDeleteMenuItem,
  reviews,
  onDeleteReview,
  rewards,
  settings,
  onSaveSettings,
}) => {
  const [adminPage, setAdminPage] = useState<AdminPage>('dashboard');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState<'All' | MenuCategory>('All');
  const [ratingFilter, setRatingFilter] = useState<string>('All');
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isAddingNewItem, setIsAddingNewItem] = useState<boolean>(false);
  const [draftSettings, setDraftSettings] = useState<CafeSettings>(settings);
  const [savingSettings, setSavingSettings] = useState<boolean>(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string>('');

  const salesCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const topItemsCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const adminPageTitle = useMemo(() => {
    const titles: Record<AdminPage, string> = {
      dashboard: 'Dashboard',
      orders: 'Orders Management',
      menu: 'Menu Management',
      reviews: 'Reviews & Feedback',
      rewards: 'Rewards Management',
      settings: 'Settings',
    };
    return titles[adminPage];
  }, [adminPage]);

  const pendingCount = useMemo(
    () => orders.filter((o) => o.status === 'Pending').length,
    [orders]
  );

  const todaysSales = useMemo(
    () => orders.filter((o) => o.status !== 'Cancelled').reduce((sum, o) => sum + o.total, 0),
    [orders]
  );

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return '4.8';
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'All') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const filteredMenu = useMemo(() => {
    if (menuCategoryFilter === 'All') return menuItems;
    return menuItems.filter((item) => item.category === menuCategoryFilter);
  }, [menuItems, menuCategoryFilter]);

  const filteredReviews = useMemo(() => {
    if (ratingFilter === 'All') return reviews;
    return reviews.filter((r) => String(r.rating) === ratingFilter);
  }, [reviews, ratingFilter]);

  useEffect(() => {
    if (adminPage !== 'dashboard') return;

    let salesChart: Chart | null = null;
    let topItemsChart: Chart | null = null;

    if (salesCanvasRef.current) {
      salesChart = new Chart(salesCanvasRef.current, {
        type: 'line',
        data: {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          datasets: [
            {
              label: 'Sales (₹)',
              data: [2400, 3150, 2890, 3620, 4180, 5420, Math.max(todaysSales, 3900)],
              borderColor: '#D9822B',
              backgroundColor: 'rgba(217, 130, 43, 0.14)',
              fill: true,
              tension: 0.4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } },
        },
      });
    }

    if (topItemsCanvasRef.current) {
      topItemsChart = new Chart(topItemsCanvasRef.current, {
        type: 'doughnut',
        data: {
          labels: ['Pizza', 'Burger', 'Maggie', 'Sandwich', 'Cold Coffee'],
          datasets: [
            {
              data: [30, 22, 20, 14, 14],
              backgroundColor: ['#4A2410', '#D9822B', '#5B7A2A', '#F7E3B5', '#8C4812'],
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom' } },
        },
      });
    }

    return () => {
      salesChart?.destroy();
      topItemsChart?.destroy();
    };
  }, [adminPage, todaysSales]);

  const openNewMenuModal = () => {
    setIsAddingNewItem(true);
    setEditingItem({
      id: `item_${Date.now()}`,
      name: '',
      description: '',
      price: 99,
      category: 'Pizza',
      serving: 'Serves 1',
      image: KT_ASSETS.pizza,
      available: true,
      sortOrder: menuItems.length + 1,
    });
  };

  const handleSaveItemModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.name.trim()) return;
    await onSaveMenuItem({
      ...editingItem,
      name: editingItem.name.trim(),
      description: editingItem.description.trim() || 'Freshly prepared at KT Bites',
    });
    setEditingItem(null);
    setIsAddingNewItem(false);
  };

  const handleSaveSettingsClick = async () => {
    setSavingSettings(true);
    setSettingsSavedMsg('');
    try {
      await onSaveSettings(draftSettings);
      setSettingsSavedMsg('Settings saved.');
      setTimeout(() => setSettingsSavedMsg(''), 3000);
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Admin Sidebar */}
      <aside className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col shrink-0">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <img
              src={KT_ASSETS.logo}
              alt="KT Bites Logo"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-lg object-cover"
            />
            <div>
              <h2 className="text-lg font-semibold text-[#4A2410] dark:text-[#F7E3B5]">
                KT Bites
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Admin Panel</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4">
          <div className="space-y-2">
            {(
              [
                { id: 'dashboard', label: 'Dashboard', Icon: BarChart3 },
                { id: 'orders', label: 'Orders', Icon: ShoppingBag },
                { id: 'menu', label: 'Menu Management', Icon: Utensils },
                { id: 'reviews', label: 'Reviews', Icon: Star },
                { id: 'rewards', label: 'Rewards', Icon: Gift },
                { id: 'settings', label: 'Settings', Icon: Cog },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setAdminPage(id)}
                className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                  adminPage === id
                    ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-100 font-medium'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </nav>

        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <img
              src={KT_ASSETS.logo}
              alt="Admin"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {isAdminAuthenticated ? adminEmail || 'Admin' : 'Preview Mode'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {isAdminAuthenticated ? 'Administrator' : 'Sign in for live edits'}
              </p>
            </div>
            {isAdminAuthenticated ? (
              <button
                type="button"
                onClick={onAdminSignOut}
                title="Sign out"
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <LogOut className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onAdminSignIn}
                title="Sign in with Google"
                className="text-primary-500 hover:text-primary-600"
              >
                <LogIn className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Admin Main Content */}
      <main className="flex-1 bg-gray-50 dark:bg-gray-900 min-w-0">
        {/* Admin Header */}
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-[#4A2410] dark:text-white">
              {adminPageTitle}
            </h1>
            <div className="flex items-center space-x-3">
              {!isAdminAuthenticated && (
                <button
                  type="button"
                  onClick={onAdminSignIn}
                  className="px-3 py-1.5 bg-primary-500 text-white rounded-lg text-sm font-medium hover:bg-primary-600 transition-colors flex items-center gap-1.5"
                >
                  <LogIn className="w-4 h-4" />
                  Admin Sign In
                </button>
              )}
              <button
                type="button"
                onClick={onSwitchToCustomer}
                className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 rounded-lg text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                Customer View
              </button>
              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label="Toggle dark mode"
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4 text-[#D9822B]" />
                ) : (
                  <Moon className="w-4 h-4 text-gray-600" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setAdminPage('orders')}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 relative"
              >
                <Bell className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                {pendingCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        <div className="p-6">
          {/* Dashboard Overview */}
          {adminPage === 'dashboard' && (
            <div>
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Today&apos;s Sales</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">
                        ₹{todaysSales.toLocaleString('en-IN')}
                      </p>
                      <p className="text-sm text-[#5B7A2A] dark:text-[#F7E3B5]">Live cafe revenue</p>
                    </div>
                    <div className="w-12 h-12 bg-[#5B7A2A]/15 rounded-xl flex items-center justify-center">
                      <IndianRupee className="w-5 h-5 text-[#5B7A2A]" />
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Orders</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">
                        {orders.length}
                      </p>
                      <p className="text-sm text-primary-500 tabular-nums">
                        {pendingCount} pending review
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-xl flex items-center justify-center">
                      <ShoppingBag className="w-5 h-5 text-primary-500" />
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Customers</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">
                        {new Set(orders.map((o) => o.customerPhone)).size}
                      </p>
                      <p className="text-sm text-[#4A2410] dark:text-[#F7E3B5]">Unique guests</p>
                    </div>
                    <div className="w-12 h-12 bg-[#F7E3B5] dark:bg-[#4A2410] rounded-xl flex items-center justify-center">
                      <Users className="w-5 h-5 text-[#4A2410] dark:text-[#F7E3B5]" />
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Avg. Rating</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">
                        {avgRating}
                      </p>
                      <p className="text-sm text-primary-500 tabular-nums">
                        {reviews.length} customer reviews
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-xl flex items-center justify-center">
                      <Star className="w-5 h-5 text-primary-500" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Sales Trend
                  </h3>
                  <div className="h-64 overflow-hidden">
                    <canvas ref={salesCanvasRef} />
                  </div>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Top Selling Items
                  </h3>
                  <div className="h-64 overflow-hidden">
                    <canvas ref={topItemsCanvasRef} />
                  </div>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Recent Orders
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Order ID
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Customer
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Items
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Total
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Time
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {orders.slice(0, 5).map((order) => (
                        <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white tabular-nums">
                            #{order.orderCode}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {order.customerName}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {order.itemsSummary}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white tabular-nums">
                            ₹{order.total}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-xs font-medium">
                            {order.status}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 tabular-nums">
                            {order.timeLabel}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Orders Management */}
          {adminPage === 'orders' && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
                <div className="flex items-center space-x-4 mb-4 sm:mb-0">
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="All">All Orders</option>
                    <option value="Pending">Pending</option>
                    <option value="Ready">Ready</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Order ID
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Customer
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Items
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Total
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Paid
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {filteredOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white tabular-nums">
                            #{order.orderCode}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            <div>{order.customerName}</div>
                            <div className="text-xs tabular-nums">{order.customerPhone}</div>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                            {order.items.map((l) => `${l.quantity}x ${l.name}`).join(', ')}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white tabular-nums">
                            ₹{order.total}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <select
                              value={order.status}
                              onChange={(e) =>
                                onUpdateOrder(order.id, e.target.value as OrderStatus, order.paid)
                              }
                              className="text-xs font-medium rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white px-2 py-1"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Ready">Ready</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onUpdateOrder(order.id, order.status, !order.paid)}
                              className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                                order.paid
                                  ? 'bg-[#5B7A2A] text-white'
                                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                              }`}
                            >
                              {order.paid ? 'Paid' : 'Unpaid'}
                            </button>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              type="button"
                              onClick={() => onDeleteOrder(order.id)}
                              className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Menu Management */}
          {adminPage === 'menu' && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
                <div className="flex items-center space-x-4 mb-4 sm:mb-0">
                  <select
                    value={menuCategoryFilter}
                    onChange={(e) =>
                      setMenuCategoryFilter(e.target.value as 'All' | MenuCategory)
                    }
                    className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    {MENU_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat === 'All' ? 'All Categories' : cat}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={openNewMenuModal}
                  className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors flex items-center gap-2 self-start"
                >
                  <Plus className="w-4 h-4" />
                  Add Item
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredMenu.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-gray-900 dark:text-white">{item.name}</h3>
                        <span className="text-lg font-bold text-primary-500 tabular-nums">
                          ₹{item.price}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                        {item.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-600 dark:text-gray-300">
                          {item.category} · {item.available ? 'Available' : 'Sold out'}
                        </span>
                        <div className="flex space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsAddingNewItem(false);
                              setEditingItem(item);
                            }}
                            aria-label={`Edit ${item.name}`}
                            className="text-primary-600 hover:text-primary-700 dark:text-primary-400 p-1"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMenuItem(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="text-red-600 hover:text-red-700 dark:text-red-400 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reviews Management */}
          {adminPage === 'reviews' && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
                <div className="flex items-center space-x-4 mb-4 sm:mb-0">
                  <select
                    value={ratingFilter}
                    onChange={(e) => setRatingFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="All">All Reviews</option>
                    <option value="5">5 Stars</option>
                    <option value="4">4 Stars</option>
                    <option value="3">3 Stars</option>
                    <option value="2">2 Stars</option>
                    <option value="1">1 Star</option>
                  </select>
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  Average Rating:{' '}
                  <span className="font-semibold text-primary-500 tabular-nums">{avgRating}/5</span>
                </div>
              </div>

              <div className="space-y-6">
                {filteredReviews.map((review) => (
                  <div
                    key={review.id}
                    className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-4">
                        <img
                          src={review.avatar || KT_ASSETS.logo}
                          alt={review.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        <div>
                          <h4 className="font-semibold text-gray-900 dark:text-white">
                            {review.name}
                          </h4>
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
                            <span className="text-sm text-gray-500 dark:text-gray-400 ml-2">
                              {review.dateLabel}
                            </span>
                          </div>
                          <p className="text-gray-700 dark:text-gray-300">{review.comment}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteReview(review.id)}
                        aria-label="Delete review"
                        className="text-red-600 hover:text-red-700 dark:text-red-400 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rewards Management */}
          {adminPage === 'rewards' && (
            <div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Streak Milestones</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">
                        Day 3 · Day 5 · Day 9
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-xl flex items-center justify-center">
                      <Star className="w-5 h-5 text-primary-500" />
                    </div>
                  </div>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Qualifying Min Order</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">
                        ₹{settings.minOrder}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-[#F7E3B5] dark:bg-[#4A2410] rounded-xl flex items-center justify-center">
                      <IndianRupee className="w-5 h-5 text-[#4A2410] dark:text-[#F7E3B5]" />
                    </div>
                  </div>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Active Rewards</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">
                        {rewards.length}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-[#5B7A2A]/15 rounded-xl flex items-center justify-center">
                      <Gift className="w-5 h-5 text-[#5B7A2A]" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {rewards.map((reward) => (
                  <div
                    key={reward.id}
                    className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-xl flex items-center justify-center">
                        <Gift className="w-5 h-5 text-primary-500" />
                      </div>
                      <span className="text-sm font-medium text-gray-500 dark:text-gray-400 tabular-nums">
                        Day {reward.streakDay} · ₹{reward.valueInr}
                      </span>
                    </div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                      {reward.title}
                    </h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{reward.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Settings */}
          {adminPage === 'settings' && (
            <div className="max-w-4xl">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Restaurant Information
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Restaurant Name
                      </label>
                      <input
                        type="text"
                        value={draftSettings.shopName}
                        onChange={(e) =>
                          setDraftSettings({ ...draftSettings, shopName: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Tagline
                      </label>
                      <input
                        type="text"
                        value={draftSettings.tagline}
                        onChange={(e) =>
                          setDraftSettings({ ...draftSettings, tagline: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Address
                      </label>
                      <input
                        type="text"
                        value={draftSettings.address}
                        onChange={(e) =>
                          setDraftSettings({ ...draftSettings, address: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Phone
                      </label>
                      <input
                        type="tel"
                        value={draftSettings.phone}
                        onChange={(e) =>
                          setDraftSettings({ ...draftSettings, phone: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Ordering &amp; Delivery Rules
                  </h3>
                  <div className="space-y-4">
                    <label className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Shop Open for Orders
                      </span>
                      <input
                        type="checkbox"
                        checked={draftSettings.isOpen}
                        onChange={(e) =>
                          setDraftSettings({ ...draftSettings, isOpen: e.target.checked })
                        }
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                    </label>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Delivery Fee (₹)
                      </label>
                      <input
                        type="number"
                        value={draftSettings.deliveryFee}
                        onChange={(e) =>
                          setDraftSettings({
                            ...draftSettings,
                            deliveryFee: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Free Delivery Over (₹)
                      </label>
                      <input
                        type="number"
                        value={draftSettings.freeDeliveryThreshold}
                        onChange={(e) =>
                          setDraftSettings({
                            ...draftSettings,
                            freeDeliveryThreshold: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Minimum Order (₹)
                      </label>
                      <input
                        type="number"
                        value={draftSettings.minOrder}
                        onChange={(e) =>
                          setDraftSettings({
                            ...draftSettings,
                            minOrder: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex items-center justify-end space-x-4">
                {settingsSavedMsg && (
                  <span className="text-sm text-[#5B7A2A] dark:text-[#F7E3B5] flex items-center gap-1">
                    <Check className="w-4 h-4" />
                    {settingsSavedMsg}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setDraftSettings(settings)}
                  className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={handleSaveSettingsClick}
                  className="px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors disabled:opacity-60"
                >
                  {savingSettings ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Edit / Add Menu Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveItemModal}
            className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {isAddingNewItem ? 'Add Menu Item' : 'Edit Menu Item'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Item Name
              </label>
              <input
                type="text"
                value={editingItem.name}
                onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Category
                </label>
                <select
                  value={editingItem.category}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      category: e.target.value as MenuCategory,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                >
                  {MENU_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Price (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={editingItem.price}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, price: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white tabular-nums"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={editingItem.description}
                onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
              />
            </div>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={editingItem.available}
                onChange={(e) =>
                  setEditingItem({ ...editingItem, available: e.target.checked })
                }
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Available for ordering</span>
            </label>
            <button
              type="submit"
              className="w-full bg-primary-500 text-white py-2.5 rounded-xl font-semibold hover:bg-primary-600 transition-colors"
            >
              Save Item
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
