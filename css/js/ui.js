const routes = {}, actions = {};
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const peso = (n) => '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const me = () => db.users.find((u) => u.id === db.me);
const user = (id) => db.users.find((u) => u.id === id);
const product = (id) => db.products.find((p) => p.id === id);
const subtotal = (o) => o.items.reduce((s, i) => s + i.price * i.qty, 0);
const total = (o) => subtotal(o) + o.fee;
const ACTIVE = ['Pending','Confirmed','Preparing','Ready for Pickup','Out for Delivery'];
const TONE = { Pending:'warn', 'Needs correction':'warn', 'Low stock':'warn', Rejected:'bad', Suspended:'bad', 'Hidden by admin':'bad' };
const pill = (s) => `<span class="post-tag ${TONE[s] || ''}">${esc(s)}</span>`;
const go = (hash) => { if (location.hash === '#' + hash) render(); else location.hash = hash; };
const btn = (label, action, arg = '', cls = 'btn-primary') => `<button type="button" class="btn ${cls}" data-do="${action}" data-arg="${esc(arg)}">${label}</button>`;
const link = (label, to, cls = 'btn-primary') => `<a class="btn ${cls}" href="#${to}">${label}</a>`;
const chip = (label, action, arg, on) => `<button type="button" class="chip" aria-pressed="${on}" data-do="${action}" data-arg="${esc(arg)}">${esc(label)}</button>`;
let uid = 0;
const wrapField = (label, id, control) => `<div class="field"><label for="${id}">${label}</label>${control}</div>`;
const field = (label, name, value = '', type = 'text', attrs = '') => { const id = 'f' + ++uid; return wrapField(label, id, `<input id="${id}" name="${name}" type="${type}" value="${esc(value)}" ${attrs}>`); };
const password = (label, auto) => { const id = 'f' + ++uid; return wrapField(label, id, `<div class="password-wrap"><input id="${id}" name="password" type="password" autocomplete="${auto}"><button type="button" class="link-btn" data-do="peek" data-arg="${id}">Show</button></div>`); };
const fileField = (label, name) => { const id = 'f' + ++uid; return wrapField(label, id, `<input id="${id}" name="${name}" type="file" accept="image/jpeg,image/png,image/webp">`); };
const select = (label, name, opts, value, attrs = '') => { const id = 'f' + ++uid; return wrapField(label, id, `<select id="${id}" name="${name}" ${attrs}>${opts.map((o) => `<option ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`); };
const empty = (text, extra = '') => `<div class="empty"><p>${text}</p>${extra}</div>`;
const banner = (eyebrow, title, sub, stats = []) => `<div class="farm-banner"><div><p class="eyebrow">${eyebrow}</p><h1>${esc(title)}</h1><p class="farm-sub">${sub}</p></div>${stats.length ? `<dl class="farm-stats">${stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}</div>`;
const head = (eyebrow, title) => `<div><p class="eyebrow">${eyebrow}</p><h2>${title}</h2></div>`;
const thumb = (p) => p && p.img ? `<img src="${esc(p.img)}" alt="${esc(p.name)}">` : '<div class="noimg">No photo</div>';
const values = (form) => Object.fromEntries([...form.querySelectorAll('[name]')].map((e) => [e.name, e.type === 'checkbox' ? e.checked : e.value.trim()]));

let toastTimer;
function toast(text) {
  const t = $('#toast'); t.textContent = text; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
function modal(title, body) {
  const m = $('#modal');
  m.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${esc(title)}" class="box"><div class="line"><h2>${esc(title)}</h2>${btn('Close', 'close', '', 'btn-ghost btn-small')}</div>${body}</div>`;
  m.hidden = false;
}
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
actions.close = closeModal;
actions.peek = (id) => { const i = document.getElementById(id); i.type = i.type === 'password' ? 'text' : 'password'; };

/* Read an uploaded photo and shrink it so it fits in browser storage. */
function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, 640 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = img.width * k; c.height = img.height * k;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = () => reject(new Error('bad image'));
    img.src = url;
  });
}

let charts = [];
function chart(id, type, labels, data, label) {
  const el = document.getElementById(id);
  if (!el || !window.Chart) return;
  const v = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const axis = () => ({ ticks: { color: v('--muted') }, grid: { color: v('--line') } });
  charts.push(new Chart(el, { type, data: { labels, datasets: [{ label, data, backgroundColor: v('--green'), borderColor: v('--green'), borderRadius: 8 }] }, options: { maintainAspectRatio: false, animation: false, plugins: { legend: { display: false } }, scales: { x: axis(), y: { ...axis(), beginAtZero: true } } } }));
}
const chartBox = (title, id) => `<div class="box"><h2>${title}</h2><div class="chart"><canvas id="${id}" role="img" aria-label="${title}"></canvas></div></div>`;
function monthlySales(orders) {
  const out = [];
  for (let i = 3; i >= 0; i--) {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
    const key = d.toISOString().slice(0, 7);
    out.push([d.toLocaleString('en', { month: 'short' }), orders.filter((o) => o.status === 'Completed' && o.date.startsWith(key)).reduce((s, o) => s + total(o), 0)]);
  }
  return out;
}
const orderDate = (o) => new Date(o.date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
