import { CafeConfig, CafeOrder, MenuCategory, MenuItem } from "@/types/cafe";

export const SEED_CAFE: CafeConfig = {
  id: "cafe-cafewala-001",
  slug: "cafewala",
  name: "Cafewala",
  tagline: "Specialty Espresso & All-Day Kitchen",
  logoUrl: null,
  heroImageUrl: "/images/hero-cafe.jpg",
  skin: "espresso",
  accentOverride: null,
  whatsappNumber: "919820411290",
  currency: "INR",
  currencySymbol: "₹",
  gstPercent: 5,
  upiId: "cafewala@okaxis",
  address: "24, 12th Main, Indiranagar, Bengaluru 560038",
  wifiSsid: "Cafewala_Guest",
  wifiPassword: "brew@2026",
  googleReviewUrl:
    "https://www.google.com/maps/search/?api=1&query=Cafewala+Indiranagar+Bengaluru",
  coupons: [
    {
      code: "FIRST10",
      type: "percent",
      value: 10,
      minOrder: 399,
      label: "10% off orders above ₹399",
    },
    {
      code: "ROAST75",
      type: "flat",
      value: 75,
      minOrder: 699,
      label: "Flat ₹75 off orders above ₹699",
    },
  ],
};

export const SEED_CATEGORIES: MenuCategory[] = [
  {
    id: "cat-coffee",
    cafeId: SEED_CAFE.id,
    name: "Coffee",
    slug: "coffee",
    sortOrder: 1,
  },
  {
    id: "cat-kitchen",
    cafeId: SEED_CAFE.id,
    name: "All-day Kitchen",
    slug: "all-day-kitchen",
    sortOrder: 2,
  },
  {
    id: "cat-coolers",
    cafeId: SEED_CAFE.id,
    name: "Coolers & Shakes",
    slug: "coolers-shakes",
    sortOrder: 3,
  },
  {
    id: "cat-desserts",
    cafeId: SEED_CAFE.id,
    name: "Desserts",
    slug: "desserts",
    sortOrder: 4,
  },
];

const COFFEE_SIZES = [
  { id: "reg", name: "Regular (240ml)", priceDelta: 0 },
  { id: "lrg", name: "Large (340ml)", priceDelta: 60 },
];

const COFFEE_ADDONS = [
  { id: "extra-shot", name: "Extra Espresso Shot", price: 65 },
  { id: "oat-milk", name: "Barista Oat Milk", price: 75 },
  { id: "vanilla-syrup", name: "Madagascar Vanilla", price: 45 },
];

const KITCHEN_ADDONS = [
  { id: "truffle-oil", name: "White Truffle Drizzle", price: 85 },
  { id: "avocado-side", name: "Smashed Avocado Side", price: 110 },
  { id: "poached-egg", name: "Extra Cheese Melt", price: 70 },
];

export const SEED_MENU_ITEMS: MenuItem[] = [
  // 1. Coffee (4 items)
  {
    id: "item-pour-over",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-coffee",
    name: "Chikmagalur Estate Pour Over",
    description:
      "Hand-poured V60 single-estate Arabica with notes of roasted cacao, jaggery, and sweet Mandarin peel.",
    price: 260,
    imageUrl: "/images/menu/pour-over.jpg",
    imageAlt:
      "Artisan pour-over black coffee served in a stoneware carafe and clear glass cup on dark slate",
    isVeg: true,
    rating: 4.9,
    prepTimeMins: 7,
    badges: ["Bestseller"],
    isChefsPick: true,
    inStock: true,
    sizes: [
      { id: "hot", name: "Hot Carafe (250ml)", priceDelta: 0 },
      { id: "iced", name: "Flash-Chilled Iced", priceDelta: 30 },
    ],
    addons: [
      { id: "extra-shot", name: "Double Bloom Strength", price: 60 },
    ],
    sortOrder: 1,
  },
  {
    id: "item-brown-butter-cortado",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-coffee",
    name: "Brown Butter Cortado",
    description:
      "Double ristretto pulled over toasted French brown butter reduction and silky micro-foamed milk.",
    price: 280,
    imageUrl: "/images/menu/brown-butter-cortado.jpg",
    imageAlt:
      "Brown butter cortado with rosetta latte art in a fluted amber glass on espresso wood",
    isVeg: true,
    rating: 4.9,
    prepTimeMins: 5,
    badges: ["Bestseller", "New"],
    isChefsPick: true,
    inStock: true,
    sizes: COFFEE_SIZES,
    addons: COFFEE_ADDONS,
    sortOrder: 2,
  },
  {
    id: "item-smoked-cinnamon-cold-brew",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-coffee",
    name: "Smoked Cinnamon Cold Brew",
    description:
      "18-hour Kyoto slow-drip cold brew over hand-carved crystal ice, Ceylon cinnamon smoke, and sweet cream.",
    price: 310,
    imageUrl: "/images/menu/smoked-cinnamon-cold-brew.jpg",
    imageAlt:
      "Tall glass of smoked cinnamon cold brew over a clear ice block with charred cinnamon garnish",
    isVeg: true,
    rating: 4.8,
    prepTimeMins: 4,
    badges: ["New"],
    isChefsPick: false,
    inStock: true,
    sizes: COFFEE_SIZES,
    addons: [
      { id: "extra-shot", name: "Extra Espresso Shot", price: 65 },
      { id: "oat-milk", name: "Barista Oat Cream", price: 75 },
    ],
    sortOrder: 3,
  },
  {
    id: "item-belgian-dark-mocha",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-coffee",
    name: "Belgian 70% Dark Mocha",
    description:
      "Melted Callebaut 70% couverture folded into house espresso, steamed milk, and bitter cocoa dust.",
    price: 295,
    imageUrl: "/images/menu/belgian-dark-mocha.jpg",
    imageAlt:
      "Belgian dark chocolate mocha topped with cocoa dust and chocolate curls in a charcoal cup",
    isVeg: true,
    rating: 4.7,
    prepTimeMins: 6,
    badges: [],
    isChefsPick: false,
    inStock: true,
    sizes: COFFEE_SIZES,
    addons: COFFEE_ADDONS,
    sortOrder: 4,
  },

  // 2. All-day Kitchen (4 items)
  {
    id: "item-truffle-mushroom-toast",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-kitchen",
    name: "Truffle Wild Mushroom Brioche",
    description:
      "Thick-cut house brioche toasted in cultured butter with thyme cremini mushrooms, whipped ricotta, and black truffle.",
    price: 460,
    imageUrl: "/images/menu/truffle-mushroom-toast.jpg",
    imageAlt:
      "Toasted brioche layered with whipped ricotta, wild mushrooms, shaved truffle, and microgreens",
    isVeg: true,
    rating: 4.9,
    prepTimeMins: 14,
    badges: ["Bestseller"],
    isChefsPick: true,
    inStock: true,
    sizes: [
      { id: "single", name: "Single Toast (1 pc)", priceDelta: 0 },
      { id: "share", name: "Sharing Plate (2 pcs)", priceDelta: 240 },
    ],
    addons: KITCHEN_ADDONS,
    sortOrder: 1,
  },
  {
    id: "item-peri-peri-croissant",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-kitchen",
    name: "Peri-Peri Chicken Croissant",
    description:
      "Flaky French butter croissant packed with char-grilled peri-peri chicken thigh, aged cheddar, and smoked chipotle aioli.",
    price: 485,
    imageUrl: "/images/menu/peri-peri-croissant.jpg",
    imageAlt:
      "Golden croissant sandwich stuffed with grilled peri-peri chicken, melted cheddar, and chipotle aioli",
    isVeg: false,
    rating: 4.8,
    prepTimeMins: 15,
    badges: ["Spicy", "Bestseller"],
    isChefsPick: true,
    inStock: true,
    sizes: [],
    addons: [
      { id: "extra-chicken", name: "Double Peri-Peri Chicken", price: 140 },
      { id: "avocado-side", name: "Smashed Avocado Side", price: 110 },
    ],
    sortOrder: 2,
  },
  {
    id: "item-avocado-burrata-sourdough",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-kitchen",
    name: "Avocado & Burrata Sourdough",
    description:
      "36-hour fermented country sourdough with smashed Hass avocado, creamy torn burrata, Kashmiri chili oil, and toasted sesame.",
    price: 495,
    imageUrl: "/images/menu/avocado-burrata-sourdough.jpg",
    imageAlt:
      "Charred country sourdough toast with smashed avocado, torn burrata, chili oil, and pomegranate",
    isVeg: true,
    rating: 4.8,
    prepTimeMins: 12,
    badges: ["New"],
    isChefsPick: false,
    inStock: true,
    sizes: [],
    addons: KITCHEN_ADDONS,
    sortOrder: 3,
  },
  {
    id: "item-harissa-paneer-bowl",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-kitchen",
    name: "Harissa Paneer & Quinoa Bowl",
    description:
      "Charred rose-harissa malai paneer over warm tri-color quinoa, roasted corn, pickled onions, avocado, and lemon tahini.",
    price: 445,
    imageUrl: "/images/menu/harissa-paneer-bowl.jpg",
    imageAlt:
      "Ceramic bowl of tri-color quinoa with harissa-glazed grilled paneer, charred corn, and avocado",
    isVeg: true,
    rating: 4.7,
    prepTimeMins: 14,
    badges: ["Spicy"],
    isChefsPick: false,
    inStock: true,
    sizes: [],
    addons: [
      { id: "extra-paneer", name: "Extra Harissa Paneer", price: 110 },
      { id: "truffle-oil", name: "Roasted Garlic Tahini", price: 50 },
    ],
    sortOrder: 4,
  },

  // 3. Coolers & Shakes (3 items)
  {
    id: "item-mango-passionfruit-fizz",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-coolers",
    name: "Alphonso & Passionfruit Fizz",
    description:
      "Ratnagiri Alphonso mango puree muddled with fresh passionfruit pulp, kaffir lime leaf, and crisp sparkling tonic.",
    price: 255,
    imageUrl: "/images/menu/mango-passionfruit-fizz.jpg",
    imageAlt:
      "Tall ribbed glass of golden Alphonso mango and passionfruit sparkling cooler with mint",
    isVeg: true,
    rating: 4.8,
    prepTimeMins: 5,
    badges: ["New"],
    isChefsPick: false,
    inStock: true,
    sizes: [
      { id: "reg", name: "Tall Glass (320ml)", priceDelta: 0 },
      { id: "carafe", name: "Table Pitcher (750ml)", priceDelta: 290 },
    ],
    addons: [{ id: "chia-basil", name: "Soaked Sabja Basil Seeds", price: 35 }],
    sortOrder: 1,
  },
  {
    id: "item-iced-matcha-latte",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-coolers",
    name: "Uji Ceremonial Iced Matcha",
    description:
      "First-harvest Uji stone-ground matcha whisked to order and layered over chilled oat milk and organic palm nectar.",
    price: 330,
    imageUrl: "/images/menu/iced-matcha-latte.jpg",
    imageAlt:
      "Layered emerald green iced ceremonial matcha latte over oat milk in a fluted glass",
    isVeg: true,
    rating: 4.9,
    prepTimeMins: 5,
    badges: ["Bestseller"],
    isChefsPick: true,
    inStock: true,
    sizes: COFFEE_SIZES,
    addons: [
      { id: "oat-milk", name: "Almond Milk Swap", price: 40 },
      { id: "vanilla-syrup", name: "Vanilla Cold Foam", price: 65 },
    ],
    sortOrder: 2,
  },
  {
    id: "item-salted-caramel-shake",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-coolers",
    name: "Salted Caramel Espresso Shake",
    description:
      "House-churned Madagascar vanilla gelato spun with double espresso, burnt sea-salt caramel, and toasted praline.",
    price: 345,
    imageUrl: "/images/menu/salted-caramel-shake.jpg",
    imageAlt:
      "Chilled salted caramel espresso milkshake topped with caramel drizzle in a tall glass",
    isVeg: true,
    rating: 4.8,
    prepTimeMins: 6,
    badges: [],
    isChefsPick: false,
    inStock: true,
    sizes: [],
    addons: [
      { id: "extra-shot", name: "Extra Espresso Shot", price: 65 },
      { id: "whipped-cream", name: "Chantilly Cream", price: 50 },
    ],
    sortOrder: 3,
  },
  {
    id: "item-hazelnut-cold-frappe",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-coolers",
    name: "Roasted Hazelnut Cold Frappe",
    description:
      "Double house espresso blended with Piedmont hazelnut praline, velvety milk, and toasted cocoa nibs.",
    price: 335,
    imageUrl: "/images/menu/hazelnut-cold-frappe.jpg",
    imageAlt:
      "Chilled roasted hazelnut cold coffee frappe topped with creamy foam",
    isVeg: true,
    rating: 4.8,
    prepTimeMins: 5,
    badges: ["New"],
    isChefsPick: false,
    inStock: true,
    sizes: COFFEE_SIZES,
    addons: [
      { id: "extra-shot", name: "Extra Espresso Shot", price: 65 },
      { id: "whipped-cream", name: "Hazelnut Cream Crown", price: 55 },
    ],
    sortOrder: 4,
  },

  // 4. Desserts (4 items)
  {
    id: "item-burnt-basque-cheesecake",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-desserts",
    name: "San Sebastián Basque Cheesecake",
    description:
      "Caramelized deeply bronzed crust with a velvety molten mascarpone and cream-cheese heart, served slightly warm.",
    price: 380,
    imageUrl: "/images/menu/burnt-basque-cheesecake.jpg",
    imageAlt:
      "Slice of San Sebastian burnt Basque cheesecake with caramelized crust and creamy center",
    isVeg: true,
    rating: 5.0,
    prepTimeMins: 5,
    badges: ["Bestseller"],
    isChefsPick: true,
    inStock: true,
    sizes: [],
    addons: [
      { id: "chocolate-ganache", name: "Warm 70% Chocolate Pour", price: 75 },
      { id: "berry-compote", name: "Spiced Berry Compote", price: 65 },
    ],
    sortOrder: 1,
  },
  {
    id: "item-tiramisu-espresso-jar",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-desserts",
    name: "Espresso Tiramisu Jar",
    description:
      "Savoiardi soaked in freshly pulled house espresso, layered with whipped mascarpone mousse and Valrhona cocoa.",
    price: 340,
    imageUrl: "/images/menu/tiramisu-espresso-jar.jpg",
    imageAlt:
      "Layered espresso tiramisu dusted with dark cocoa powder in a glass dessert jar",
    isVeg: true,
    rating: 4.8,
    prepTimeMins: 4,
    badges: [],
    isChefsPick: false,
    inStock: true,
    sizes: [],
    addons: [{ id: "extra-shot", name: "Table-side Espresso Pour", price: 60 }],
    sortOrder: 2,
  },
  {
    id: "item-hazelnut-brookie-skillet",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-desserts",
    name: "Hazelnut Brookie Skillet",
    description:
      "Half fudgy dark brownie, half brown-butter cookie baked in cast iron, crowned with vanilla bean gelato and roasted hazelnuts.",
    price: 410,
    imageUrl: "/images/menu/hazelnut-brookie-skillet.jpg",
    imageAlt:
      "Warm chocolate hazelnut brookie in a mini cast-iron skillet topped with vanilla gelato",
    isVeg: true,
    rating: 4.9,
    prepTimeMins: 10,
    badges: ["Bestseller", "New"],
    isChefsPick: false,
    inStock: true,
    sizes: [],
    addons: [
      { id: "extra-gelato", name: "Extra Gelato Scoop", price: 95 },
      { id: "chocolate-ganache", name: "Warm Hazelnut Praline", price: 80 },
    ],
    sortOrder: 3,
  },
  {
    id: "item-pistachio-tres-leches",
    cafeId: SEED_CAFE.id,
    categoryId: "cat-desserts",
    name: "Pistachio & Saffron Tres Leches",
    description:
      "Airy sponge steeped in Kashmiri saffron three-milk reduction, whipped mascarpone, crushed green pistachios, and rose.",
    price: 395,
    imageUrl: "/images/menu/pistachio-saffron-tres-leches.jpg",
    imageAlt:
      "Saffron pistachio tres leches milk cake topped with whipped mascarpone and rose petals",
    isVeg: true,
    rating: 4.9,
    prepTimeMins: 5,
    badges: ["New", "Bestseller"],
    isChefsPick: true,
    inStock: true,
    sizes: [],
    addons: [
      { id: "extra-pistachio", name: "Extra Roasted Pistachio Crunch", price: 65 },
    ],
    sortOrder: 4,
  },
];

export const SEED_DEMO_ORDERS: CafeOrder[] = [
  {
    id: "order-seed-101",
    orderNumber: "CW-1041",
    cafeId: SEED_CAFE.id,
    tableNumber: "4",
    customerName: "Aarav",
    items: [
      {
        menuItemId: "item-brown-butter-cortado",
        name: "Brown Butter Cortado",
        isVeg: true,
        quantity: 2,
        unitPrice: 355,
        lineTotal: 710,
        sizeName: "Regular (240ml)",
        addonNames: ["Barista Oat Milk"],
      },
      {
        menuItemId: "item-truffle-mushroom-toast",
        name: "Truffle Wild Mushroom Brioche",
        isVeg: true,
        quantity: 1,
        unitPrice: 460,
        lineTotal: 460,
        sizeName: "Single Toast (1 pc)",
        addonNames: [],
      },
    ],
    subtotal: 1170,
    discount: 0,
    gstAmount: 59,
    total: 1229,
    paymentMethod: "upi",
    status: "preparing",
    createdAt: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  },
  {
    id: "order-seed-102",
    orderNumber: "CW-1042",
    cafeId: SEED_CAFE.id,
    tableNumber: "9",
    customerName: "Meera",
    items: [
      {
        menuItemId: "item-iced-matcha-latte",
        name: "Uji Ceremonial Iced Matcha",
        isVeg: true,
        quantity: 1,
        unitPrice: 330,
        lineTotal: 330,
        sizeName: "Regular (240ml)",
        addonNames: [],
      },
      {
        menuItemId: "item-burnt-basque-cheesecake",
        name: "San Sebastián Basque Cheesecake",
        isVeg: true,
        quantity: 1,
        unitPrice: 380,
        lineTotal: 380,
        addonNames: [],
      },
    ],
    subtotal: 710,
    discount: 75,
    couponCode: "ROAST75",
    gstAmount: 32,
    total: 667,
    paymentMethod: "counter",
    status: "received",
    createdAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
  },
];

/**
 * Generates an isolated cafe bundle (unique cafeId, categoryIds, itemIds) for any slug
 * so multiple cafes share one Firestore database without overwriting each other.
 */
export function buildStarterBundleForSlug(
  slug: string,
  overrides: Partial<CafeConfig> = {}
): {
  cafe: CafeConfig;
  categories: MenuCategory[];
  items: MenuItem[];
} {
  const cleanSlug = slug.trim().toLowerCase() || SEED_CAFE.slug;
  if (cleanSlug === SEED_CAFE.slug) {
    return {
      cafe: { ...SEED_CAFE, ...overrides, id: SEED_CAFE.id, slug: SEED_CAFE.slug },
      categories: SEED_CATEGORIES.map((c) => ({ ...c })),
      items: SEED_MENU_ITEMS.map((item) => ({ ...item })),
    };
  }

  const cafeId = `cafe-${cleanSlug}`;
  const displayName =
    overrides.name?.trim() ||
    cleanSlug
      .split("-")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");

  const cafe: CafeConfig = {
    ...SEED_CAFE,
    ...overrides,
    id: cafeId,
    slug: cleanSlug,
    name: displayName,
    upiId: overrides.upiId?.trim() || `${cleanSlug.replace(/-/g, "")}@okaxis`,
    wifiSsid: overrides.wifiSsid?.trim() || `${displayName.replace(/\s+/g, "_")}_Guest`,
    googleReviewUrl:
      overrides.googleReviewUrl?.trim() ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(displayName)}`,
  };

  const categories: MenuCategory[] = SEED_CATEGORIES.map((cat) => ({
    ...cat,
    id: `${cleanSlug}--${cat.id}`,
    cafeId,
  }));

  const items: MenuItem[] = SEED_MENU_ITEMS.map((item) => ({
    ...item,
    id: `${cleanSlug}--${item.id}`,
    cafeId,
    categoryId: `${cleanSlug}--${item.categoryId}`,
  }));

  return { cafe, categories, items };
}

