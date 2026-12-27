const filters = { q: '', cat: 'All', sort: 'Featured' };
const drawer = { open: false, view: 'cart', farm: null, done: '' };
const sellable = (p) => !p.hidden && p.stock > 0 && user(p.farmer).status === 'Verified';
const inCart = (id) => db.cart.find((c) => c.pid === id);
const amount = (p) => (p.unit === '100g' ? `${p.stock} × 100g` : `${p.stock} ${p.unit}`);
const art = (p) => (p.img ? `<img class="photo" src="${esc(p.img)}" alt="${esc(p.name)}">` : '<div class="noimg">No photo</div>');

function stepper(p) {
  const q = inCart(p.id)?.qty || 0;
  return `<div class="stepper" role="group" aria-label="${esc(p.name)} quantity"><button type="button" data-do="dec" data-arg="${p.id}" aria-label="Remove one">−</button><output>${q}</output><button type="button" data-do="inc" data-arg="${p.id}" aria-label="Add one" ${q >= p.stock ? 'disabled' : ''}>+</button></div>`;
}
const addControl = (p) => (inCart(p.id) ? stepper(p) : btn('Add to Sako', 'inc', p.id, 'btn-primary btn-small'));

function productCards() {
  const q = filters.q.toLowerCase();
  const list = db.products.filter((p) => sellable(p) && (filters.cat === 'All' || p.cat === filters.cat) && (p.name + ' ' + user(p.farmer).name).toLowerCase().includes(q));
  const by = { 'Name, A to Z': (a, b) => a.name.localeCompare(b.name), 'Price, low to high': (a, b) => a.price - b.price, 'Price, high to low': (a, b) => b.price - a.price }[filters.sort];
  if (by) list.sort(by);
  if (!list.length) return { n: 0, html: '' };
  return { n: list.length, html: list.map((p) => `<article class="card"><a class="card-art" href="#product/${p.id}" aria-label="${esc(p.name)} details">${art(p)}<div class="badges">${p.stock <= 10 ? '<span class="badge badge-warn">Low stock</span>' : ''}</div></a>
    <div class="card-body"><h3><a href="#product/${p.id}">${esc(p.name)}</a></h3><a class="link-btn farmer-link" href="#chat/${p.farmer}">Message ${esc(user(p.farmer).name)} ↗</a>
    <p class="avail">Available: <strong>${amount(p)}</strong></p><div class="card-foot"><p class="price"><strong>${peso(p.price)}</strong><span>/ ${p.unit}</span></p><div class="card-actions">${addControl(p)}</div></div></div></article>`).join('') };
}
function paintGrid() {
  const { n, html } = productCards();
  $('#grid').innerHTML = html;
  $('#resultCount').textContent = n ? `${n} product${n === 1 ? '' : 's'}` : 'Nothing matches that. Try a different word or category.';
}

routes.shop = () => {
  const tag = db.products.filter(sellable).slice(0, 6);
  return {
    bleed: true,
    html: `<section class="hero"><div class="wrap hero-grid"><div class="hero-copy"><p class="eyebrow">Local farm · Bacnotan, La Union</p><h1>Katuwang ng Magsasaka, Mula Taniman Hanggang <mark>Anihan.</mark></h1>
    <p class="hero-lede">Fresh vegetables, fruits and crops straight from local farmers. Message them directly and fill your Sako.</p>
    <ul class="hero-perks"><li>Direct from the farm</li><li>Farmer delivery or pickup</li><li>Chat with farmers</li></ul>
    <div class="hero-cta">${btn('Shop the harvest', 'jump', 'shop', 'btn-accent')}${btn('How it works', 'jump', 'how', 'btn-ghost')}</div></div>
    <aside class="harvest-tag" aria-label="Available now"><div class="tag-head"><h2 class="tag-title">Available now</h2><p class="tag-date">${new Date().toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' })}</p></div>
    <ul class="tag-list">${tag.map((p) => `<li><span>${esc(p.name)}</span><span class="leader"></span><span class="qty">${amount(p)}</span></li>`).join('')}</ul><p class="tag-foot">From verified local farmers</p></aside></div></section>
    <section class="shop" id="shop"><div class="wrap"><div class="section-head"><p class="eyebrow">The shop</p><h2>Fresh from our local farm</h2></div>
    <div class="toolbar"><div class="field"><label for="search">Search</label><input id="search" type="search" placeholder="Talong, bigas, avocado..." value="${esc(filters.q)}" autocomplete="off"></div>${select('Sort by', 'sort', ['Featured','Name, A to Z','Price, low to high','Price, high to low'], filters.sort, 'data-sort')}</div>
    <div class="filter-row"><div class="chips" role="group" aria-label="Category">${['All', ...db.cats].map((c) => chip(c, 'cat', c, filters.cat === c)).join('')}</div></div>
    <p class="result-count" id="resultCount" role="status"></p><div class="grid" id="grid"></div></div></section>
    <section class="how" id="how"><div class="wrap"><div class="section-head"><p class="eyebrow">How it works</p><h2>From the farm to your kitchen</h2></div><ol class="steps">
    <li><span class="step-no">1</span><h3>Fill your Sako</h3><p>Choose your produce, then pick farmer delivery or buyer pickup. You see the delivery fee before you order.</p></li>
    <li><span class="step-no">2</span><h3>The farmer prepares it</h3><p>The farmer accepts your order and updates its status as it is prepared.</p></li>
    <li><span class="step-no">3</span><h3>Receive and confirm</h3><p>Collect your order or have it delivered, then confirm receipt. Pay the farmer directly.</p></li></ol></div></section>
    <section class="contact" id="contact"><div class="wrap contact-grid"><div><p class="eyebrow">Contact</p><h2>Message us</h2><p>Questions about an order or bulk quantities? Write to us.</p><p class="contact-lines"><span>klrcaluscusin@gmail.com</span><span>09567042826</span><span>Open daily, 6 am to 5 pm</span></p></div>
    <form class="contact-form" data-submit="contact">${field('Your name', 'name')}${field('Email', 'email', '', 'email')}<div class="field"><label for="cMsg">Message</label><textarea id="cMsg" name="message" rows="4"></textarea></div><button class="btn btn-primary" type="submit">Send message</button></form></div></section>
    <footer class="site-footer"><div class="wrap footer-row"><p class="footer-brand">KaBukid</p><p class="footer-small">Sample storefront. Product details and prices are samples.</p></div></footer>`,
    after() {
      paintGrid();
      $('#search').oninput = (e) => { filters.q = e.target.value; paintGrid(); };
      $('[data-sort]').onchange = (e) => { filters.sort = e.target.value; paintGrid(); };
    }
  };
};
actions.cat = (c) => { filters.cat = c; render(); };
actions.jump = (id) => document.getElementById(id).scrollIntoView();
actions.contact = () => toast('This demo cannot send messages yet. Email us instead.');

routes.product = (id) => {
  const p = product(id);
  if (!p || !sellable(p)) return { html: empty('This product is no longer available.', link('Back to shop', 'shop')) };
  const f = user(p.farmer);
  const similar = db.products.filter((x) => x.name === p.name && sellable(x)).sort((a, b) => a.price - b.price);
  const how = { both: `Delivery (${peso(f.fee)}) or buyer pickup`, delivery: `Delivery only (${peso(f.fee)})`, pickup: 'Buyer pickup only' }[f.mode];
  return {
    html: `${link('‹ Back to shop', 'shop', 'btn-ghost btn-small self-start')}<div class="cols"><article class="card"><div class="card-art">${art(p)}</div><div class="card-body"><p class="eyebrow">${esc(p.cat)}</p><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p><p class="avail">Available: <strong>${amount(p)}</strong></p><div class="card-foot"><p class="price"><strong>${peso(p.price)}</strong><span>/ ${p.unit}</span></p>${addControl(p)}</div></div></article>
    <div class="flex flex-col gap-4"><div class="box">${head('Farmer', esc(f.name))}<p>${esc(f.farmName || 'Farm')} · Brgy. ${esc(f.brgy)}</p><div>${pill(f.status)}</div><p class="post-meta">${how}</p><div class="flex flex-wrap gap-2">${link('Message farmer', 'chat/' + f.id)}${btn('Report', 'report', f.id, 'btn-ghost btn-warn')}</div></div>
    ${similar.length > 1 ? `<div class="box"><h3>Compare ${esc(p.name)} prices</h3>${similar.map((x) => `<a class="line min-h-[44px]" href="#product/${x.id}"><span>${esc(user(x.farmer).name)} ${x.id === p.id ? pill('This one') : ''}</span><b class="post-price">${peso(x.price)}/${x.unit}</b></a>`).join('')}</div>` : ''}</div></div>`
  };
};

/* ---------- Sako drawer ---------- */
function setQty(id, qty) {
  const p = product(id);
  qty = Math.max(0, Math.min(p.stock, qty));
  db.cart = db.cart.filter((c) => c.pid !== id || qty > 0);
  const c = inCart(id);
  if (c) c.qty = qty; else if (qty) db.cart.push({ pid: id, qty });
  save(); render();
}
actions.inc = (id) => setQty(id, (inCart(id)?.qty || 0) + 1);
actions.dec = (id) => setQty(id, (inCart(id)?.qty || 0) - 1);
actions.remove = (id) => setQty(id, 0);
const cartOf = (fid) => db.cart.map((c) => ({ ...c, p: product(c.pid) })).filter((c) => c.p && c.p.farmer === fid);
const sumOf = (items) => items.reduce((s, c) => s + c.qty * c.p.price, 0);
const cartCount = () => db.cart.reduce((s, c) => s + c.qty, 0);
const totals = (sub, fee) => `<dl class="totals"><div><dt>Subtotal</dt><dd>${peso(sub)}</dd></div><div><dt>Delivery fee (set by farmer)</dt><dd id="fee">${peso(fee)}</dd></div><div class="totals-grand"><dt>Total</dt><dd id="total">${peso(sub + fee)}</dd></div></dl>`;

function renderDrawer() {
  const el = $('#drawer'), u = me();
  const open = drawer.open && u?.role === 'buyer';
  el.classList.toggle('open', open); $('#overlay').classList.toggle('open', open);
  document.body.classList.toggle('no-scroll', open); el.inert = !open;
  if (!open) return;
  if (drawer.view === 'checkout' && !cartOf(drawer.farm).length) drawer.view = 'cart';
  const top = (t) => `<div class="drawer-head"><h2>${t}</h2><button type="button" class="icon-btn" data-do="closeDrawer" aria-label="Close Sako">✕</button></div>`;
  if (drawer.view === 'done') {
    el.innerHTML = top('Thank you') + `<div class="drawer-body"><div class="done"><h3>Order sent</h3><p>${esc(drawer.done)}</p><p class="form-note">Waiting for the farmer to accept. No payment is collected online.</p>${btn('Track my order', 'track')}</div></div>`;
  } else if (drawer.view === 'checkout') {
    const f = user(drawer.farm), sub = sumOf(cartOf(f.id));
    const radio = (val, label, on) => `<label class="radio"><input type="radio" name="method" value="${val}" ${on ? 'checked' : ''}> ${label}</label>`;
    el.innerHTML = top('Checkout') + `<div class="drawer-body"><form data-submit="order" data-arg="${f.id}" id="checkout"><p class="drawer-lede">How will you get it?</p>
      ${f.mode !== 'pickup' ? radio('delivery', `Farmer delivery · ${peso(f.fee)}`, true) : ''}${f.mode !== 'delivery' ? radio('pickup', 'Buyer pickup · no fee', f.mode === 'pickup') : ''}
      <div id="forDelivery">${field('Delivery address', 'address', u.address || '', 'text', 'placeholder="House no., street, barangay"')}<p class="form-note">Shared only with the farmer handling this order.</p></div>
      <p id="forPickup" class="note">Pickup point: ${esc(f.pickup)}</p>${field('Contact number', 'phone', u.phone, 'tel')}${field('Notes for the farmer (optional)', 'note')}
      <p class="form-note">Arrange payment directly with the farmer.</p></form></div>
      <div class="drawer-foot">${totals(sub, 0)}<div class="foot-actions">${btn('Back', 'backCart', '', 'btn-ghost')}<button class="btn btn-primary btn-wide" type="button" data-do="placeOrder">Place order</button></div></div>`;
    const paint = () => {
      const d = $('[name=method]:checked', el).value === 'delivery', fee = d ? f.fee : 0;
      $('#forDelivery').hidden = !d; $('#forPickup').hidden = d;
      $('#fee').textContent = peso(fee); $('#total').textContent = peso(sub + fee);
    };
    el.querySelectorAll('[name=method]').forEach((r) => (r.onchange = paint)); paint();
  } else {
    const farms = [...new Set(db.cart.map((c) => product(c.pid)?.farmer).filter(Boolean))];
    el.innerHTML = top('Your Sako') + `<div class="drawer-body">${farms.length ? '<p class="form-note">Each farmer sets their own delivery fee, so every farm is a separate order.</p>' : '<p class="drawer-empty">Your Sako is empty. Add something fresh from the shop.</p>'}${farms.map((fid) => `<p class="cart-farm">${esc(user(fid).farmName || user(fid).name)}</p><ul class="cart-list">${cartOf(fid).map((c) => `<li class="cart-item"><div class="cart-thumb">${art(c.p)}</div><div><p class="cart-name">${esc(c.p.name)}</p><p class="cart-unit">${peso(c.p.price)} / ${c.p.unit}</p></div><p class="cart-line">${peso(c.qty * c.p.price)}</p><div class="cart-controls">${stepper(c.p)}<button type="button" class="link-btn" data-do="remove" data-arg="${c.pid}">Remove</button></div></li>`).join('')}</ul><div class="line my-3"><b>Subtotal ${peso(sumOf(cartOf(fid)))}</b>${btn('Checkout', 'checkout', fid, 'btn-primary btn-small')}</div>`).join('')}</div>`;
  }
}
actions.openCart = () => { drawer.open = true; drawer.view = 'cart'; renderDrawer(); $('#drawer button').focus(); };
actions.closeDrawer = () => { drawer.open = false; renderDrawer(); };
actions.checkout = (fid) => { drawer.view = 'checkout'; drawer.farm = fid; renderDrawer(); };
actions.backCart = () => { drawer.view = 'cart'; renderDrawer(); };
actions.placeOrder = () => actions.order(drawer.farm, $('#checkout'));
actions.track = () => { drawer.open = false; go('orders'); };
actions.order = (fid, form) => {
  const v = values(form), f = user(fid), u = me(), items = cartOf(fid);
  const method = $('[name=method]:checked', form).value;
  if (u.status === 'Suspended') return toast('Your account is suspended.');
  if (method === 'delivery' && !v.address) return toast('Enter your delivery address.');
  if (!v.phone) return toast('Enter a contact number.');
  const short = items.find((c) => c.qty > c.p.stock || !sellable(c.p));
  if (short) return toast(`${short.p.name} no longer has enough stock. Update your Sako.`);
  u.phone = v.phone; if (method === 'delivery') u.address = v.address;
  const o = { id: db.next++, buyer: u.id, farmer: fid, items: items.map((c) => ({ pid: c.pid, name: c.p.name, unit: c.p.unit, price: c.p.price, qty: c.qty })), method, fee: method === 'delivery' ? f.fee : 0, address: method === 'delivery' ? v.address : '', note: v.note, reason: '', status: 'Pending', date: new Date().toISOString() };
  db.orders.push(o);
  db.cart = db.cart.filter((c) => !items.some((i) => i.pid === c.pid));
  drawer.view = 'done'; drawer.done = `Order KB-${o.id} for ${peso(total(o))} was sent to ${f.name}.`;
  save(); render();
};
