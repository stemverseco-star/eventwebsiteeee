/* ===== Config ===== */
const FREE_SHIPPING = 75, PAGE_SIZE = 6;
const $ = (s, r = document) => r.querySelector(s);
const money = n => '$' + n.toFixed(2);

/* ===== Mock data (replace fetchProducts() with GET /api/products) ===== */
const CATS = ['Robotics', 'Electronics', 'Chemistry', 'Coding', 'Astronomy'];
const NAMES = ['Mini Robot Kit','Circuit Explorer','Chem Lab Starter','Python Playground','Star Gazer Telescope','Solar Car Builder','Arduino Pro Pack','Volcano Science Set','Micro:bit Bundle','Planet Model Kit','Drone Builder','Crystal Growing Lab'];
const PRODUCTS = NAMES.map((t, i) => ({
  id: 'STV-' + (1001 + i), title: t, category: CATS[i % 5],
  price: 14 + ((i * 17) % 80) + 0.99, createdAt: 1700000000 + i * 86400 * 9, hue: (i * 47) % 360,
  description: `${t}: a hands-on kit that turns curiosity into real projects. Designed for ages 8+ with guided, story-driven activities.`,
  details: ['Ages 8+', 'Includes step-by-step guide', 'Parts + tools included', 'Free online lessons']
}));

/* Generates a distinct SVG "photo" per product + view index */
function img(p, n = 0) {
  const h = (p.hue + n * 28) % 360, shapes = [
    `<circle cx="50" cy="50" r="22" fill="hsl(${h},70%,90%)"/>`,
    `<rect x="26" y="26" width="48" height="48" rx="8" fill="hsl(${h},70%,90%)"/>`,
    `<polygon points="50,22 78,74 22,74" fill="hsl(${h},70%,90%)"/>`,
    `<circle cx="36" cy="50" r="14" fill="hsl(${h},70%,90%)"/><circle cx="64" cy="50" r="14" fill="#fff8"/>`,
    `<rect x="22" y="40" width="56" height="20" rx="10" fill="hsl(${h},70%,90%)"/>`,
    `<path d="M20 70 Q50 10 80 70Z" fill="hsl(${h},70%,90%)"/>`][n % 6];
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${p.title} view ${n + 1}"><rect width="100" height="100" fill="hsl(${h},55%,45%)"/><rect width="100" height="100" fill="hsl(${(h + 40) % 360},60%,55%)" opacity=".4" transform="rotate(${n * 15} 50 50)"/>${shapes}</svg>`;
}

/* ===== API layer (swap for fetch() calls) ===== */
function fetchProducts({ q, category, maxPrice, sort, page }) {
  let r = PRODUCTS.filter(p => (!q || (p.title + p.category).toLowerCase().includes(q.toLowerCase())) && (!category || p.category === category) && p.price <= maxPrice);
  const s = { newest: (a, b) => b.createdAt - a.createdAt, price_desc: (a, b) => b.price - a.price, price_asc: (a, b) => a.price - b.price, title: (a, b) => a.title.localeCompare(b.title) };
  r.sort(s[sort]);
  return { total: r.length, pages: Math.max(1, Math.ceil(r.length / PAGE_SIZE)), items: r.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) };
}

/* ===== State ===== */
const state = { q: '', category: '', maxPrice: 100, sort: 'newest', page: 1 };
let cart = [];                       // [{id, qty}]
try { cart = JSON.parse(sessionStorage.getItem('bag')) || []; } catch (e) {}
let current = null, lastFocus = null;

/* ===== Products grid ===== */
function card(p) {
  return `<button class="card" data-id="${p.id}"><span class="img">${img(p)}</span><span class="meta"><span class="cat">${p.category}</span><h3>${p.title}</h3><div class="p">${money(p.price)}</div></span></button>`;
}
function render() {
  const { total, pages, items } = fetchProducts(state);
  if (state.page > pages) state.page = pages;
  $('#grid').innerHTML = items.length ? items.map(card).join('') : '<p class="empty">No products match your filters.</p>';
  $('#resultCount').textContent = `${total} product${total === 1 ? '' : 's'}`;
  $('#pager').innerHTML = pages > 1 ? Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === state.page ? 'on' : ''}" data-page="${i + 1}">${i + 1}</button>`).join('') : '';
}
$('#category').innerHTML += CATS.map(c => `<option>${c}</option>`).join('');
$('#category').onchange = e => { state.category = e.target.value; state.page = 1; render(); };
$('#sort').onchange = e => { state.sort = e.target.value; state.page = 1; render(); };
$('#price').oninput = e => { state.maxPrice = +e.target.value; $('#priceLabel').textContent = '$' + e.target.value; state.page = 1; render(); };
$('#searchForm').onsubmit = e => { e.preventDefault(); state.q = $('#searchInput').value.trim(); state.page = 1; render(); };
$('#pager').onclick = e => { const b = e.target.closest('[data-page]'); if (b) { state.page = +b.dataset.page; render(); scrollTo({ top: 200, behavior: 'smooth' }); } };
document.querySelectorAll('.view-toggle button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.view-toggle button').forEach(x => x.classList.toggle('on', x === b));
  $('#grid').className = 'grid cols-' + b.dataset.cols;
});
document.addEventListener('click', e => { const c = e.target.closest('.card[data-id]'); if (c) openModal(c.dataset.id); });

/* Recommendations */
function renderReco() {
  const pool = current ? PRODUCTS.filter(p => p.id !== current.id) : PRODUCTS;
  $('#reco').innerHTML = pool.slice(0, 8).map(card).join('');
}

/* ===== Overlay / panels ===== */
const overlay = $('#overlay');
function showOverlay() { overlay.classList.add('show'); document.body.style.overflow = 'hidden'; }
function hideAll() {
  $('#modal').hidden = true; $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true');
  $('#nav').classList.remove('open'); $('#menuToggle').classList.remove('is-open'); $('#menuToggle').setAttribute('aria-expanded', 'false');
  overlay.classList.remove('show'); document.body.style.overflow = ''; if (lastFocus) lastFocus.focus();
}
overlay.onclick = hideAll;
document.addEventListener('keydown', e => { if (e.key === 'Escape') hideAll(); });

/* Quick view modal */
function openModal(id) {
  current = PRODUCTS.find(p => p.id === id); lastFocus = document.activeElement;
  $('#mId').textContent = 'Product ID: ' + current.id; $('#mTitle').textContent = current.title;
  $('#mPrice').textContent = money(current.price); $('#mDesc').textContent = current.description;
  $('#mDetails').innerHTML = current.details.map(d => `<li>${d}</li>`).join('');
  $('#thumbs').innerHTML = [0, 1, 2, 3, 4, 5].map(n => `<button data-n="${n}" class="${n ? '' : 'on'}" aria-label="Image ${n + 1}">${img(current, n)}</button>`).join('');
  $('#mainImg').innerHTML = img(current, 0);
  $('#modal').hidden = false; showOverlay(); $('#modalClose').focus(); renderReco();
}
$('#thumbs').onclick = e => { const b = e.target.closest('button'); if (!b) return; const n = +b.dataset.n;
  document.querySelectorAll('#thumbs button').forEach(x => x.classList.toggle('on', x === b)); $('#mainImg').innerHTML = img(current, n); };
$('#modalClose').onclick = hideAll;
$('#addBag').onclick = () => { addToCart(current.id); $('#modal').hidden = true; openDrawer(); };

/* ===== Cart ===== */
const find = id => PRODUCTS.find(p => p.id === id);
const save = () => { try { sessionStorage.setItem('bag', JSON.stringify(cart)); } catch (e) {} };
function addToCart(id) { const l = cart.find(i => i.id === id); l ? l.qty++ : cart.push({ id, qty: 1 }); renderCart(); }
function renderCart() {
  save();
  const sub = cart.reduce((s, l) => s + find(l.id).price * l.qty, 0), count = cart.reduce((s, l) => s + l.qty, 0);
  $('#cartCount').textContent = count; $('#subtotal').textContent = money(sub);
  const left = FREE_SHIPPING - sub;
  $('#shipMsg').textContent = !count ? `SPEND ${money(FREE_SHIPPING)} FOR FREE SHIPPING` : left <= 0 ? 'CONGRATS! YOU HAVE EARNED FREE SHIPPING' : `YOU ARE ${money(left)} AWAY FROM FREE SHIPPING`;
  $('#shipBar').style.width = Math.min(100, sub / FREE_SHIPPING * 100) + '%';
  $('#items').innerHTML = cart.length ? cart.map(l => { const p = find(l.id); return `<div class="item" data-id="${p.id}">
    <div class="thumb">${img(p)}</div>
    <div><h4>${p.title}</h4><div>${money(p.price)}</div><div class="stock">● In Stock</div>
    <div class="qty"><button data-act="dec" aria-label="Decrease">−</button><span>${l.qty}</span><button data-act="inc" aria-label="Increase">+</button></div></div>
    <button class="del" data-act="del" aria-label="Remove ${p.title}">🗑</button></div>`; }).join('') : '<p class="empty">Your bag is empty.</p>';
}
$('#items').onclick = e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.closest('.item').dataset.id, l = cart.find(i => i.id === id);
  if (b.dataset.act === 'inc') l.qty++;
  if (b.dataset.act === 'dec') l.qty--;
  if (b.dataset.act === 'del' || l.qty < 1) cart = cart.filter(i => i.id !== id);
  renderCart();
};
function openDrawer() { lastFocus = $('#cartBtn'); $('#drawer').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false'); showOverlay(); }
$('#cartBtn').onclick = openDrawer; $('#drawerClose').onclick = hideAll; $('#continueBtn').onclick = hideAll;
$('#viewBag').onclick = () => alert('Navigate to /bag (full bag page)');
$('#checkout').onclick = () => cart.length ? alert('Navigate to /checkout') : alert('Your bag is empty.');

/* ===== Mobile nav ===== */
$('#menuToggle').onclick = () => { lastFocus = $('#menuToggle'); const o = $('#nav').classList.toggle('open'); $('#menuToggle').classList.toggle('is-open', o); $('#menuToggle').setAttribute('aria-expanded', o); o ? showOverlay() : hideAll(); };
document.querySelectorAll('.sub-toggle').forEach(b => b.onclick = () => { const o = b.parentElement.classList.toggle('open'); b.setAttribute('aria-expanded', o); });

/* ===== Download kit (demo: client-side file; real = GET /api/downloads/product-kit) ===== */
$('#downloadKit').onclick = () => {
  const csv = 'ID,Title,Category,Price\n' + PRODUCTS.map(p => `${p.id},"${p.title}",${p.category},${p.price.toFixed(2)}`).join('\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'stemverse-product-kit.csv' });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/* Bubbles */
$('#bubbles').innerHTML = Array.from({ length: 14 }, () => { const z = 20 + Math.random() * 70;
  return `<span style="left:${Math.random() * 100}%;width:${z}px;height:${z}px;animation-duration:${14 + Math.random() * 18}s;animation-delay:${-Math.random() * 20}s"></span>`; }).join('');
document.querySelectorAll('.nav-link').forEach(a => a.addEventListener('click', hideAll));

render(); renderReco(); renderCart();

/* ===== Policy curtain ===== */
const curtain = $('#curtain'), cBackdrop = $('#curtainBackdrop');
function openCurtain(key) {
  const sec = document.querySelector(`#curtainBody [data-policy="${key}"]`);
  if (!sec) return;
  document.querySelectorAll('#curtainBody [data-policy]').forEach(s => s.hidden = s !== sec);
  $('#curtainTitle').textContent = sec.dataset.title;
  curtain.scrollTop = 0; lastFocus = document.activeElement;
  curtain.classList.add('open'); curtain.setAttribute('aria-hidden', 'false');
  cBackdrop.classList.add('show'); document.body.style.overflow = 'hidden';
  $('#curtainClose').focus();
}
function closeCurtain() {
  curtain.classList.remove('open'); curtain.setAttribute('aria-hidden', 'true');
  cBackdrop.classList.remove('show'); document.body.style.overflow = '';
  if (lastFocus) lastFocus.focus();
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-policy]:not(section)');
  if (a) { e.preventDefault(); openCurtain(a.dataset.policy); }
});
$('#curtainClose').onclick = closeCurtain;
cBackdrop.onclick = closeCurtain;
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCurtain(); });