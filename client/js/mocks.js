// js/mocks.js
// Sample Jontro desk-gear data used only when MOCK = true in js/api.js.
// Demo cart and orders persist in this browser tab across page navigation.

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
    model_url: 'assets/models/keyboards.glb',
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
    model_url: 'assets/models/headphones.glb',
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
    model_url: 'assets/models/desk-lamp.glb',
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
    model_url: 'assets/models/organizers.glb',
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
    model_url: 'assets/models/keyboards.glb',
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
    model_url: 'assets/models/desk-mat.glb',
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
    model_url: 'assets/models/organizers.glb',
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
    model_url: 'assets/models/headphones.glb',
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
    model_url: 'assets/models/desk-lamp.glb',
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
    model_url: 'assets/models/desk-mat.glb',
  },
];

// Demo cart, stock and orders persist in this browser tab.
const savedStock = JSON.parse(sessionStorage.getItem('jontro-demo-stock') || '{}');
for (const product of MOCK_PRODUCTS) {
  product.seller_id = product.seller_id || 99;
  if (savedStock[product.id] !== undefined) product.stock = savedStock[product.id];
}
const defaultCart = [
  { product_id: 1, quantity: 1 },
  { product_id: 2, quantity: 1 },
];
let mockCartItems = JSON.parse(sessionStorage.getItem('jontro-demo-cart') || 'null') || defaultCart;
let mockOrders = JSON.parse(sessionStorage.getItem('jontro-demo-orders') || 'null') || [
  {
    id: 101,
    total: 26500,
    status: 'Packed',
    created_at: new Date(Date.now() - 86400000).toISOString(),
    shipping_name: 'Shakib Ahmed',
    shipping_address: 'House 12, Road 5',
    city: 'Dhaka',
    postal_code: '1207',
    items: [{ name: 'Mode Envoy 65% Keyboard', quantity: 1, unit_price: 26500 }],
    status_events: [
      { status: 'Placed', changed_at: new Date(Date.now() - 172800000).toISOString() },
      { status: 'Packed', changed_at: new Date(Date.now() - 86400000).toISOString() },
    ],
  },
];
let mockSellers = JSON.parse(sessionStorage.getItem('jontro-demo-sellers') || 'null') || [
  { id: 99, name: 'Jontro Verified Seller', product_count: 14, revenue: 86500, status: 'Active' },
  { id: 100, name: 'Studio Hub BD', product_count: 8, revenue: 54200, status: 'Pending' },
  { id: 101, name: 'Desk Works', product_count: 21, revenue: 119400, status: 'Suspended' },
];
let mockUsers = JSON.parse(sessionStorage.getItem('jontro-demo-users') || 'null') || [
  { id: 1, name: 'Shakib Ahmed', email: 'customer@jontro.bd', role: 'customer', created_at: '2026-12-20' },
  { id: 99, name: 'Jontro Verified Seller', email: 'seller@jontro.bd', role: 'seller', created_at: '2026-12-21' },
  { id: 100, name: 'Jontro Admin', email: 'admin@jontro.bd', role: 'admin', created_at: '2026-12-22' },
];
let mockWishlist = JSON.parse(sessionStorage.getItem('jontro-demo-wishlist') || 'null') || [];

function saveDemo() {
  sessionStorage.setItem('jontro-demo-cart', JSON.stringify(mockCartItems));
  sessionStorage.setItem('jontro-demo-orders', JSON.stringify(mockOrders));
  sessionStorage.setItem('jontro-demo-stock', JSON.stringify(
    Object.fromEntries(MOCK_PRODUCTS.map((product) => [product.id, product.stock]))
  ));
  sessionStorage.setItem('jontro-demo-sellers', JSON.stringify(mockSellers));
  sessionStorage.setItem('jontro-demo-users', JSON.stringify(mockUsers));
  sessionStorage.setItem('jontro-demo-wishlist', JSON.stringify(mockWishlist));
}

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
    const email = String(body.email || '').toLowerCase();
    const role = email.includes('admin') ? 'admin' : email.includes('seller') ? 'seller' : 'customer';
    return {
      token: 'mock-jwt-token-jontro',
      user: {
        id: role === 'seller' ? 99 : role === 'admin' ? 100 : 1,
        name: role === 'seller' ? 'Jontro Verified Seller' : role === 'admin' ? 'Jontro Admin' : 'Shakib Ahmed',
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
      role: body.role === 'seller' ? 'seller' : 'customer',
    };
  }

  if (pathname === '/users/me' && method === 'GET') {
    const role = localStorage.getItem('role') || 'customer';
    return {
      id: role === 'seller' ? 99 : role === 'admin' ? 77 : 1,
      name: role === 'seller' ? 'Jontro Verified Seller' : role === 'admin' ? 'Jontro Administrator' : 'Shakib Ahmed',
      email: role === 'seller' ? 'seller@jontro.bd' : role === 'admin' ? 'admin@jontro.bd' : 'shakib@jontro.bd',
      role,
    };
  }

  if (pathname === '/users/me' && method === 'PUT') {
    // CHECK: backend field name (currentPassword/newPassword) may differ
    return { message: 'Profile updated successfully', user: { name: body.name || 'Shakib Ahmed' } };
  }

  // Products list with query filters
  if (pathname === '/products/count' && method === 'GET') {
    let list = [...MOCK_PRODUCTS];
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const category = (url.searchParams.get('category') || '').trim();
    const minPrice = url.searchParams.get('minPrice');
    const maxPrice = url.searchParams.get('maxPrice');
    if (search) list = list.filter((p) => p.name.toLowerCase().includes(search));
    if (category) list = list.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    if (minPrice !== null && minPrice !== '') list = list.filter((p) => p.price >= Number(minPrice));
    if (maxPrice !== null && maxPrice !== '') list = list.filter((p) => p.price <= Number(maxPrice));
    return { total: list.length };
  }
  if (pathname === '/products' && method === 'GET') {
    let list = [...MOCK_PRODUCTS];
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const category = (url.searchParams.get('category') || '').trim();
    const minPrice = url.searchParams.get('minPrice');
    const maxPrice = url.searchParams.get('maxPrice');

    if (search) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(search)
      );
    }

    if (category) {
      const cats = category.split(',').map((c) => c.trim().toLowerCase()).filter(Boolean);
      list = list.filter((p) => cats.includes(p.category.toLowerCase()));
    }

    if (minPrice !== null && minPrice !== '') list = list.filter((p) => p.price >= Number(minPrice));
    if (maxPrice !== null && maxPrice !== '') list = list.filter((p) => p.price <= Number(maxPrice));

    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    return list.slice((page - 1) * 12, page * 12);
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

  if (pathname === '/cart' && method === 'POST') {
    const pid = Number(body.productId);
    const qty = Number(body.quantity);
    const product = MOCK_PRODUCTS.find((p) => p.id === pid);
    const existing = mockCartItems.find((i) => i.product_id === pid);
    if (!product) throw new Error('Product not found');
    if (!Number.isInteger(qty) || qty < 1) throw new Error('Invalid quantity');
    if ((existing?.quantity || 0) + qty > product.stock) throw new Error('Insufficient product stock');
    if (existing) {
      existing.quantity += qty;
    } else {
      mockCartItems.push({ product_id: pid, quantity: qty });
    }
    saveDemo();
    return { message: 'Cart updated successfully' };
  }

  const cartItemMatch = pathname.match(/^\/cart\/(\d+)$/);
  if (cartItemMatch && method === 'PUT') {
    const pid = Number(cartItemMatch[1]);
    const qty = Number(body.quantity) || 0;
    const existing = mockCartItems.find((i) => i.product_id === pid);
    const product = MOCK_PRODUCTS.find((p) => p.id === pid);
    if (!existing || !product) throw new Error('Cart item not found');
    if (!Number.isInteger(qty) || qty < 1 || qty > product.stock) throw new Error('Insufficient product stock');
    existing.quantity = qty;
    saveDemo();
    return { message: 'Cart item updated successfully' };
  }

  if (cartItemMatch && method === 'DELETE') {
    const pid = Number(cartItemMatch[1]);
    mockCartItems = mockCartItems.filter((i) => i.product_id !== pid);
    saveDemo();
    return { message: 'Cart item removed successfully' };
  }

  if (pathname === '/checkout' && method === 'POST') {
    if (![body.name, body.address, body.city, body.postal_code].every((v) => String(v || '').trim())) {
      throw new Error('Shipping details are required');
    }
    const cart = buildCartResponse();
    if (!cart.items.length) throw new Error('Cart is empty');
    for (const item of cart.items) {
      if (item.quantity > item.stock) throw new Error('Not enough stock for ' + item.name);
    }
    const id = Math.max(0, ...mockOrders.map((order) => order.id)) + 1;
    const now = new Date().toISOString();
    mockOrders.unshift({
      id, total: Number(cart.total.toFixed(2)), status: 'Placed', created_at: now,
      shipping_name: body.name, shipping_address: body.address, city: body.city,
      postal_code: body.postal_code,
      items: cart.items.map((item) => ({ name: item.name, quantity: item.quantity, unit_price: item.price })),
      status_events: [{ status: 'Placed', changed_at: now }],
    });
    for (const item of cart.items) {
      MOCK_PRODUCTS.find((product) => product.id === item.product_id).stock -= item.quantity;
    }
    mockCartItems = [];
    saveDemo();
    return { orderId: id };
  }

  if (pathname === '/orders' && method === 'GET') {
    return mockOrders.map(({ id, total, status, created_at }) => ({ id, total, status, created_at }));
  }
  const orderMatch = pathname.match(/^\/orders\/(\d+)(\/pay)?$/);
  if (orderMatch) {
    const order = mockOrders.find((entry) => entry.id === Number(orderMatch[1]));
    if (!order) throw new Error('Order not found');
    if (!orderMatch[2] && method === 'GET') return order;
    if (orderMatch[2] && method === 'POST') {
      if (order.status !== 'Placed') throw new Error('Order already paid');
      order.status = 'Paid';
      order.status_events.push({ status: 'Paid', changed_at: new Date().toISOString() });
      saveDemo();
      return { orderId: order.id, status: 'Paid', message: 'Order paid successfully.' };
    }
  }

  const statusMatch = pathname.match(/^\/orders\/(\d+)\/status$/);
  if (statusMatch && method === 'PUT') {
    const order = mockOrders.find((entry) => entry.id === Number(statusMatch[1]));
    if (!order) throw new Error('Order not found');
    order.status = body.status;
    order.status_events.push({ status: body.status, changed_at: new Date().toISOString() });
    saveDemo();
    return { orderId: order.id, status: order.status };
  }

  // Conversation list and messages
  if (pathname === '/messages/conversations' && method === 'GET') {
    // CHECK: backend /messages/conversations endpoint needed
    return [
      { id: 'seller-99', participant_name: 'Jontro Verified Seller', participant_id: 99, unread: 2, preview: 'Your order has been packed.', timestamp: new Date().toISOString(), type: 'Seller', order_id: 101, product_id: null },
      { id: 'support-7', participant_name: 'Jontro Support', participant_id: 7, unread: 0, preview: 'How can we help?', timestamp: new Date(Date.now() - 3600000).toISOString(), type: 'Support', order_id: null, product_id: null },
      { id: 'customer-42', participant_name: 'Customer 42', participant_id: 42, unread: 1, preview: 'Is this product available?', timestamp: new Date(Date.now() - 7200000).toISOString(), type: 'Customer', order_id: null, product_id: 1 },
    ];
  }

  if (pathname === '/messages' && method === 'GET') {
    const conversationId = url.searchParams.get('conversationId');
    if (!conversationId) throw new Error('conversationId is required');
    const otherId = conversationId.replace(/\D/g, '') || '99';
    const now = Date.now();
    return [
      { id: 1, sender_id: Number(otherId), receiver_id: 1, body: 'Hi! Thanks for reaching out.', sent_at: new Date(now - 600000).toISOString(), product_id: conversationId.includes('1') ? 1 : null, order_id: conversationId.includes('101') ? 101 : null },
      { id: 2, sender_id: 1, receiver_id: Number(otherId), body: 'Could you share an update?', sent_at: new Date(now - 300000).toISOString() },
      { id: 3, sender_id: Number(otherId), receiver_id: 1, body: 'Your request is being handled now.', sent_at: new Date(now - 120000).toISOString() },
    ];
  }

  if (pathname === '/messages' && method === 'POST') {
    return { id: Date.now(), sender_id: 1, receiver_id: body.receiver_id, body: body.body, product_id: body.product_id || null, order_id: body.order_id || null, sent_at: new Date().toISOString() };
  }

  // Mock seller and admin operations
  if (pathname === '/bundles' && method === 'POST') {
    return { id: Date.now(), name: body.name, bundle_price: body.bundle_price, product_ids: body.product_ids };
  }

  if (pathname === '/products' && ['POST', 'PUT'].includes(method)) {
    if (method === 'POST') {
      const product = { id: 1000 + MOCK_PRODUCTS.length, seller_id: 99, name: body.name, description: body.description, price: body.price, stock: body.stock, category: body.category, image_url: body.image_url };
      MOCK_PRODUCTS.push(product);
      return product;
    }
  }

  const mockProductWrite = pathname.match(/^\/products\/(\d+)$/);
  if (mockProductWrite && method === 'PUT') {
    const product = MOCK_PRODUCTS.find((item) => item.id === Number(mockProductWrite[1]));
    if (!product) throw new Error('Product not found');
    Object.assign(product, body);
    saveDemo();
    return product;
  }
  if (mockProductWrite && method === 'DELETE') {
    const index = MOCK_PRODUCTS.findIndex((item) => item.id === Number(mockProductWrite[1]));
    if (index >= 0) MOCK_PRODUCTS.splice(index, 1);
    saveDemo();
    return { message: 'Product deleted' };
  }

  // CHECK: backend /admin/* endpoints needed
  if (pathname === '/admin/analytics' && method === 'GET') {
    return { totalSales: 284500, totalOrders: mockOrders.length || 18, totalSellers: 12, openTickets: 5 };
  }
  if (pathname === '/wishlist' && method === 'GET') {
    return mockWishlist.map((id) => {
      const product = MOCK_PRODUCTS.find((item) => item.id === id);
      return product ? { id: product.id, name: product.name, category: product.category, price: product.price, image_url: product.image_url } : null;
    }).filter(Boolean);
  }
  if (pathname === '/wishlist' && method === 'POST') {
    if (!mockWishlist.includes(body.productId)) mockWishlist.push(body.productId);
    saveDemo();
    return { message: 'Saved to wishlist.', productId: body.productId };
  }
  const wishlistDelete = pathname.match(/^\/wishlist\/(\d+)$/);
  if (wishlistDelete && method === 'DELETE') {
    mockWishlist = mockWishlist.filter((id) => id !== Number(wishlistDelete[1]));
    saveDemo();
    return { message: 'Removed from wishlist.', productId: Number(wishlistDelete[1]) };
  }
  if (pathname === '/admin/users' && method === 'GET') {
    return mockUsers;
  }
  if (pathname === '/admin/users/admin' && method === 'POST') {
    const user = { id: 200 + mockUsers.length, name: body.name, email: body.email, role: 'admin', created_at: new Date().toISOString().slice(0, 10) };
    mockUsers.push(user);
    saveDemo();
    return { message: 'Admin account created.', user };
  }
  const roleMatch = pathname.match(/^\/admin\/users\/(\d+)\/role$/);
  if (roleMatch && method === 'PUT') {
    const userId = Number(roleMatch[1]);
    if (userId === 100) throw new Error('You cannot change your own role.');
    const user = mockUsers.find((item) => item.id === userId);
    if (!user) throw new Error('User not found.');
    if (user.role === 'admin' && body.role !== 'admin' && mockUsers.filter((item) => item.role === 'admin').length <= 1) {
      throw new Error('The last admin account cannot be demoted.');
    }
    user.role = body.role;
    saveDemo();
    return { message: 'User role updated.', userId, role: body.role };
  }
  if (pathname === '/admin/sellers' && method === 'GET') {
    return mockSellers;
  }
  if (/^\/admin\/sellers\/\d+\/status$/.test(pathname) && method === 'PUT') {
    const sellerId = Number(pathname.split('/')[3]);
    const seller = mockSellers.find((item) => item.id === sellerId);
    if (seller) seller.status = body.status;
    saveDemo();
    return { message: 'Seller status updated.', sellerId, status: body.status };
  }
  if (pathname === '/admin/tickets' && method === 'GET') {
    return [
      { id: 501, subject: 'Payment confirmation', party: 'Customer', conversation_id: '7:100', sender_id: 7, receiver_id: 100, status: 'Open' },
      { id: 502, subject: 'Stock mismatch', party: 'Seller', conversation_id: '99:100', sender_id: 99, receiver_id: 100, status: 'Open' },
    ];
  }
  if (pathname === '/messages/support/conversations' && method === 'GET') {
    return [
      { conversation_key: '7:100', sender_id: 7, receiver_id: 100, sender_name: 'Customer', receiver_name: 'Jontro Admin', sender_role: 'customer', receiver_role: 'admin', last_message: 'Payment confirmation', last_at: new Date().toISOString() },
      { conversation_key: '99:100', sender_id: 99, receiver_id: 100, sender_name: 'Jontro Verified Seller', receiver_name: 'Jontro Admin', sender_role: 'seller', receiver_role: 'admin', last_message: 'Stock mismatch', last_at: new Date().toISOString() },
    ];
  }
  if (pathname === '/messages/support/conversation' && method === 'GET') {
    const senderId = Number(url.searchParams.get('sender_id'));
    const receiverId = Number(url.searchParams.get('receiver_id'));
    return [
      { id: 1, sender_id: senderId, receiver_id: receiverId, body: senderId === 7 ? 'Payment confirmation' : 'Stock mismatch', sent_at: new Date().toISOString() },
      { id: 2, sender_id: receiverId, receiver_id: senderId, body: 'We are reviewing this now.', sent_at: new Date().toISOString() },
    ];
  }
  if (pathname === '/messages/support/reply' && method === 'POST') {
    return { id: Date.now(), sender_id: 100, receiver_id: body.receiver_id, body: body.body, sent_at: new Date().toISOString() };
  }

  if (pathname === '/orders' && method === 'GET' && localStorage.getItem('role') === 'admin') {
    // CHECK: backend endpoint /admin/orders or admin-scoped /orders needed
    return mockOrders.length ? mockOrders : [
      { id: 101, total: 26500, status: 'Packed', created_at: new Date().toISOString(), customer_name: 'Shakib Ahmed' },
      { id: 102, total: 41900, status: 'In transit', created_at: new Date(Date.now() - 86400000).toISOString(), customer_name: 'Nusrat Jahan' },
      { id: 103, total: 18900, status: 'Delivered', created_at: new Date(Date.now() - 172800000).toISOString(), customer_name: 'Rafi Hasan' },
    ];
  }
  if (pathname === '/admin/orders' && method === 'GET') {
    return mockOrders.length ? mockOrders : [
      { id: 101, total: 26500, status: 'Packed', created_at: new Date().toISOString(), customer_name: 'Shakib Ahmed' },
      { id: 102, total: 41900, status: 'In transit', created_at: new Date(Date.now() - 86400000).toISOString(), customer_name: 'Nusrat Jahan' },
      { id: 103, total: 18900, status: 'Delivered', created_at: new Date(Date.now() - 172800000).toISOString(), customer_name: 'Rafi Hasan' },
    ];
  }

  if (pathname === '/admin/stats' && method === 'GET') {
    return {
      totalUsers: mockUsers.length,
      totalProducts: MOCK_PRODUCTS.length,
      totalOrders: mockOrders.length,
      totalRevenue: mockOrders.reduce((sum, order) => sum + Number(order.total || 0), 0),
    };
  }

  if (pathname === '/admin/products' && method === 'GET') {
    return MOCK_PRODUCTS;
  }

  throw new Error('Mock endpoint not implemented');
}