// Automatic test of the whole backend. Run:  npm test
// Needs: server running (npm run dev in another terminal) and the admin created
// (node scripts/createAdmin.js). Uses Node 18+ built-in fetch.
const BASE = process.env.API_URL || 'http://localhost:5000';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@farmlink.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123';

let passed = 0;
let failed = 0;

async function call(method, path, body, token) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* no body */ }
  return { status: res.status, data };
}

function check(name, condition, extra = '') {
  if (condition) { passed++; console.log('  PASS  ' + name); }
  else { failed++; console.log('  FAIL  ' + name + (extra ? '   -> ' + extra : '')); }
}

(async () => {
  const id = Date.now();
  const farmer = { name: 'Test Farmer', email: `farmer${id}@test.com`, password: 'secret123', role: 'farmer', location: 'Sehore' };
  const buyer = { name: 'Test Buyer', email: `buyer${id}@test.com`, password: 'secret123', role: 'buyer' };

  console.log('\n1. Server');
  let r = await call('GET', '/api/health');
  check('health says database connected', r.status === 200 && r.data.database === 'connected', JSON.stringify(r.data));

  console.log('\n2. Register and login');
  r = await call('POST', '/api/auth/register', farmer);
  check('farmer registers', r.status === 201 && r.data.token, JSON.stringify(r.data));
  r = await call('POST', '/api/auth/register', farmer);
  check('same email is refused (409)', r.status === 409);
  r = await call('POST', '/api/auth/register', { ...buyer, role: 'admin' });
  check('registering as admin is refused (400)', r.status === 400);
  r = await call('POST', '/api/auth/register', buyer);
  check('buyer registers', r.status === 201);
  r = await call('POST', '/api/auth/login', { email: farmer.email, password: 'wrong' });
  check('wrong password refused (401)', r.status === 401);
  r = await call('POST', '/api/auth/login', { email: farmer.email, password: farmer.password });
  const farmerToken = r.data && r.data.token;
  check('farmer logs in and gets role farmer', r.status === 200 && r.data.user.role === 'farmer');
  r = await call('POST', '/api/auth/login', { email: buyer.email, password: buyer.password });
  const buyerToken = r.data && r.data.token;
  check('buyer logs in', r.status === 200 && !!buyerToken);
  r = await call('GET', '/api/auth/me', null, farmerToken);
  check('/me returns the farmer', r.status === 200 && r.data.user.email === farmer.email);

  console.log('\n3. Roles are protected');
  r = await call('GET', '/api/farmer/listings');
  check('no token -> 401', r.status === 401);
  r = await call('GET', '/api/farmer/listings', null, buyerToken);
  check('buyer on farmer route -> 403', r.status === 403);
  r = await call('GET', '/api/admin/users', null, farmerToken);
  check('farmer on admin route -> 403', r.status === 403);

  console.log('\n4. Farmer crops');
  r = await call('POST', '/api/farmer/listings', { crop_name: 'Wheat', category: 'Grains', quantity_kg: 0, price_per_kg: 24 }, farmerToken);
  check('quantity 0 is refused (400)', r.status === 400);
  r = await call('POST', '/api/farmer/listings', { crop_name: 'Wheat', category: 'Grains', quantity_kg: 100, price_per_kg: 24.5 }, farmerToken);
  const listingId = r.data && r.data.listing_id;
  check('farmer adds a crop', r.status === 201 && !!listingId, JSON.stringify(r.data));
  r = await call('PUT', `/api/farmer/listings/${listingId}`, { crop_name: 'Wheat', category: 'Grains', quantity_kg: 100, price_per_kg: 25 }, farmerToken);
  check('farmer edits own crop', r.status === 200, JSON.stringify(r.data));
  r = await call('GET', '/api/farmer/listings', null, farmerToken);
  check('farmer sees own crop with new price', r.status === 200 && r.data.some((l) => l.listing_id === listingId && Number(l.price_per_kg) === 25));
  r = await call('GET', '/api/listings?category=Grains&search=whe');
  check('public list shows the crop with farmer name', r.status === 200 && r.data.some((l) => l.listing_id === listingId && l.farmer_name === 'Test Farmer'));

  console.log('\n5. Buyer orders');
  r = await call('POST', '/api/orders', { listing_id: listingId, quantity_kg: 500 }, buyerToken);
  check('ordering more than stock is refused (400)', r.status === 400);
  r = await call('POST', '/api/orders', { listing_id: listingId, quantity_kg: 40 }, buyerToken);
  const orderId = r.data && r.data.order_id;
  check('buyer orders 40 kg, total is 1000', r.status === 201 && r.data.total === 1000, JSON.stringify(r.data));
  r = await call('POST', '/api/orders', { listing_id: listingId, quantity_kg: 10 }, farmerToken);
  check('farmer cannot place an order (403)', r.status === 403);
  r = await call('GET', '/api/orders/mine', null, buyerToken);
  check('buyer sees the order as pending', r.status === 200 && r.data.some((o) => o.order_id === orderId && o.order_status === 'pending'));

  console.log('\n6. Farmer handles the order');
  r = await call('GET', '/api/farmer/orders', null, farmerToken);
  check('farmer sees the order with buyer name', r.status === 200 && r.data.some((o) => o.order_id === orderId && o.buyer_name === 'Test Buyer'));
  r = await call('PATCH', `/api/farmer/orders/${orderId}`, { status: 'accepted' }, farmerToken);
  check('farmer accepts the order', r.status === 200, JSON.stringify(r.data));
  r = await call('GET', '/api/farmer/listings', null, farmerToken);
  check('stock dropped from 100 to 60 kg', r.data.find((l) => l.listing_id === listingId).quantity_kg === 60);
  r = await call('PATCH', `/api/farmer/orders/${orderId}`, { status: 'rejected' }, farmerToken);
  check('an accepted order cannot be changed again (400)', r.status === 400);
  r = await call('PATCH', `/api/orders/${orderId}/cancel`, null, buyerToken);
  check('buyer cannot cancel an accepted order (400)', r.status === 400);

  r = await call('POST', '/api/orders', { listing_id: listingId, quantity_kg: 5 }, buyerToken);
  const order2 = r.data && r.data.order_id;
  r = await call('PATCH', `/api/orders/${order2}/cancel`, null, buyerToken);
  check('buyer cancels a pending order', r.status === 200, JSON.stringify(r.data));

  console.log('\n7. Prices and contact form');
  r = await call('GET', '/api/prices');
  check('market prices are public', r.status === 200 && Array.isArray(r.data) && r.data.length > 0);
  r = await call('POST', '/api/contact', { name: 'Visitor', email: 'visitor@test.com', message: 'Hello from the smoke test' });
  check('contact message is saved', r.status === 201, JSON.stringify(r.data));

  console.log('\n8. Administrator');
  r = await call('POST', '/api/auth/login', { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  const adminToken = r.data && r.data.token;
  check('admin logs in (run: node scripts/createAdmin.js)', r.status === 200 && r.data.user.role === 'admin', JSON.stringify(r.data));
  if (adminToken) {
    r = await call('GET', '/api/admin/users', null, adminToken);
    const buyerRow = r.status === 200 && r.data.find((u) => u.email === buyer.email);
    check('admin sees users, no admin in the list', !!buyerRow && !r.data.some((u) => u.role === 'admin'));
    r = await call('PUT', '/api/admin/prices/Wheat', { price_per_kg: 26.75 }, adminToken);
    check('admin updates Wheat price', r.status === 200, JSON.stringify(r.data));
    r = await call('GET', '/api/prices');
    check('new price is visible to everyone', r.data.some((p) => p.crop_name === 'Wheat' && Number(p.price_per_kg) === 26.75));
    r = await call('GET', '/api/prices/history?days=30');
    check('price history is public and has Wheat today at 26.75', r.status === 200 && r.data.some((p) => p.crop_name === 'Wheat' && Number(p.price_per_kg) === 26.75), JSON.stringify(r.data).slice(0, 120));
    r = await call('GET', '/api/prices/analysis?crop=Wheat');
    check('market analysis returns monthly prices and a latest price', r.status === 200 && Array.isArray(r.data.monthly) && r.data.latest && Number(r.data.latest.price) === 26.75, JSON.stringify(r.data).slice(0, 150));
    r = await call('GET', '/api/admin/messages', null, adminToken);
    check('admin reads contact messages', r.status === 200 && r.data.length > 0);
    r = await call('PATCH', `/api/admin/listings/${listingId}/remove`, null, adminToken);
    check('admin removes the listing', r.status === 200);
    r = await call('GET', '/api/listings?search=whe');
    check('removed listing disappears from the public list', !r.data.some((l) => l.listing_id === listingId));
    r = await call('PATCH', `/api/admin/users/${buyerRow.user_id}/block`, { status: 'blocked' }, adminToken);
    check('admin blocks the buyer', r.status === 200 && r.data.status === 'blocked');
    r = await call('POST', '/api/auth/login', { email: buyer.email, password: buyer.password });
    check('blocked buyer cannot log in (403)', r.status === 403);
    r = await call('GET', '/api/orders/mine', null, buyerToken);
    check('blocked buyer old token stops working (403)', r.status === 403);
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  console.error('\nTest crashed. Is the server running on ' + BASE + '?\n', err.message);
  process.exit(1);
});
