export type MenuCategory =
  | 'Pizza'
  | 'Burger'
  | 'Sandwich'
  | 'Maggie'
  | 'Pasta'
  | 'Fries'
  | 'Breads'
  | 'Cold beverages'
  | 'Hot beverages';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: MenuCategory;
  serving: string;
  image: string;
  available: boolean;
  sortOrder: number;
}

export interface CartItem extends MenuItem {
  quantity: number;
}

export interface CartLine {
  id: string;
  quantity: number;
}

export type OrderStatus = 'Pending' | 'Ready' | 'Completed' | 'Cancelled';

export interface OrderLineItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  uid?: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  orderType: 'delivery' | 'pickup';
  address: string;
  notes: string;
  itemsSummary: string;
  items: OrderLineItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  paid: boolean;
  timeLabel: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReviewItem {
  id: string;
  name: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface RewardProgram {
  id: string;
  title: string;
  points: number;
  streakDay: number;
  valueInr: number;
  icon: string;
  description: string;
}

export interface CafeSettings {
  shopName: string;
  tagline: string;
  description: string;
  address: string;
  phone: string;
  isOpen: boolean;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  minOrder: number;
  primaryColor: string;
  googleReviewUrl: string;
  updatedAt?: unknown;
}
