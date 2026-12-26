const ROOT = document.body.dataset.root;
const PAGE = document.body.dataset.page;
const $ = selector => document.querySelector(selector);

// Always escape user text before putting it into HTML
const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => 'D' + Number(n).toLocaleString('en-GB');

function currentUser() {
  try { return JSON.parse(localStorage.getItem('utg_user')); } catch { return null; }
}
function saveSession({ token, user }) {
  localStorage.setItem('utg_token', token);
  localStorage.setItem('utg_user', JSON.stringify(user));
}
function logout() {
  localStorage.removeItem('utg_token');
  localStorage.removeItem('utg_user');
  location.href = ROOT + 'buyer/index.html';
}

async function api(path, { method = 'GET', body } = {}) {
  if (CONFIG.USE_MOCK) return mockApi(path, method, body);
  const headers = {};
  const token = localStorage.getItem('utg_token');
  if (token) headers.Authorization = 'Bearer ' + token;
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(CONFIG.API_URL + path, {
      method, headers, body: body && !isForm ? JSON.stringify(body) : body,
    });
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }
  const json = await response.json().catch(() => null);
  if (response.status === 401 && !path.startsWith('/auth/login')) {
    localStorage.removeItem('utg_token');
    localStorage.removeItem('utg_user');
  }
  if (!response.ok || !json?.success) throw new Error(json?.message || 'Something went wrong. Try again.');
  return json.data;
}

function showMessage(text, ok = false) {
  const el = $('.msg');
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('ok', ok);
}

// Runs a form handler once, shows errors and blocks double clicks
function onSubmit(form, handler) {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button:not([type=button])');
    button.disabled = true;
    showMessage('');
    try { await handler(new FormData(form)); }
    catch (error) { showMessage(error.message); }
    button.disabled = false;
  });
}

(function layout() {
  const user = currentUser();
  const link = (href, text) => `<a href="${ROOT}${href}">${text}</a>`;
  let links = link('buyer/products.html', 'Products');
  if (user?.role === 'SELLER') links += link('seller/dashboard.html', 'Dashboard') + link('seller/profile.html', 'Profile');
  if (user?.role === 'BUYER') links += link('buyer/profile.html', 'Profile');
  if (user?.role !== 'BUYER') {
    const sell = user ? 'seller/add-product.html' : 'auth/register.html?role=SELLER';
    links += `<a class="sell" href="${ROOT}${sell}">Sell</a>`;
  }
  links += user ? '<button id="logout">Log out</button>'
    : link('auth/login.html', 'Log in') + link('auth/register.html', 'Sign up');
  $('#header').innerHTML = `<nav><a class="brand" href="${ROOT}buyer/index.html">UTG Marketplace</a>${links}</nav>`;
  $('#footer').textContent = 'UTG Marketplace, University of The Gambia';
  $('#logout')?.addEventListener('click', logout);
})();

// Short confirmation that survives a page change
function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = text;
  document.body.append(el);
  setTimeout(() => el.remove(), 3000);
}
const pending = sessionStorage.getItem('utg_toast');
if (pending) { sessionStorage.removeItem('utg_toast'); toast(pending); }

document.querySelectorAll('input[type=password]').forEach(input => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'peek';
  button.textContent = 'Show password';
  button.addEventListener('click', () => {
    input.type = input.type === 'password' ? 'text' : 'password';
    button.textContent = input.type === 'password' ? 'Show password' : 'Hide password';
  });
  input.parentElement.after(button);
});
