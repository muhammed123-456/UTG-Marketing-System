const card = p => `
  <a class="card" href="product-details.html?id=${encodeURIComponent(p._id)}">
    <img src="${esc(p.images?.[0])}" alt="${esc(p.name)}" loading="lazy">
    <div>${p.status !== 'AVAILABLE' ? `<span class="status ${esc(p.status)}">${esc(p.status)}</span> ` : ''}<span class="price">${money(p.price)}</span><h3>${esc(p.name)}</h3>
    <span class="muted">${esc(p.condition)}, ${esc(p.location)}</span></div>
  </a>`;

async function load(target, work) {
  target.innerHTML = '<div class="skeleton" aria-label="Loading"></div>'.repeat(target.classList.contains('grid') ? 4 : 1);
  try { await work(); }
  catch (error) { target.innerHTML = `<p class="msg">${esc(error.message)}</p>`; }
}

if (PAGE === 'home') {
  const role = currentUser()?.role;
  if (role === 'SELLER') $('#sell').href = '../seller/add-product.html';
  if (role === 'BUYER') $('.band').hidden = true;
  $('#categories').innerHTML = CATEGORIES.map(c => `<a href="products.html?category=${c}"><span aria-hidden="true">${ICONS[c]}</span>${c}</a>`).join('');
  load($('#latest'), async () => {
    const list = await api('/products');
    $('#featured').innerHTML = list.slice(0, 2).map(card).join('');
    $('#latest').innerHTML = list.slice(0, 8).map(card).join('') || '<p>No products yet.</p>';
  });
}

if (PAGE === 'products') {
  const form = $('#filters');
  form.category.innerHTML += CATEGORIES.map(c => `<option>${c}</option>`).join('');
  new URLSearchParams(location.search).forEach((v, k) => { if (form.elements[k]) form.elements[k].value = v; });

  const search = () => load($('#results'), async () => {
    const params = new URLSearchParams([...new FormData(form)].filter(([, v]) => v));
    history.replaceState(null, '', '?' + params);
    const list = await api('/products/search?' + params);
    $('#count').textContent = `${list.length} product${list.length === 1 ? '' : 's'} found`;
    $('#results').innerHTML = list.map(card).join('') || '<p>No products match. Try fewer filters.</p>';
  });
  form.addEventListener('submit', e => { e.preventDefault(); search(); });
  search();
}

function whatsappLink(p) {
  let phone = String(p.seller?.phone || '').replace(/\D/g, '').replace(/^00/, '');
  if (phone.length === 7) phone = '220' + phone; // local Gambian number
  const text = `Hello, I'm interested in your listing on UTG Marketplace.
Product: ${p.name}
Price: ${money(p.price)}
Product ID: ${p._id}
Condition: ${p.condition}
My question: Is it still available?`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

if (PAGE === 'details') {
  const box = $('#product');
  load(box, async () => {
    const id = new URLSearchParams(location.search).get('id');
    if (!id) throw new Error('No product selected.');
    const p = await api('/products/' + encodeURIComponent(id));
    document.title = `${p.name} | UTG Marketplace`;
    const contact = p.status === 'SOLD'
      ? '<button class="btn" disabled>Sold</button>'
      : `<a class="btn whatsapp" href="${esc(whatsappLink(p))}" target="_blank" rel="noopener">Contact seller on WhatsApp</a>`;
    box.innerHTML = `<div class="details">
      <div>
        <img class="main-img" id="main" src="${esc(p.images?.[0])}" alt="${esc(p.name)}">
        <div class="thumbs">${(p.images || []).map((src, i) => `<img src="${esc(src)}" alt="Photo ${i + 1}" tabindex="0">`).join('')}</div>
      </div>
      <div>
        <h1>${esc(p.name)}</h1>
        <span class="price">${money(p.price)}</span>
        <p class="status ${esc(p.status)}">${esc(p.status)}</p>
        <p>${esc(p.description)}</p>
        <p>Category: ${esc(p.category)}<br>Condition: ${esc(p.condition)}<br>Location: ${esc(p.location)}<br>Seller: ${esc(p.seller?.fullName)}</p>
        ${contact}
      </div></div>`;
    api('/products/search?category=' + encodeURIComponent(p.category)).then(list => {
      const others = list.filter(x => x._id !== p._id).slice(0, 4);
      $('#related').hidden = !others.length;
      $('#related .grid').innerHTML = others.map(card).join('');
    }).catch(() => {});
    box.querySelectorAll('.thumbs img').forEach(img => {
      const show = () => { $('#main').src = img.src; };
      img.addEventListener('click', show);
      img.addEventListener('keydown', e => { if (e.key === 'Enter') show(); });
    });
  });
}

if (PAGE === 'buyerProfile') {
  if (!currentUser()) location.href = '../auth/login.html';
  else load($('#profile'), async () => {
    const u = await api('/auth/me');
    $('#profile').innerHTML = [['Full name', u.fullName], ['Email', u.email], ['WhatsApp number', u.phone], ['Account type', u.role]]
      .map(([k, v]) => `<dt class="muted">${k}</dt><dd>${esc(v)}</dd>`).join('');
  });
}
