// Temporary fake backend that saves to this browser. Delete once the real API works.

function placeholder(category) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#14518f"/><text x="200" y="250" font-size="150" text-anchor="middle">${ICONS[category]}</text></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

function seed() {
  const item = (id, name, price, category, condition, photo) => ({
    _id: id, sellerId: 'u1', name, price, category, condition,
    description: `Sample listing for ${name.toLowerCase()}.`,
    location: 'Faraba campus', status: 'AVAILABLE',
    images: [photo ? photo : placeholder(category)], createdAt: new Date().toISOString(),
  });
  return {
    users: [
      { _id: 'u1', fullName: 'Demo Seller', email: 'seller@utg.test', phone: '2200000000', role: 'SELLER' },
      { _id: 'u2', fullName: 'Demo Buyer', email: 'buyer@utg.test', phone: '2200000000', role: 'BUYER' },
    ],
    products: [
      item('p1', 'Calculus textbook', 450, 'Books', 'Used', 'https://images.unsplash.com/photo-1630852722128-db210d1b62a7?fm=jpg&q=70&w=800&h=800&auto=format&fit=crop'),
      item('p2', 'Samsung smartphone (sample)', 6500, 'Electronics', 'Used', 'https://images.unsplash.com/photo-1619287032765-de47edc49091?fm=jpg&q=70&w=800&h=800&auto=format&fit=crop'),
      item('p5', 'MacBook Air laptop (sample)', 22000, 'Electronics', 'Used', 'https://images.unsplash.com/flagged/photo-1581390476438-ba9406fbf70c?fm=jpg&q=70&w=800&h=800&auto=format&fit=crop'),
      item('p6', 'Wireless headphones (sample)', 1200, 'Electronics', 'Like new', 'https://images.unsplash.com/photo-1553774661-0651f14b2da4?fm=jpg&q=70&w=800&h=800&auto=format&fit=crop'),
      item('p3', 'Study desk', 1500, 'Furniture', 'Used', 'https://images.unsplash.com/photo-1614250836169-b2c6119d9160?fm=jpg&q=70&w=800&h=800&auto=format&fit=crop'),
      item('p4', 'Lab coat', 350, 'Clothing', 'New', 'https://images.unsplash.com/photo-1581093577421-f561a654a353?fm=jpg&q=70&w=800&h=800&auto=format&fit=crop'),
    ],
  };
}

async function mockApi(path, method, body) {
  const db = JSON.parse(localStorage.getItem('utg_mock_v3') || 'null') || seed();
  const save = () => localStorage.setItem('utg_mock_v3', JSON.stringify(db));
  const url = new URL(path, 'http://mock');
  const route = url.pathname;
  const me = db.users.find(u => u._id === localStorage.getItem('utg_token'));
  const fail = message => { throw new Error(message); };
  const withSeller = p => {
    const s = db.users.find(u => u._id === p.sellerId);
    return { ...p, seller: { fullName: s.fullName, phone: s.phone } };
  };

  if (route === '/auth/register') {
    if (db.users.some(u => u.email === body.email)) fail('That email is already registered');
    const { password, confirmPassword, ...user } = body; // passwords are never saved here
    user._id = 'u' + Date.now();
    db.users.push(user); save();
    return { token: user._id, user };
  }
  if (route === '/auth/login') {
    const user = db.users.find(u => u.email === body.email) || fail('No account uses that email');
    return { token: user._id, user };
  }
  if (route === '/auth/me') return me || fail('Please log in');
  if (route.startsWith('/auth/')) return {};

  if (route.startsWith('/seller/')) {
    if (!me || me.role !== 'SELLER') fail('Log in as a seller');
    if (route === '/seller/products') return db.products.filter(p => p.sellerId === me._id);
    if (method === 'PUT') { Object.assign(me, body); save(); }
    return me;
  }

  if (method === 'GET' && (route === '/products' || route === '/products/search')) {
    const f = Object.fromEntries(url.searchParams);
    const list = db.products.filter(p => (f.status === 'ALL' || p.status === (f.status || 'AVAILABLE'))
      && (!f.q || p.name.toLowerCase().includes(f.q.toLowerCase()))
      && (!f.category || p.category === f.category)
      && (!f.minPrice || p.price >= Number(f.minPrice))
      && (!f.maxPrice || p.price <= Number(f.maxPrice)));
    if (f.sort === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (f.sort === 'price_desc') list.sort((a, b) => b.price - a.price);
    else list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return list;
  }

  // Turn FormData into a plain object, keeping uploaded photos as data URLs
  let data = body;
  if (body instanceof FormData) {
    data = Object.fromEntries([...body].filter(([k]) => k !== 'images'));
    data.price = Number(data.price);
    const keep = data.keepImages ? JSON.parse(data.keepImages) : null;
    delete data.keepImages;
    if (keep) data.images = keep;
    const files = body.getAll('images').filter(f => f.size);
    if (files.length) data.images = (keep || []).concat(await Promise.all(files.map(f => new Promise(done => {
      const reader = new FileReader();
      reader.onload = () => done(reader.result);
      reader.readAsDataURL(f);
    }))));
  }

  if (method === 'POST') {
    if (!me || me.role !== 'SELLER') fail('Log in as a seller');
    const product = { ...data, _id: 'p' + Date.now(), sellerId: me._id, status: 'AVAILABLE', createdAt: new Date().toISOString() };
    db.products.push(product);
    try { save(); } catch { fail('Demo storage is full. Use smaller photos.'); }
    return product;
  }

  const product = db.products.find(p => p._id === route.split('/')[2]) || fail('Product not found');
  if (method === 'GET') return withSeller(product);
  if (!me || product.sellerId !== me._id) fail('You can only change your own products');
  if (method === 'DELETE') db.products.splice(db.products.indexOf(product), 1);
  else Object.assign(product, data);
  try { save(); } catch { fail('Demo storage is full. Use smaller photos.'); }
  return product;
}
