// The backend must also check the role. This redirect is only for convenience.
const isSeller = currentUser()?.role === 'SELLER';
if (!isSeller) location.href = '../auth/login.html';

const showError = error => showMessage(error.message);

if (isSeller && PAGE === 'dashboard') {
  api('/seller/products').then(list => {
    const count = s => list.filter(p => p.status === s).length;
    $('#stats').innerHTML = [['All products', list.length], ['Available', count('AVAILABLE')], ['Reserved', count('RESERVED')], ['Sold', count('SOLD')]]
      .map(([label, n]) => `<div><b>${n}</b>${label}</div>`).join('');
  }).catch(e => { $('#stats').textContent = e.message; });
}

if (isSeller && PAGE === 'myProducts') {
  const box = $('#list');
  box.innerHTML = '<div class="skeleton"></div>';
  const render = async () => {
    const list = await api('/seller/products');
    box.innerHTML = list.map(p => `
      <article data-id="${esc(p._id)}">
        <img src="${esc(p.images?.[0])}" alt="">
        <div class="info"><a href="../buyer/product-details.html?id=${encodeURIComponent(p._id)}">${esc(p.name)}</a><br>${money(p.price)}</div>
        <select aria-label="Availability of ${esc(p.name)}">
          ${['AVAILABLE', 'RESERVED', 'SOLD'].map(s => `<option ${s === p.status ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <a class="btn ghost" href="edit-product.html?id=${encodeURIComponent(p._id)}">Edit</a>
        <button class="btn danger">Delete</button>
      </article>`).join('') || '<p>You have no products yet. Add your first one.</p>';
  };
  const change = async (element, options) => {
    showMessage('');
    try {
      await api('/products/' + encodeURIComponent(element.closest('article').dataset.id), options);
      toast(options.method === 'DELETE' ? 'Product deleted' : 'Availability updated');
    } catch (error) { showError(error); }
    render().catch(showError);
  };
  box.addEventListener('change', e => change(e.target, { method: 'PUT', body: { status: e.target.value } }));
  box.addEventListener('click', e => {
    if (e.target.matches('.danger') && confirm('Delete this product?')) change(e.target, { method: 'DELETE' });
  });
  render().catch(showError);
}

if (isSeller && (PAGE === 'add' || PAGE === 'edit')) {
  const form = $('#productForm');
  const input = form.elements.images;
  const id = new URLSearchParams(location.search).get('id');
  form.category.innerHTML += CATEGORIES.map(c => `<option>${c}</option>`).join('');

  let kept = []; // existing photos the seller wants to keep
  const thumbs = sources => {
    $('#preview').innerHTML = kept.map((s, i) => `<figure><img src="${esc(s)}" alt="Current photo ${i + 1}"><button type="button" data-i="${i}">Remove</button></figure>`).join('')
      + sources.map(s => `<img src="${esc(s)}" alt="New photo">`).join('');
  };
  const newSources = () => [...input.files].map(f => URL.createObjectURL(f));
  $('#preview').addEventListener('click', e => {
    if (e.target.dataset.i === undefined) return;
    kept.splice(Number(e.target.dataset.i), 1);
    thumbs(newSources());
  });

  input.addEventListener('change', () => {
    const files = [...input.files];
    const bad = files.length + kept.length > 4 || files.some(f => f.size > 2 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(f.type));
    showMessage(bad ? 'A product can have up to 4 JPG, PNG or WebP photos under 2 MB each.' : '');
    if (bad) input.value = '';
    thumbs(bad ? [] : newSources());
  });

  if (PAGE === 'edit') {
    const button = form.querySelector('button:not([type=button])');
    button.disabled = true;
    api('/products/' + encodeURIComponent(id)).then(p => {
      ['name', 'description', 'price', 'category', 'condition', 'location'].forEach(k => { form.elements[k].value = p[k]; });
      kept = [...(p.images || [])];
      thumbs([]);
      button.disabled = false;
    }).catch(showError);
  }

  onSubmit(form, async data => {
    if (!input.files.length) data.delete('images');
    if (kept.length + input.files.length === 0) throw new Error('Add at least one photo');
    if (kept.length + input.files.length > 4) throw new Error('A product can have up to 4 photos');
    if (PAGE === 'edit') data.append('keepImages', JSON.stringify(kept));
    const path = PAGE === 'edit' ? '/products/' + encodeURIComponent(id) : '/products';
    await api(path, { method: PAGE === 'edit' ? 'PUT' : 'POST', body: data });
    sessionStorage.setItem('utg_toast', PAGE === 'edit' ? 'Changes saved' : 'Product published');
    location.href = 'products.html';
  });
}

if (isSeller && PAGE === 'sellerProfile') {
  const form = $('#sellerProfile');
  api('/seller/profile').then(u => {
    form.fullName.value = u.fullName;
    form.phone.value = u.phone;
  }).catch(showError);
  onSubmit(form, async data => {
    const body = Object.fromEntries(data);
    await api('/seller/profile', { method: 'PUT', body });
    localStorage.setItem('utg_user', JSON.stringify({ ...currentUser(), ...body }));
    showMessage('Changes saved.', true);
  });
}
