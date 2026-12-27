// js/mocks.js
// Sample Jontro desk-gear data used only when MOCK = true in js/api.js.
// Does NOT use localStorage for cart or products (uses in-memory state only).

export const MOCK_PRODUCTS = [
  {
    id: 1,
    name: 'Mode Envoy 65% Keyboard',
    description: 'Compact anodized aluminum 65% mechanical keyboard with hot-swap PCB, PBT keycaps, and USB-C connectivity.',
    price: 26500,
    category: 'Keyboards',
    stock: 14,
    rating: 4.9,
    reviews: 128,
    spec: 'USB-C 15W',
    width_cm: 31,
    power_w: 15,
    slot: 'Keyboard',
    bg_tint: 'bg-indigo-50/70',
    image_url: '',
  },
  {
    id: 2,
    name: 'Motu M2 Audio Interface',
    description: 'Studio-grade 2-in/2-out USB-C audio interface with ESS Sabre32 DAC and crisp full-color LCD level meters.',
    price: 22900,
    category: 'Studio audio',
    stock: 9,
    rating: 4.8,
    reviews: 94,
    spec: '2-in/2-out',
    width_cm: 19,
    power_w: 5,
    slot: 'Audio',
    bg_tint: 'bg-slate-100',
    image_url: '',
  },
  {
    id: 3,
    name: 'BenQ Halo LightBar',
    description: 'Asymmetric monitor light bar with wireless rotary dial, zero screen glare, and rear ambient bias lighting.',
    price: 19500,
    category: 'Task lighting',
    stock: 3,
    rating: 4.9,
    reviews: 211,
    spec: 'Wireless dial',
    width_cm: 0,
    power_w: 5,
    slot: 'Task lighting',
    bg_tint: 'bg-amber-50/80',
    image_url: '',
  },
  {
    id: 4,
    name: 'CalDigit TS4 Dock',
    description: '18-port Thunderbolt 4 hub delivering 98W Power Delivery, dual 6K display support, and 2.5Gb Ethernet.',
    price: 42500,
    category: 'USB-C docks',
    stock: 7,
    rating: 4.8,
    reviews: 340,
    spec: '98W PD',
    width_cm: 11,
    power_w: 98,
    is_hub: true,
    slot: 'USB-C Dock',
    bg_tint: 'bg-emerald-50/70',
    image_url: '',
  },
  {
    id: 5,
    name: 'Keychron Q1 Pro ISO',
    description: 'Wireless QMK/VIA custom mechanical keyboard in CNC machined aluminum with gasket-mounted acoustic feel.',
    price: 22900,
    category: 'Keyboards',
    stock: 11,
    rating: 4.7,
    reviews: 86,
    spec: 'Wireless',
    width_cm: 33,
    power_w: 10,
    slot: 'Keyboard',
    bg_tint: 'bg-slate-100',
    image_url: '',
  },
  {
    id: 6,
    name: 'Wool Felt Desk Mat L',
    description: 'Soft merino wool-blend desk mat (90 x 40 cm) with non-slip backing that keeps keyboards quiet and warm.',
    price: 6900,
    category: 'Desk mats',
    stock: 22,
    rating: 4.8,
    reviews: 165,
    spec: '90x40 cm',
    width_cm: 90,
    power_w: 0,
    slot: 'Desk mat',
    bg_tint: 'bg-slate-100',
    image_url: '',
  },
  {
    id: 7,
    name: 'Anker 575 USB-C Dock',
    description: '13-in-1 docking station with 85W pass-through charging, triple display output, and gigabit Ethernet.',
    price: 28500,
    category: 'USB-C docks',
    stock: 5,
    rating: 4.6,
    reviews: 74,
    spec: '85W PD',
    width_cm: 12,
    power_w: 85,
    is_hub: true,
    slot: 'USB-C Dock',
    bg_tint: 'bg-indigo-50/70',
    image_url: '',
  },
  {
    id: 8,
    name: 'Audio-Technica ATH-M50x',
    description: 'Reference closed-back studio monitor headphones with detachable cables and deep accurate bass response.',
    price: 18900,
    category: 'Studio audio',
    stock: 0,
    rating: 4.8,
    reviews: 280,
    spec: 'Closed-back',
    width_cm: 0,
    power_w: 0,
    slot: 'Audio',
    bg_tint: 'bg-emerald-50/70',
    image_url: '',
  },
  {
    id: 9,
    name: 'Xiaomi Mi Light Bar 1S',
    description: 'Minimalist metal desk monitor lamp with 2.4GHz wireless dimmer puck and Ra95 color rendering.',
    price: 6400,
    category: 'Task lighting',
    stock: 16,
    rating: 4.6,
    reviews: 142,
    spec: 'USB-A 5W',
    width_cm: 0,
    power_w: 5,
    slot: 'Task lighting',
    bg_tint: 'bg-amber-50/80',
    image_url: '',
  },
  {
    id: 10,
    name: 'Cordura Control Desk Mat',
    description: 'Water-resistant ballistic Cordura surface engineered for smooth mouse glides and stitched edges.',
    price: 4200,
    category: 'Desk mats',
    stock: 19,
    rating: 4.7,
    reviews: 92,
    spec: '90x40 cm',
    width_cm: 90,
    power_w: 0,
    slot: 'Desk mat',
    bg_tint: 'bg-indigo-50/70',
    image_url: '',
  },
];

// In-memory mock cart (resets on page reload because we never store cart in localStorage)
let mockCartItems = [
  { product_id: 1, quantity: 1 },
  { product_id: 2, quantity: 1 },
];

function buildCartResponse() {
  const items = mockCartItems
    .map((entry) => {
      const p = MOCK_PRODUCTS.find((item) => item.id === Number(entry.product_id));
      if (!p) return null;
      return {
        product_id: p.id,
        name: p.name,
        price: p.price,
        quantity: entry.quantity,
        stock: p.stock,
        image_url: p.image_url,
        line_total: p.price * entry.quantity,
      };
    })
    .filter(Boolean);

  const total = items.reduce((sum, i) => sum + i.line_total, 0);
  return { items, total };
}

export async function handleMockRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const url = new URL(`http://mock.local${path}`);
  const pathname = url.pathname;

  // Auth
  if (pathname === '/auth/login' && method === 'POST') {
    const role = body.email && body.email.includes('seller') ? 'seller' : 'customer';
    return {
      token: 'mock-jwt-token-jontro',
      user: {
        id: role === 'seller' ? 99 : 1,
        name: role === 'seller' ? 'Jontro Verified Seller' : 'Shakib Ahmed',
        email: body.email || 'user@jontro.bd',
        role,
      },
    };
  }

  if (pathname === '/auth/register' && method === 'POST') {
    return {
      id: 101,
      name: body.name || 'New User',
      email: body.email || 'new@jontro.bd',
      role: body.role || 'customer',
    };
  }

  if (pathname === '/users/me' && method === 'GET') {
    const role = localStorage.getItem('role') || 'customer';
    return {
      id: role === 'seller' ? 99 : 1,
      name: role === 'seller' ? 'Jontro Verified Seller' : 'Shakib Ahmed',
      email: role === 'seller' ? 'seller@jontro.bd' : 'shakib@jontro.bd',
      role,
    };
  }

  // Products list with query filters
  if (pathname === '/products' && method === 'GET') {
    let list = [...MOCK_PRODUCTS];
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const category = (url.searchParams.get('category') || '').trim();
    const minPrice = Number(url.searchParams.get('minPrice')) || 0;
    const maxPrice = Number(url.searchParams.get('maxPrice')) || 0;

    if (search) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search) ||
          (p.spec || '').toLowerCase().includes(search)
      );
    }

    if (category) {
      const cats = category.split(',').map((c) => c.trim().toLowerCase()).filter(Boolean);
      list = list.filter((p) => cats.includes(p.category.toLowerCase()));
    }

    if (minPrice > 0) list = list.filter((p) => p.price >= minPrice);
    if (maxPrice > 0) list = list.filter((p) => p.price <= maxPrice);

    return list;
  }

  // Frequently bought together
  const fbtMatch = pathname.match(/^\/products\/(\d+)\/frequently-bought$/);
  if (fbtMatch && method === 'GET') {
    const id = Number(fbtMatch[1]);
    return MOCK_PRODUCTS.filter((p) => p.id !== id).slice(0, 3);
  }

  // Single product
  const prodMatch = pathname.match(/^\/products\/(\d+)$/);
  if (prodMatch && method === 'GET') {
    const id = Number(prodMatch[1]);
    const found = MOCK_PRODUCTS.find((p) => p.id === id);
    if (!found) throw new Error('Product not found');
    return found;
  }

  // Cart
  if (pathname === '/cart' && method === 'GET') {
    return buildCartResponse();
  }

  if (pathname === '/cart/items' && method === 'POST') {
    const pid = Number(body.product_id);
    const qty = Math.max(1, Number(body.quantity) || 1);
    const existing = mockCartItems.find((i) => i.product_id === pid);
    if (existing) {
      existing.quantity += qty;
    } else {
      mockCartItems.push({ product_id: pid, quantity: qty });
    }
    return buildCartResponse();
  }

  const cartItemMatch = pathname.match(/^\/cart\/items\/(\d+)$/);
  if (cartItemMatch && method === 'PUT') {
    const pid = Number(cartItemMatch[1]);
    const qty = Number(body.quantity) || 0;
    if (qty <= 0) {
      mockCartItems = mockCartItems.filter((i) => i.product_id !== pid);
    } else {
      const existing = mockCartItems.find((i) => i.product_id === pid);
      if (existing) existing.quantity = qty;
    }
    return buildCartResponse();
  }

  if (cartItemMatch && method === 'DELETE') {
    const pid = Number(cartItemMatch[1]);
    mockCartItems = mockCartItems.filter((i) => i.product_id !== pid);
    return buildCartResponse();
  }

  return { message: 'Mock endpoint not implemented' };
}
