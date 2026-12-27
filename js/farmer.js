/* Order screens are shared by buyer and farmer; product and farm screens are farmer only. */
const orderView = { tab: 'All' };
function orderCard(o) {
  const other = user(me().role === 'farmer' ? o.buyer : o.farmer);
  return `<a class="box" href="#order/${o.id}"><div class="line"><b>KB-${o.id}</b>${pill(o.status)}</div><p class="post-by">${esc(other.name)}</p><p>${o.items.map((i) => esc(i.name) + ' ' + i.qty + ' ' + i.unit).join(', ')}</p><div class="line"><span class="post-meta">${o.method === 'delivery' ? 'Delivery' : 'Pickup'} · ${orderDate(o)}</span><span class="post-price">${peso(total(o))}</span></div></a>`;
}
function orderList(mine) {
  const tabs = ['All','Active','Completed','Closed'];
  const match = (o) => ({ All: true, Active: ACTIVE.includes(o.status), Completed: o.status === 'Completed', Closed: ['Rejected','Cancelled'].includes(o.status) }[orderView.tab]);
  return `<div class="chips">${tabs.map((t) => chip(t, 'tab', t, orderView.tab === t)).join('')}</div><div class="cols">${mine.filter(match).reverse().map(orderCard).join('') || empty('No orders here yet.')}</div>`;
}
actions.tab = (t) => { orderView.tab = t; render(); };
routes.orders = () => {
  const u = me(), farmer = u.role === 'farmer', mine = db.orders.filter((o) => o[farmer ? 'farmer' : 'buyer'] === u.id);
  const top = farmer
    ? banner('Farmer dashboard', 'Hello, ' + u.name, 'Accept new orders and keep buyers updated.', [['New orders', mine.filter((o) => o.status === 'Pending').length], ['Active', mine.filter((o) => ACTIVE.includes(o.status)).length], ['Total sales', peso(mine.filter((o) => o.status === 'Completed').reduce((s, o) => s + total(o), 0))]])
    : head('Your orders', 'My orders');
  return { html: top + orderList(mine) };
};

routes.order = (id) => {
  const u = me(), o = db.orders.find((x) => x.id === Number(id));
  if (!o || (u.role !== 'admin' && o.buyer !== u.id && o.farmer !== u.id)) return { title: 'Order', html: empty('Order not found.') };
  const buyer = user(o.buyer), farmer = user(o.farmer), active = ACTIVE.includes(o.status);
  const ready = o.method === 'delivery' ? 'Out for Delivery' : 'Ready for Pickup';
  const flow = ['Pending','Confirmed','Preparing', ready, 'Completed'], at = flow.indexOf(o.status);
  let act = '';
  if (u.id === o.farmer) {
    if (o.status === 'Pending') act = btn('Accept order', 'accept', o.id) + btn('Reject order', 'reject', o.id, 'btn-ghost btn-warn');
    else if (o.status === 'Confirmed') act = btn('Start preparing', 'advance', o.id);
    else if (o.status === 'Preparing') act = btn('Mark ' + ready, 'advance', o.id);
    else if (o.status === ready) act = '<p class="note">Waiting for the buyer to confirm receipt.</p>';
  }
  if (u.id === o.buyer) {
    if (o.status === 'Pending') act = btn('Cancel order', 'cancel', o.id, 'btn-ghost btn-warn');
    if (o.status === ready) act = btn('I received my order', 'receive', o.id);
  }
  return {
    html: `<div class="narrow flex flex-col gap-4">${link('‹ Back', u.role === 'admin' ? 'reports' : 'orders', 'btn-ghost btn-small self-start')}${head('Order', 'KB-' + o.id)}<div class="line">${pill(o.status)}<span class="post-meta">${o.method === 'delivery' ? 'Farmer delivery' : 'Buyer pickup'} · ${orderDate(o)}</span></div>
    ${at >= 0 ? `<ol class="box">${flow.map((s, i) => `<li class="flex items-center gap-3"><span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-solid border-[var(--green)] text-xs ${i <= at ? 'bg-[var(--green)] text-[var(--green-ink)]' : ''}">${i <= at ? '✓' : ''}</span><span class="${i === at ? 'font-bold' : 'post-meta'}">${s}</span></li>`).join('')}</ol>` : `<p class="note">${o.status === 'Rejected' ? "Farmer's reason: " + esc(o.reason) : 'This order was cancelled by the buyer.'}</p>`}
    <div class="box"><h3>${u.id === o.farmer ? esc(buyer.name) : esc(farmer.farmName || farmer.name)}</h3>
    ${active || u.role === 'admin' ? `<div class="line"><span>Contact</span><b>${esc(u.id === o.farmer ? buyer.phone : farmer.phone)}</b></div>` : ''}
    ${o.method === 'delivery' ? ((u.id === o.farmer && active) || u.id === o.buyer || u.role === 'admin' ? `<div class="line"><span>Deliver to</span><b class="text-right">${esc(o.address)}</b></div>` : '') : `<div class="line"><span>Pickup at</span><b class="text-right">${esc(farmer.pickup)}</b></div>`}
    ${o.note ? `<p class="post-meta">Note: ${esc(o.note)}</p>` : ''}</div>
    <div class="box"><h3>Items</h3>${o.items.map((i) => `<div class="line"><span>${esc(i.name)} ${i.qty} ${i.unit} × ${peso(i.price)}</span><span>${peso(i.qty * i.price)}</span></div>`).join('')}<div class="line"><span>Delivery fee</span><span>${peso(o.fee)}</span></div><div class="line totals-grand"><span>Total</span><span>${peso(total(o))}</span></div></div>
    ${u.role !== 'admin' ? link('Message ' + (u.id === o.farmer ? 'buyer' : 'farmer'), 'chat/' + (u.id === o.farmer ? o.buyer : o.farmer), 'btn-ghost') : ''}${act}
    <p class="form-note text-center">The farmer updates the status. There is no GPS tracking.</p></div>`
  };
};
const ord = (id) => db.orders.find((x) => x.id === Number(id));
function setStatus(o, status, from) {
  if (!o || !from.includes(o.status)) return;
  o.status = status; save(); closeModal(); render(); toast(`Order KB-${o.id}: ${status}`);
}
actions.accept = (id) => {
  const o = ord(id);
  if (o.items.some((i) => !product(i.pid) || product(i.pid).stock < i.qty)) return toast('Not enough stock to accept this order.');
  o.items.forEach((i) => (product(i.pid).stock -= i.qty));
  setStatus(o, 'Confirmed', ['Pending']);
};
actions.advance = (id) => { const o = ord(id); setStatus(o, o.status === 'Confirmed' ? 'Preparing' : o.method === 'delivery' ? 'Out for Delivery' : 'Ready for Pickup', ['Confirmed','Preparing']); };
actions.receive = (id) => setStatus(ord(id), 'Completed', ['Out for Delivery','Ready for Pickup']);
actions.cancel = (id) => setStatus(ord(id), 'Cancelled', ['Pending']);
actions.reject = (id) => modal('Reject order', `<form class="flex flex-col gap-2" data-submit="doReject" data-arg="${id}">${field('Reason for the buyer', 'reason', '', 'text', 'placeholder="Out of stock"')}<button class="btn btn-primary" type="submit">Reject order</button></form>`);
actions.doReject = (id, form) => {
  const reason = values(form).reason;
  if (!reason) return toast('Give the buyer a reason.');
  ord(id).reason = reason; setStatus(ord(id), 'Rejected', ['Pending']);
};

function productForm(p, id) {
  return `<form data-submit="saveProduct" data-arg="${esc(id)}">${field('Product name', 'name', p.name, 'text', 'maxlength="60" placeholder="e.g. Talong"')}${select('Category', 'cat', db.cats, p.cat)}
    <div class="row2">${field('Price (₱)', 'price', p.price, 'number', 'min="1" step="0.01" placeholder="40"')}${select('Per', 'unit', UNITS, p.unit)}</div>
    ${field('Quantity available', 'stock', p.stock, 'number', 'min="0" step="1" placeholder="25"')}${field('Description (optional)', 'desc', p.desc, 'text', 'maxlength="300" placeholder="Harvested this morning"')}${fileField('Photo (optional)', 'photo')}
    <button class="btn btn-primary" type="submit">${id === 'new' ? 'Post to my farm' : 'Save changes'}</button></form>`;
}
const blankProduct = () => ({ cat: db.cats[0], unit: 'kg' });
routes.products = () => {
  const u = me(), mine = db.products.filter((p) => p.farmer === u.id);
  const state = (p) => (p.hidden ? 'Hidden by admin' : p.stock === 0 ? 'Sold out' : p.stock <= 10 ? 'Low stock' : 'Listed');
  return { html: `${banner('My farm', u.farmName || u.name, 'Post your harvest and manage your listings.', [['My posts', mine.length], ['In stock', mine.filter((p) => p.stock > 0).length]])}
    ${u.status !== 'Verified' ? '<p class="note">Buyers will see your products after an administrator verifies your account.</p>' : ''}
    <div class="farmer-grid"><div class="panel">${head('New listing', 'Post your harvest')}${productForm(blankProduct(), 'new')}</div>
    <div class="flex flex-col gap-4">${head('Listings', `My posts <span class="post-meta">(${mine.length})</span>`)}<div class="posts-grid">${mine.map((p) => `<article class="post-card">${thumb(p)}<div class="post-body">${pill(state(p))}<h3>${esc(p.name)}</h3><p class="post-price">${peso(p.price)} / ${p.unit}</p><p class="post-meta">${p.stock} ${p.unit} available · ${esc(p.cat)}</p><div class="flex flex-wrap gap-2">${link('Edit', 'edit/' + p.id, 'btn-ghost btn-small')}${btn('Remove', 'askDelete', p.id, 'btn-ghost btn-warn btn-small')}</div></div></article>`).join('') || empty('You have no posts yet.')}</div></div></div>` };
};
actions.askDelete = (id) => modal('Remove this listing?', `<p>${esc(product(id).name)} will no longer appear in the shop. Past orders are kept.</p>${btn('Remove listing', 'doDelete', id)}`);
actions.doDelete = (id) => { db.products = db.products.filter((p) => p.id !== id); db.cart = db.cart.filter((c) => c.pid !== id); save(); closeModal(); render(); };

routes.edit = (id) => {
  const p = db.products.find((x) => x.id === id && x.farmer === me().id);
  if (!p) return { html: empty('Product not found.', link('Back to my farm', 'products')) };
  return { html: `<div class="narrow flex flex-col gap-4">${link('‹ Back to my farm', 'products', 'btn-ghost btn-small self-start')}<div class="panel">${head('Listing', 'Edit ' + esc(p.name))}${productForm(p, id)}</div></div>` };
};
actions.saveProduct = async (id, form) => {
  const v = values(form), price = Number(v.price), stock = Number(v.stock);
  if (!v.name || !(price > 0) || v.stock === '' || !Number.isInteger(stock) || stock < 0) return toast('Enter a name, a price above 0 and a whole-number stock.');
  let p = db.products.find((x) => x.id === id && x.farmer === me().id);
  const file = $('[name=photo]', form).files[0];
  let img = p ? p.img : '';
  if (file) { try { img = await readPhoto(file); } catch (e) { return toast('That photo could not be read.'); } }
  if (!p) db.products.push((p = { id: 'p' + Date.now(), farmer: me().id, hidden: false }));
  Object.assign(p, { name: v.name, cat: v.cat, price, unit: v.unit, stock, desc: v.desc, img });
  save(); go('products'); toast('Listing saved');
};

routes.sales = () => {
  const mine = db.orders.filter((o) => o.farmer === me().id && o.status === 'Completed');
  const months = monthlySales(mine);
  return { html: `${banner('Records', 'Sales history', 'Completed orders only.', [['Total sales', peso(mine.reduce((s, o) => s + total(o), 0))], ['Orders', mine.length]])}${chartBox('Monthly sales (₱)', 'mySales')}${head('Records', 'Order records')}<div class="cols">${[...mine].reverse().map(orderCard).join('') || empty('No completed orders yet.')}</div>`, after: () => chart('mySales', 'bar', months.map((m) => m[0]), months.map((m) => m[1]), 'Sales') };
};
