const acct = { tab: 'Pending', q: '' };
const counts = (list) => list.reduce((m, k) => ((m[k] = (m[k] || 0) + 1), m), {});

routes.dashboard = () => {
  const people = db.users.filter((u) => u.role !== 'admin'), done = db.orders.filter((o) => o.status === 'Completed');
  const best = {};
  done.forEach((o) => o.items.forEach((i) => { const k = `${i.name} (${i.unit})`; best[k] = (best[k] || 0) + i.qty; }));
  const top = Object.entries(best).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const waiting = people.filter((u) => u.status === 'Pending').length;
  const months = monthlySales(db.orders), by = counts(db.orders.map((o) => o.status));
  return {
    html: `${banner('Administrator', 'Dashboard', 'Monitor users, listings, orders and sales.', [['Users', people.length], ['Products', db.products.filter((p) => !p.hidden).length], ['Orders', db.orders.length], ['Sales', peso(done.reduce((s, o) => s + total(o), 0))]])}
    ${waiting ? `<a class="note" href="#accounts"><b>${waiting} account(s) waiting for verification ›</b></a>` : ''}
    <div class="cols">${chartBox('Monthly sales (₱)', 'sales')}${chartBox('Best-selling products', 'best')}
    <div class="box"><h2>Order and fulfillment status</h2>${Object.entries(by).map(([s, n]) => `<div class="line">${pill(s)}<b>${n}</b></div>`).join('')}</div></div>`,
    after() {
      chart('sales', 'line', months.map((m) => m[0]), months.map((m) => m[1]), 'Sales');
      chart('best', 'bar', top.map((t) => t[0]), top.map((t) => t[1]), 'Sold');
    }
  };
};

function accountCards() {
  const q = acct.q.toLowerCase();
  if (acct.tab === 'Reports') return db.reports.map((r, i) => `<div class="box"><div class="line"><b>${esc(user(r.about).name)}</b>${pill(r.done ? 'Resolved' : 'Pending')}</div><p class="post-meta">Reported by ${esc(user(r.by).name)}</p><p>${esc(r.reason)}</p>${r.done ? '' : `<div class="flex gap-2">${btn('Dismiss', 'resolve', i, 'btn-ghost btn-small')}${btn('Suspend user', 'suspend', i, 'btn-ghost btn-warn btn-small')}</div>`}</div>`).join('') || empty('No reports.');
  return db.users.filter((u) => u.role !== 'admin' && (acct.tab === 'Pending' ? u.status === 'Pending' : u.role === acct.tab.toLowerCase().slice(0, -1)) && (u.name + u.brgy).toLowerCase().includes(q)).map((u) => `<div class="box"><div class="line"><div><b>${esc(u.name)}</b><p class="post-meta">${u.role} · Brgy. ${esc(u.brgy)}</p></div>${pill(u.status)}</div><p class="post-meta">${esc(u.email)} · ${esc(u.phone)}<br>ID on file: ${esc(u.idFile || 'not submitted')}</p><div class="flex flex-wrap gap-2">${u.status !== 'Verified' ? btn('Approve', 'verify', u.id + '|Verified', 'btn-primary btn-small') : ''}${btn('Ask correction', 'verify', u.id + '|Needs correction', 'btn-ghost btn-small')}${btn('Reject', 'verify', u.id + '|Rejected', 'btn-ghost btn-warn btn-small')}${u.status !== 'Suspended' ? btn('Suspend', 'verify', u.id + '|Suspended', 'btn-ghost btn-warn btn-small') : ''}</div></div>`).join('') || empty('No accounts here.');
}
routes.accounts = () => ({
  html: `${head('Administrator', 'Accounts')}<div class="field"><label for="who">Search</label><input id="who" type="search" placeholder="Name or barangay" value="${esc(acct.q)}"></div><div class="chips">${['Pending','Farmers','Buyers','Reports'].map((t) => chip(t, 'acctTab', t, acct.tab === t)).join('')}</div><div class="cols" id="people">${accountCards()}</div>`,
  after: () => ($('#who').oninput = (e) => { acct.q = e.target.value; $('#people').innerHTML = accountCards(); })
});
actions.acctTab = (t) => { acct.tab = t; render(); };
actions.verify = (arg) => {
  const [id, status] = arg.split('|'), u = user(id);
  if (status === 'Verified' && !u.idFile) return toast('This user has not submitted an ID yet.');
  u.status = status; save(); render(); toast(`${u.name}: ${status}`);
};
actions.resolve = (i) => { db.reports[i].done = true; save(); render(); };
actions.suspend = (i) => { user(db.reports[i].about).status = 'Suspended'; actions.resolve(i); };

routes.listings = () => ({
  html: `<div class="box narrow">${head('Administrator', 'Product categories')}${db.cats.map((c) => `<div class="line"><span>${esc(c)} · ${db.products.filter((p) => p.cat === c).length}</span><span class="flex gap-2">${btn('Rename', 'renameCat', c, 'btn-ghost btn-small')}${btn('Delete', 'deleteCat', c, 'btn-ghost btn-warn btn-small')}</span></div>`).join('')}<form class="flex gap-2" data-submit="addCat"><div class="field flex-1"><input type="text" name="cat" aria-label="New category" placeholder="New category" maxlength="30"></div><button class="btn btn-primary" type="submit">Add</button></form></div>
  ${head('Monitor', 'Review listings')}<div class="posts-grid">${db.products.map((p) => `<article class="post-card">${thumb(p)}<div class="post-body">${pill(p.hidden ? 'Hidden by admin' : 'Visible')}<h3>${esc(p.name)}</h3><p class="post-price">${peso(p.price)} / ${p.unit}</p><p class="post-meta">${esc(user(p.farmer).name)} · ${p.stock} ${p.unit}</p>${btn(p.hidden ? 'Restore listing' : 'Hide listing', 'hide', p.id, 'btn-ghost btn-small')}</div></article>`).join('')}</div>`
});
actions.hide = (id) => { const p = product(id); p.hidden = !p.hidden; save(); render(); };
const catTaken = (name) => ['all', ...db.cats.map((c) => c.toLowerCase())].includes(name.toLowerCase());
actions.addCat = (_, form) => { const c = values(form).cat; if (!c || catTaken(c)) return toast('Enter a new category name.'); db.cats.push(c); save(); render(); };
actions.renameCat = (c) => modal('Rename category', `<form class="flex flex-col gap-2" data-submit="doRename" data-arg="${esc(c)}">${field('Name', 'cat', c, 'text', 'maxlength="30"')}<button class="btn btn-primary" type="submit">Save</button></form>`);
actions.doRename = (old, form) => {
  const c = values(form).cat;
  if (!c || catTaken(c)) return toast('Enter a different name.');
  db.cats[db.cats.indexOf(old)] = c; db.products.forEach((p) => { if (p.cat === old) p.cat = c; });
  filters.cat = 'All'; save(); closeModal(); render();
};
actions.deleteCat = (c) => {
  if (db.products.some((p) => p.cat === c)) return toast('Move or remove its products first.');
  if (db.cats.length === 1) return toast('Keep at least one category.');
  db.cats = db.cats.filter((x) => x !== c); filters.cat = 'All'; save(); render();
};

routes.reports = () => {
  const done = db.orders.filter((o) => o.status === 'Completed');
  return { html: banner('Administrator', 'Orders and sales', 'Every order and its fulfillment status.', [['Completed sales', peso(done.reduce((s, o) => s + total(o), 0))], ['Completed orders', done.length]]) + orderList(db.orders) };
};
