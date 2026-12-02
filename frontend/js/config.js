// =========================================================
// CRAVE CLUB - SMART MULTI-POOL CULINARY PHOTOGRAPHY DATABASE
// Selects distinct, high-res photos smartly so no two food items look identical
// =========================================================

const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://127.0.0.1:5000'
  : '';

// Curated Unsplash High-Resolution Culinary Photography Collections
const SMART_FOOD_POOLS = {
  // Italian & Continental (Pizzas, Pastas, Lasagna, Risotto)
  italian: [
    "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80", // Woodfired Margherita
    "https://images.unsplash.com/photo-1621996346565-e3d5d6281005?auto=format&fit=crop&w=800&q=80", // Creamy Truffle Penne
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80", // Pepperoni & Basil Pizza
    "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80", // Artisanal Rigatoni
    "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80", // Crispy Crust Pizza
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80"  // Italian Dining Table
  ],

  // Royal Biryani & Rice Dishes
  biryani: [
    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80", // Hyderabadi Handi Biryani
    "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80", // Saffron Layered Dum Biryani
    "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=800&q=80", // Royal Spiced Biryani
    "https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?auto=format&fit=crop&w=800&q=80", // Claypot Biryani
    "https://images.unsplash.com/photo-1642821373181-696a54913e93?auto=format&fit=crop&w=800&q=80"  // Fragrant Long Grain Rice
  ],

  // Chinese & Pan-Asian (Noodles, Dim Sums, Wok Bowls)
  chinese: [
    "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80", // Steaming Chili Noodles
    "https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?auto=format&fit=crop&w=800&q=80", // Steamed Dim Sums
    "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80", // Spicy Ramen / Wok
    "https://images.unsplash.com/photo-1612927601601-6638404737ce?auto=format&fit=crop&w=800&q=80", // Hakka Noodles
    "https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=800&q=80", // Crispy Asian Spring Rolls
    "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=800&q=80"  // Wok Fried Rice
  ],

  // Burgers & Fast Food
  burger: [
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80", // Double Smash Burger
    "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80", // Gourmet Cheeseburger
    "https://images.unsplash.com/photo-1572802419224-296b0aeee0d9?auto=format&fit=crop&w=800&q=80", // Crispy Chicken Burger
    "https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=800&q=80", // Peri Peri Fries
    "https://images.unsplash.com/photo-1561758033-d89a9ad46330?auto=format&fit=crop&w=800&q=80"  // Loaded Burger Platter
  ],

  // North Indian & Mughlai (Butter Chicken, Dal Makhani, Paneer, Naan)
  "north indian": [
    "https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?auto=format&fit=crop&w=800&q=80", // Creamy Butter Chicken
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80", // Paneer Butter Masala
    "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80", // Rich Dal Makhani
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80", // Clay-Oven Garlic Naan
    "https://images.unsplash.com/photo-1545247181-516773cae754?auto=format&fit=crop&w=800&q=80", // Mughlai Kebab Platter
    "https://images.unsplash.com/photo-1610057099431-d73a1c9d2f2f?auto=format&fit=crop&w=800&q=80"  // Royal Indian Thali
  ],

  // South Indian (Dosas, Idlis, Vada)
  "south indian": [
    "https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?auto=format&fit=crop&w=800&q=80", // Crispy Masala Dosa
    "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80", // Steamed Idli Sambar
    "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80"  // Golden Ghee Roast
  ],

  // Desserts & Bakery
  desserts: [
    "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80", // Warm Molten Lava Cake
    "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80", // NY Baked Cheesecake
    "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80", // Fresh French Pastries
    "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80"  // Belgian Chocolate Cake
  ],

  // Beverages & Shakes
  beverages: [
    "https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=800&q=80", // Cold Brew / Espresso
    "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&w=800&q=80", // Fresh Mint Cooler
    "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=80"  // Thick Chocolate Milkshake
  ],

  // Default Ambient Dining
  ambient: [
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80"
  ]
};

// Deterministic integer hash for consistent yet distinct photo selection
function stringHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

// Smart Photo Selector for Restaurants
function getRestaurantPhoto(cuisinesStr, hotelName) {
  const c = (cuisinesStr || "").toLowerCase();
  const name = (hotelName || "Spot").trim();
  const hash = stringHash(name);

  // Check specific cuisines in order of specificity
  if (c.includes("italian") || c.includes("pizza") || c.includes("pasta")) {
    const pool = SMART_FOOD_POOLS.italian;
    return pool[hash % pool.length];
  }
  if (c.includes("biryani")) {
    const pool = SMART_FOOD_POOLS.biryani;
    return pool[hash % pool.length];
  }
  if (c.includes("chinese") || c.includes("asian") || c.includes("momos") || c.includes("noodles")) {
    const pool = SMART_FOOD_POOLS.chinese;
    return pool[hash % pool.length];
  }
  if (c.includes("burger") || c.includes("fast food") || c.includes("sandwich")) {
    const pool = SMART_FOOD_POOLS.burger;
    return pool[hash % pool.length];
  }
  if (c.includes("north indian") || c.includes("mughlai") || c.includes("tandoor") || c.includes("thali") || c.includes("punjabi")) {
    const pool = SMART_FOOD_POOLS["north indian"];
    return pool[hash % pool.length];
  }
  if (c.includes("south indian") || c.includes("dosa")) {
    const pool = SMART_FOOD_POOLS["south indian"];
    return pool[hash % pool.length];
  }
  if (c.includes("dessert") || c.includes("bakery") || c.includes("cake") || c.includes("ice cream") || c.includes("sweet")) {
    const pool = SMART_FOOD_POOLS.desserts;
    return pool[hash % pool.length];
  }
  if (c.includes("beverage") || c.includes("tea") || c.includes("coffee") || c.includes("juice") || c.includes("shake")) {
    const pool = SMART_FOOD_POOLS.beverages;
    return pool[hash % pool.length];
  }

  // Fallback to ambient gourmet pool
  const pool = SMART_FOOD_POOLS.ambient;
  return pool[hash % pool.length];
}

// Smart Photo Selector for Individual Dishes
function getDishPhoto(dishName, cuisine) {
  const d = (dishName || "").toLowerCase();
  const hash = stringHash(d);

  if (d.includes("noodle") || d.includes("chowmein") || d.includes("manchurian") || d.includes("momo")) {
    const pool = SMART_FOOD_POOLS.chinese;
    return pool[hash % pool.length];
  }
  if (d.includes("rice") || d.includes("biryani")) {
    const pool = SMART_FOOD_POOLS.biryani;
    return pool[hash % pool.length];
  }
  if (d.includes("pizza") || d.includes("pasta") || d.includes("alfredo") || d.includes("margherita") || d.includes("penne")) {
    const pool = SMART_FOOD_POOLS.italian;
    return pool[hash % pool.length];
  }
  if (d.includes("burger") || d.includes("fries") || d.includes("wings") || d.includes("sandwich") || d.includes("wrap")) {
    const pool = SMART_FOOD_POOLS.burger;
    return pool[hash % pool.length];
  }
  if (d.includes("paneer") || d.includes("dal") || d.includes("chicken") || d.includes("naan") || d.includes("tikka") || d.includes("roti") || d.includes("thali")) {
    const pool = SMART_FOOD_POOLS["north indian"];
    return pool[hash % pool.length];
  }
  if (d.includes("cake") || d.includes("dessert") || d.includes("jamun") || d.includes("shake") || d.includes("cheesecake")) {
    const pool = SMART_FOOD_POOLS.desserts;
    return pool[hash % pool.length];
  }
  if (d.includes("coffee") || d.includes("lime") || d.includes("lassi") || d.includes("cooler") || d.includes("soda")) {
    const pool = SMART_FOOD_POOLS.beverages;
    return pool[hash % pool.length];
  }

  // Fallback
  return SMART_FOOD_POOLS["north indian"][hash % SMART_FOOD_POOLS["north indian"].length];
}
