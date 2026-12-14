import type { CafeSettings, MenuCategory, MenuItem, OrderRecord, ReviewItem, RewardProgram } from '../types.ts';

export const KT_ASSETS = {
  logo: '/src/assets/images/kt_bites_logo_1797247571514.jpg',
  pizza: '/src/assets/images/kt_pizza_1797247569187.jpg',
  burgerFries: '/src/assets/images/kt_burger_fries_1797247570755.jpg',
  sandwichBreads: '/src/assets/images/kt_sandwich_breads_1797247568880.jpg',
  maggiePasta: '/src/assets/images/kt_maggie_pasta_1797247571069.jpg',
  beverages: '/src/assets/images/kt_beverages_1797247570599.jpg',
};

export const MENU_CATEGORIES: ('All' | MenuCategory)[] = [
  'All',
  'Pizza',
  'Burger',
  'Sandwich',
  'Maggie',
  'Pasta',
  'Fries',
  'Breads',
  'Cold beverages',
  'Hot beverages',
];

export const INITIAL_MENU_ITEMS: MenuItem[] = [
  // Pizza (7)
  { id: 'pizza_cheese', name: 'Cheese Pizza', description: 'Classic melted mozzarella cheese on a crisp golden crust', price: 119, category: 'Pizza', serving: 'Serves 1', image: KT_ASSETS.pizza, available: true, sortOrder: 1 },
  { id: 'pizza_margherita', name: 'Margherita Pizza', description: 'Fresh tomato sauce, creamy mozzarella, and aromatic herbs', price: 129, category: 'Pizza', serving: 'Serves 1', image: KT_ASSETS.pizza, available: true, sortOrder: 2 },
  { id: 'pizza_cheese_corn', name: 'Cheese Corn Pizza', description: 'Sweet golden corn kernels layered with rich mozzarella', price: 139, category: 'Pizza', serving: 'Serves 1', image: KT_ASSETS.pizza, available: true, sortOrder: 3 },
  { id: 'pizza_farm_fresh', name: 'Farm Fresh Pizza', description: 'Crisp bell peppers, onion, tomato, sweet corn, and cheese', price: 149, category: 'Pizza', serving: 'Serves 1', image: KT_ASSETS.pizza, available: true, sortOrder: 4 },
  { id: 'pizza_mainer_corn', name: 'Mainer Corn Pizza', description: 'House-special spiced sweet corn and extra mozzarella bake', price: 169, category: 'Pizza', serving: 'Serves 1', image: KT_ASSETS.pizza, available: true, sortOrder: 5 },
  { id: 'pizza_makhani_paneer', name: 'Makhani Paneer Pizza', description: 'Soft paneer cubes tossed in rich makhani gravy and cheese', price: 169, category: 'Pizza', serving: 'Serves 1', image: KT_ASSETS.pizza, available: true, sortOrder: 6 },
  { id: 'pizza_tandoori_paneer', name: 'Tandoori Paneer Pizza', description: 'Smoky tandoori-spiced paneer with crisp veggies and mozzarella', price: 169, category: 'Pizza', serving: 'Serves 1', image: KT_ASSETS.pizza, available: true, sortOrder: 7 },

  // Burger (6)
  { id: 'burger_aloo_tikki', name: 'Aloo Tikki Burger', description: 'Crispy spiced potato patty, fresh lettuce, and house sauce', price: 79, category: 'Burger', serving: 'Serves 1', image: KT_ASSETS.burgerFries, available: true, sortOrder: 8 },
  { id: 'burger_peri_peri', name: 'Peri Peri Burger', description: 'Zesty peri peri dusted veg patty with creamy mayo', price: 89, category: 'Burger', serving: 'Serves 1', image: KT_ASSETS.burgerFries, available: true, sortOrder: 9 },
  { id: 'burger_cheese_garlic', name: 'Cheese Garlic Burger', description: 'Roasted garlic dressing with melted cheese over crisp patty', price: 89, category: 'Burger', serving: 'Serves 1', image: KT_ASSETS.burgerFries, available: true, sortOrder: 10 },
  { id: 'burger_tandoori_sauce', name: 'Tandoori Sauce Burger', description: 'Smoky tandoori mayo, crisp veggies, and golden patty', price: 99, category: 'Burger', serving: 'Serves 1', image: KT_ASSETS.burgerFries, available: true, sortOrder: 11 },
  { id: 'burger_americano_cheese', name: 'Americano Cheese Burger', description: 'Double cheddar slice, pickles, and signature bistro sauce', price: 99, category: 'Burger', serving: 'Serves 1', image: KT_ASSETS.burgerFries, available: true, sortOrder: 12 },
  { id: 'burger_crazy_cheese', name: 'Crazy Cheese Burger', description: 'Loaded molten cheese burst patty inside a toasted brioche bun', price: 119, category: 'Burger', serving: 'Serves 1', image: KT_ASSETS.burgerFries, available: true, sortOrder: 13 },

  // Sandwich (6)
  { id: 'sandwich_plain_aloo', name: 'Plain Aloo Sandwich', description: 'Comforting spiced mashed potato filling grilled golden', price: 69, category: 'Sandwich', serving: 'Serves 1', image: KT_ASSETS.sandwichBreads, available: true, sortOrder: 14 },
  { id: 'sandwich_bombay_masala', name: 'Bombay Masala Sandwich', description: 'Classic street-style spiced potato, mint chutney, and veggies', price: 79, category: 'Sandwich', serving: 'Serves 1', image: KT_ASSETS.sandwichBreads, available: true, sortOrder: 15 },
  { id: 'sandwich_cheese_corn', name: 'Cheese Corn Sandwich', description: 'Creamy sweet corn and melted cheese grilled to crisp perfection', price: 89, category: 'Sandwich', serving: 'Serves 1', image: KT_ASSETS.sandwichBreads, available: true, sortOrder: 16 },
  { id: 'sandwich_tandoori_paneer', name: 'Tandoori Paneer Sandwich', description: 'Charred tandoori paneer and capsicum with smoky dressing', price: 99, category: 'Sandwich', serving: 'Serves 1', image: KT_ASSETS.sandwichBreads, available: true, sortOrder: 17 },
  { id: 'sandwich_cheese_mexican', name: 'Cheese Mexican Sandwich', description: 'Zesty Mexican salsa, sweet corn, jalapenos, and melted cheese', price: 99, category: 'Sandwich', serving: 'Serves 1', image: KT_ASSETS.sandwichBreads, available: true, sortOrder: 18 },
  { id: 'sandwich_cheese_bbq_paneer', name: 'Cheese BBQ Paneer Sandwich', description: 'Sweet and smoky BBQ paneer layered with bubbling cheese', price: 119, category: 'Sandwich', serving: 'Serves 1', image: KT_ASSETS.sandwichBreads, available: true, sortOrder: 19 },

  // Maggie (7)
  { id: 'maggie_plain', name: 'Plain Maggie', description: 'Steaming classic masala noodles cooked fresh to order', price: 49, category: 'Maggie', serving: 'Serves 1', image: KT_ASSETS.maggiePasta, available: true, sortOrder: 20 },
  { id: 'maggie_double_masala', name: 'Double Masala Maggie', description: 'Extra bold spice blend for true masala Maggie lovers', price: 59, category: 'Maggie', serving: 'Serves 1', image: KT_ASSETS.maggiePasta, available: true, sortOrder: 21 },
  { id: 'maggie_vegetable', name: 'Vegetable Maggie', description: 'Tossed with fresh garden peas, carrots, onions, and capsicum', price: 69, category: 'Maggie', serving: 'Serves 1', image: KT_ASSETS.maggiePasta, available: true, sortOrder: 22 },
  { id: 'maggie_plain_cheese', name: 'Plain Cheese Maggie', description: 'Classic masala noodles finished with creamy melted cheese', price: 69, category: 'Maggie', serving: 'Serves 1', image: KT_ASSETS.maggiePasta, available: true, sortOrder: 23 },
  { id: 'maggie_veg_cheese', name: 'Veg Cheese Maggie', description: 'Garden veggies and masala noodles topped with melted cheese', price: 79, category: 'Maggie', serving: 'Serves 1', image: KT_ASSETS.maggiePasta, available: true, sortOrder: 24 },
  { id: 'maggie_cheese_corn', name: 'Cheese Corn Maggie', description: 'Sweet golden corn and melted cheese folded into hot Maggie', price: 79, category: 'Maggie', serving: 'Serves 1', image: KT_ASSETS.maggiePasta, available: true, sortOrder: 25 },
  { id: 'maggie_cheese_garlic', name: 'Cheese Garlic Maggie', description: 'Aromatic roasted garlic butter with rich cheesy masala noodles', price: 89, category: 'Maggie', serving: 'Serves 1', image: KT_ASSETS.maggiePasta, available: true, sortOrder: 26 },

  // Pasta (3)
  { id: 'pasta_arrabbiata', name: 'Arrabbiata (Red) Pasta', description: 'Tangy herb-infused tomato sauce penne with chili flakes and herbs', price: 129, category: 'Pasta', serving: 'Serves 1', image: KT_ASSETS.maggiePasta, available: true, sortOrder: 27 },
  { id: 'pasta_alfredo', name: 'Alfredo (White) Pasta', description: 'Velvety creamy white cheese sauce penne with sweet corn and herbs', price: 129, category: 'Pasta', serving: 'Serves 1', image: KT_ASSETS.maggiePasta, available: true, sortOrder: 28 },
  { id: 'pasta_pink_sauce', name: 'Pink Sauce Pasta', description: 'Balanced blend of tangy tomato and rich creamy Alfredo sauce', price: 149, category: 'Pasta', serving: 'Serves 1', image: KT_ASSETS.maggiePasta, available: true, sortOrder: 29 },

  // Fries (4)
  { id: 'fries_salted', name: 'Salted Fries', description: 'Golden crisp french fries lightly tossed with sea salt', price: 69, category: 'Fries', serving: 'Serves 1', image: KT_ASSETS.burgerFries, available: true, sortOrder: 30 },
  { id: 'fries_peri_peri', name: 'Peri Peri Fries', description: 'Crispy fries dusted in spicy tangy peri peri seasoning', price: 89, category: 'Fries', serving: 'Serves 1', image: KT_ASSETS.burgerFries, available: true, sortOrder: 31 },
  { id: 'fries_tandoori', name: 'Tandoori Fries', description: 'Golden fries drizzled with smoky tandoori bistro sauce', price: 99, category: 'Fries', serving: 'Serves 1', image: KT_ASSETS.burgerFries, available: true, sortOrder: 32 },
  { id: 'fries_cheese_peri_peri', name: 'Cheese Peri Peri Fries', description: 'Spicy peri peri fries loaded with warm melted cheese sauce', price: 119, category: 'Fries', serving: 'Serves 1', image: KT_ASSETS.burgerFries, available: true, sortOrder: 33 },

  // Breads (5)
  { id: 'breads_bun_maska', name: 'Bun Maska', description: 'Soft warm cafe bun generously slathered with whipped butter', price: 39, category: 'Breads', serving: 'Serves 1', image: KT_ASSETS.sandwichBreads, available: true, sortOrder: 34 },
  { id: 'breads_bread_butter', name: 'Bread Butter (4 pcs)', description: 'Four lightly toasted bread slices with fresh creamy butter', price: 39, category: 'Breads', serving: 'Serves 1', image: KT_ASSETS.sandwichBreads, available: true, sortOrder: 35 },
  { id: 'breads_garlic_bread', name: 'Garlic Bread', description: 'Crisp toasted baguette slices brushed with herb garlic butter', price: 59, category: 'Breads', serving: 'Serves 1', image: KT_ASSETS.sandwichBreads, available: true, sortOrder: 36 },
  { id: 'breads_bread_jam', name: 'Bread Jam (2 pcs)', description: 'Two soft toasted bread slices layered with mixed fruit jam', price: 49, category: 'Breads', serving: 'Serves 1', image: KT_ASSETS.sandwichBreads, available: true, sortOrder: 37 },
  { id: 'breads_cheese_garlic_bread', name: 'Cheese Garlic Bread', description: 'Warm garlic bread topped with bubbling mozzarella and herbs', price: 99, category: 'Breads', serving: 'Serves 1', image: KT_ASSETS.sandwichBreads, available: true, sortOrder: 38 },

  // Cold beverages (10 — duplicate Mint Mango removed, Green Apple priced at 89)
  { id: 'cold_iced_latte', name: 'Iced Latte', description: 'Chilled espresso poured over cold milk and ice', price: 79, category: 'Cold beverages', serving: 'Serves 1', image: KT_ASSETS.beverages, available: true, sortOrder: 39 },
  { id: 'cold_classic_cold_coffee', name: 'Classic Cold Coffee', description: 'Smooth blended cold coffee with creamy cafe froth', price: 89, category: 'Cold beverages', serving: 'Serves 1', image: KT_ASSETS.beverages, available: true, sortOrder: 40 },
  { id: 'cold_thick_cold_coffee', name: 'Thick Cold Coffee', description: 'Rich extra-creamy cold coffee topped with chocolate drizzle', price: 109, category: 'Cold beverages', serving: 'Serves 1', image: KT_ASSETS.beverages, available: true, sortOrder: 41 },
  { id: 'cold_chocolate_shake', name: 'Chocolate Shake', description: 'Velvety chilled chocolate milkshake crafted with rich cocoa', price: 99, category: 'Cold beverages', serving: 'Serves 1', image: KT_ASSETS.beverages, available: true, sortOrder: 42 },
  { id: 'cold_oreo_shake', name: 'Oreo Shake', description: 'Crushed Oreo cookies blended into a thick creamy vanilla shake', price: 109, category: 'Cold beverages', serving: 'Serves 1', image: KT_ASSETS.beverages, available: true, sortOrder: 43 },
  { id: 'cold_kitkat_shake', name: 'KitKat Shake', description: 'Crunchy KitKat wafer chocolate blended in a chilled shake', price: 109, category: 'Cold beverages', serving: 'Serves 1', image: KT_ASSETS.beverages, available: true, sortOrder: 44 },
  { id: 'cold_mint_mojito', name: 'Mint Mojito', description: 'Sparkling chilled lemon cooler muddled with fresh mint leaves', price: 79, category: 'Cold beverages', serving: 'Serves 1', image: KT_ASSETS.beverages, available: true, sortOrder: 45 },
  { id: 'cold_mint_mango', name: 'Mint Mango', description: 'Refreshing ripe mango fizz balanced with cool garden mint', price: 89, category: 'Cold beverages', serving: 'Serves 1', image: KT_ASSETS.beverages, available: true, sortOrder: 46 },
  { id: 'cold_blue_lagoon', name: 'Blue Lagoon', description: 'Zesty citrus blue curacao mocktail served ice-cold', price: 89, category: 'Cold beverages', serving: 'Serves 1', image: KT_ASSETS.beverages, available: true, sortOrder: 47 },
  { id: 'cold_green_apple', name: 'Green Apple', description: 'Crisp sparkling green apple cooler with refreshing lime fizz', price: 89, category: 'Cold beverages', serving: 'Serves 1', image: KT_ASSETS.beverages, available: true, sortOrder: 48 },

  // Hot beverages (3)
  { id: 'hot_tea', name: 'Tea', description: 'Freshly brewed comforting Indian chai', price: 20, category: 'Hot beverages', serving: 'Serves 1', image: KT_ASSETS.beverages, available: true, sortOrder: 49 },
  { id: 'hot_black_coffee', name: 'Black Coffee', description: 'Bold freshly brewed hot black roast coffee', price: 20, category: 'Hot beverages', serving: 'Serves 1', image: KT_ASSETS.beverages, available: true, sortOrder: 50 },
  { id: 'hot_hot_coffee', name: 'Hot Coffee', description: 'Warm frothy café-style milk coffee', price: 30, category: 'Hot beverages', serving: 'Serves 1', image: KT_ASSETS.beverages, available: true, sortOrder: 51 },
];

export const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: 'rev_1',
    name: 'Aarav Sharma',
    rating: 5,
    comment: 'Tandoori Paneer Pizza and Thick Cold Coffee are unbeatable in Manendragarh!',
    dateLabel: '2 days ago',
    avatar: KT_ASSETS.logo,
  },
  {
    id: 'rev_2',
    name: 'Priya Verma',
    rating: 5,
    comment: 'Super fast ordering and the Cheese Corn Maggie arrived piping hot.',
    dateLabel: '5 days ago',
    avatar: KT_ASSETS.logo,
  },
  {
    id: 'rev_3',
    name: 'Rohan Gupta',
    rating: 4,
    comment: 'Cozy vibe, loved the Peri Peri Fries and Oreo Shake combo.',
    dateLabel: '1 week ago',
    avatar: KT_ASSETS.logo,
  },
];

export const INITIAL_REWARDS: RewardProgram[] = [
  {
    id: 'reward_day_3',
    title: 'Free Hot Coffee',
    points: 300,
    streakDay: 3,
    valueInr: 30,
    icon: 'coffee',
    description: 'Order on 3 consecutive days (₹99+ each) for a free Hot Coffee worth ₹30',
  },
  {
    id: 'reward_day_5',
    title: 'Free Plain Maggie',
    points: 500,
    streakDay: 5,
    valueInr: 49,
    icon: 'utensils',
    description: 'Order on 5 consecutive days (₹99+ each) for a free Plain Maggie worth ₹49',
  },
  {
    id: 'reward_day_9',
    title: 'Free Cheese Pizza',
    points: 900,
    streakDay: 9,
    valueInr: 119,
    icon: 'pizza',
    description: 'Order on 9 consecutive days (₹99+ each) for a free Cheese Pizza worth ₹119',
  },
];

export const INITIAL_SETTINGS: CafeSettings = {
  shopName: 'KT Bites Cafe & Bistro',
  tagline: 'Good Food Good Mood · Eat · Sip · Repeat',
  description: 'Freshly crafted pizzas, burgers, sandwiches, Maggie, pasta & cold coffee in Manendragarh.',
  address: 'Main Market Road, Manendragarh, Chhattisgarh 497442',
  phone: '+91 98765 43210',
  isOpen: true,
  deliveryFee: 20,
  freeDeliveryThreshold: 199,
  minOrder: 99,
  primaryColor: '#D9822B',
  googleReviewUrl: 'https://g.page/r/kt-bites-manendragarh/review',
};

export const DEMO_ADMIN_ORDERS: OrderRecord[] = [
  {
    id: 'demo_order_1001_tracking',
    orderCode: 'KT-1001',
    customerName: 'Ananya Tiwari',
    customerPhone: '9826101122',
    orderType: 'delivery',
    address: 'Station Road, Manendragarh',
    notes: 'Extra oregano please',
    itemsSummary: '2 items',
    items: [
      { id: 'pizza_tandoori_paneer', name: 'Tandoori Paneer Pizza', price: 169, quantity: 1 },
      { id: 'cold_thick_cold_coffee', name: 'Thick Cold Coffee', price: 109, quantity: 1 },
    ],
    subtotal: 278,
    deliveryFee: 0,
    total: 278,
    status: 'Ready',
    paid: true,
    timeLabel: '2:30 PM',
  },
  {
    id: 'demo_order_1002_tracking',
    orderCode: 'KT-1002',
    customerName: 'Vikram Singh',
    customerPhone: '9826102233',
    orderType: 'delivery',
    address: 'Vivekanand Nagar, Manendragarh',
    notes: '',
    itemsSummary: '2 items',
    items: [
      { id: 'burger_crazy_cheese', name: 'Crazy Cheese Burger', price: 119, quantity: 1 },
      { id: 'fries_peri_peri', name: 'Peri Peri Fries', price: 89, quantity: 1 },
    ],
    subtotal: 208,
    deliveryFee: 0,
    total: 208,
    status: 'Pending',
    paid: false,
    timeLabel: '1:45 PM',
  },
  {
    id: 'demo_order_1003_tracking',
    orderCode: 'KT-1003',
    customerName: 'Sneha Patel',
    customerPhone: '9826103344',
    orderType: 'pickup',
    address: '',
    notes: '',
    itemsSummary: '2 items',
    items: [
      { id: 'pasta_pink_sauce', name: 'Pink Sauce Pasta', price: 149, quantity: 1 },
      { id: 'cold_mint_mojito', name: 'Mint Mojito', price: 79, quantity: 1 },
    ],
    subtotal: 228,
    deliveryFee: 0,
    total: 228,
    status: 'Completed',
    paid: true,
    timeLabel: '12:15 PM',
  },
];
