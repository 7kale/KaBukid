const NAV = {
  buyer: [['shop','Shop'],['orders','My orders'],['profile','Profile']],
  farmer: [['orders','Orders'],['products','My farm'],['sales','Sales'],['profile','Profile']],
  admin: [['dashboard','Dashboard'],['accounts','Accounts'],['listings','Listings'],['reports','Reports']]
};
const ALLOWED = {
  buyer: ['shop','product','orders','order','messages','chat','profile'],
  farmer: ['orders','order','products','edit','sales','messages','chat','profile'],
  admin: ['dashboard','accounts','listings','reports','order']
};
const home = () => NAV[me().role][0][0];
const logo = '<svg class="brand-mark" width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#17803d"/><path d="M16 26V15" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M16 17C16 11.5 12 8.5 7 8.5c0 5.2 3.4 8.5 9 8.5Z" fill="#ffc928"/><path d="M16 14.5c0-4.6 3.3-7.2 8-7.2 0 4.6-3.1 7.2-8 7.2Z" fill="#fff"/></svg>';
const brand = `<a class="brand" href="#" aria-label="KaBukid, home">${logo}<span class="brand-name">Ka<span>Bukid</span></span></a>`;
const icon = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

/* ---------- log in and register (same layout as the original) ---------- */
const authShell = (card) => `<main class="auth-shell"><div class="auth-story">${brand}<p class="eyebrow">Fresh harvest. Real connections.</p><h1>Katuwang ng magsasaka, mula taniman hanggang anihan.</h1><p>Find fresh produce and talk directly with our local farmers.</p><span class="auth-tag">Grow together. Shop local.</span></div><div class="auth-card">${card}</div></main>`;
routes.login = () => ({ html: authShell(`<p class="eyebrow">Your local harvest awaits</p><h2>Welcome back, KaBukid!</h2><p class="auth-desc">Log in to shop and start a conversation.</p>
  <form data-submit="login">${field('Email', 'email', '', 'email', 'autocomplete="username" placeholder="you@example.com"')}${password('Password', 'current-password')}<button class="btn btn-primary btn-wide" type="submit">Log in</button></form>
  <p class="auth-switch">New to KaBukid? <a href="#register">Register</a></p><p class="auth-switch">Try a demo account</p><div class="chips justify-center mt-2">${[['buyer','Buyer'],['ramon','Farmer'],['admin','Admin']].map(([id, l]) => `<button type="button" class="chip" data-do="demo" data-arg="${id}">${l}</button>`).join('')}</div>`) });
function signIn(u) { db.me = u.id; db.cart = db.cartOwner === u.id ? db.cart : []; db.cartOwner = u.id; orderView.tab = 'All'; drawer.open = false; save(); go(home()); }
actions.demo = (id) => { const u = user(id); if (u) signIn(u); };
actions.login = (_, form) => {
  const v = values(form), u = db.users.find((x) => x.email === v.email.toLowerCase() && x.pass === hash(v.password));
  if (!u) return toast('Incorrect email or password. New here? Please register first.');
  signIn(u);
};
actions.logout = () => { db.me = null; drawer.open = false; save(); go('login'); };

routes.register = (role) => {
  if (!['buyer','farmer'].includes(role)) return { html: authShell(`<p class="eyebrow">Join our community</p><h2>Create your account</h2><p class="auth-desc">Choose how you would like to join KaBukid.</p><div class="role-choices"><a class="role-choice" href="#register/buyer"><strong>I am a Buyer</strong><span>Shop fresh produce and message farmers.</span></a><a class="role-choice" href="#register/farmer"><strong>I am a Farmer</strong><span>Post your vegetables, fruits and crops for sale.</span></a></div><p class="auth-switch">Already have an account? <a href="#login">Log in</a></p>`) };
  const farmer = role === 'farmer';
  return { html: authShell(`<p class="eyebrow">${farmer ? 'Farmer' : 'Buyer'} registration</p><h2>Create ${role} account</h2><p class="auth-desc">${farmer ? 'Sell your harvest directly to buyers.' : 'Shop fresh produce straight from local farmers.'}</p>
    <form data-submit="register" data-arg="${role}">${field('Full name', 'name', '', 'text', 'placeholder="Juan Dela Cruz"')}${field('Contact number', 'phone', '', 'tel', 'placeholder="09XX XXX XXXX"')}${field('Email', 'email', '', 'email', 'placeholder="you@example.com"')}${password('Password (at least 8 characters)', 'new-password')}
    ${select('Barangay (Bacnotan)', 'brgy', BARANGAYS, BARANGAYS[0])}${farmer ? field('Farm name (optional)', 'farmName') + field('Farm location (not your home address)', 'location') : ''}
    ${fileField('Valid ID', 'validId')}<p class="auth-demo">We use these details to verify your account and coordinate orders. Your number, email and ID are never shown publicly (RA 10173). This demo keeps only the ID's file name.</p>
    <label class="agree"><input type="checkbox" name="agree"> I agree to this use of my data.</label><button class="btn btn-primary btn-wide" type="submit">Create ${role} account</button></form>
    <p class="auth-switch"><a href="#register">Choose a different role</a> · <a href="#login">Log in</a></p>`) };
};
actions.register = (role, form) => {
  const v = values(form), file = $('[name=validId]', form).files[0], email = v.email.toLowerCase();
  if (!v.name || !v.phone || !/^\S+@\S+\.\S+$/.test(email)) return toast('Enter your name, number and a valid email.');
  if (v.password.length < 8) return toast('Use at least 8 characters for the password.');
  if (db.users.some((u) => u.email === email)) return toast('That email is already registered.');
  if (role === 'farmer' && !v.location) return toast('Enter your farm location.');
  if (!file) return toast('Attach a valid ID.');
  if (!v.agree) return toast('Please agree to the data use first.');
  const u = { id: 'u' + Date.now(), role, name: v.name, phone: v.phone, email, pass: hash(v.password), brgy: v.brgy, status: 'Pending', idFile: file.name, blocked: [] };
  if (role === 'farmer') Object.assign(u, { farmName: v.farmName, location: v.location, fee: 0, mode: 'pickup', pickup: v.location });
  db.users.push(u); signIn(u); toast('Account created. Verification is pending.');
};

/* ---------- messages, block, report ---------- */
const chatKey = (a, b) => [a, b].sort().join(':');
const contacts = () => { const u = me(); return db.users.filter((x) => x.role === (u.role === 'buyer' ? 'farmer' : 'buyer') && (db.chats[chatKey(u.id, x.id)] || (u.role === 'buyer' && x.status === 'Verified'))); };
function chatView(id) {
  const u = me(), list = contacts();
  let x = id ? user(id) : list[0];
  if (x && (x.role === u.role || x.role === 'admin')) x = null;
  if (x && !list.includes(x)) list.push(x);
  if (!x) return { html: empty('No messages yet.') };
  const msgs = db.chats[chatKey(u.id, x.id)] || [], blocked = u.blocked.includes(x.id), theyBlocked = x.blocked.includes(u.id);
  return {
    html: `<div class="box chat-wrap"><div class="chat-top"><div><p class="eyebrow">KaBukid messages</p><h2>${u.role === 'buyer' ? 'From buyer to farmer' : 'From farmer to buyer'}</h2></div></div>
    <p class="chat-demo">Chat here instead of sharing your phone number. In this demo, messages stay in this browser.</p>
    <div class="chat-layout"><aside class="chat-sidebar"><p class="eyebrow">Conversations</p><div id="chatContacts">${list.map((c) => `<button type="button" class="chat-contact" aria-pressed="${c.id === x.id}" data-do="openChat" data-arg="${c.id}">${esc(c.name)}<span>${esc(c.farmName || 'Brgy. ' + c.brgy)}</span></button>`).join('')}</div></aside>
    <div class="chat-main"><div class="chat-person"><strong>${esc(x.name)}</strong><span>${esc(x.farmName || '')} · ${esc(x.status)}</span></div>
    <div class="chat-tools">${btn(blocked ? 'Unblock' : 'Block', 'block', x.id, 'btn-ghost btn-small')}${btn('Report', 'report', x.id, 'btn-ghost btn-warn btn-small')}</div>
    <div class="chat-history" id="history" role="log">${msgs.map((m) => `<div class="chat-bubble ${m.from === u.id ? 'mine' : ''}"><small>${m.from === u.id ? 'You' : esc(x.name)}</small>${esc(m.text)}</div>`).join('')}</div>
    ${blocked || theyBlocked ? '<p class="note">Messaging is blocked in this conversation.</p>' : `${u.role === 'buyer' ? `<div class="chat-quick">${['Is this still available?','How much is delivery?','Can I order in bulk?'].map((q) => `<button type="button" class="chip" data-do="quick" data-arg="${x.id}|${q}">${q}</button>`).join('')}</div>` : ''}<form class="chat-compose" data-submit="send" data-arg="${x.id}"><input type="text" name="text" aria-label="Message" placeholder="Write a message…" maxlength="500" autocomplete="off"><button class="btn btn-primary" type="submit">Send</button></form>`}</div></div></div>`,
    after: () => { const h = $('#history'); h.scrollTop = h.scrollHeight; }
  };
}
routes.messages = () => chatView();
routes.chat = chatView;
actions.openChat = (id) => go('chat/' + id);
function sendMessage(to, text) { (db.chats[chatKey(me().id, to)] ||= []).push({ from: me().id, text }); save(); go('chat/' + to); }
actions.quick = (arg) => sendMessage(...arg.split('|'));
actions.send = (to, form) => { const text = values(form).text; if (text) sendMessage(to, text); };
actions.block = (id) => { const u = me(); u.blocked = u.blocked.includes(id) ? u.blocked.filter((x) => x !== id) : [...u.blocked, id]; save(); render(); };
actions.report = (id) => modal('Report ' + user(id).name, `<form class="flex flex-col gap-2" data-submit="doReport" data-arg="${id}">${field('What happened?', 'reason', '', 'text', 'maxlength="300"')}<button class="btn btn-primary" type="submit">Send report</button></form>`);
actions.doReport = (id, form) => { const reason = values(form).reason; if (!reason) return toast('Describe what happened.'); db.reports.push({ by: me().id, about: id, reason, done: false }); save(); closeModal(); toast('Report sent to the administrator.'); };

/* ---------- profile ---------- */
routes.profile = () => {
  const u = me(), farmer = u.role === 'farmer';
  return {
    html: `<div class="narrow panel">${head(farmer ? 'Farm profile' : 'My profile', esc(u.name))}<form data-submit="saveProfile">
    <div class="line">${u.photo ? `<img src="${u.photo}" alt="Profile picture" class="h-14 w-14 rounded-full object-cover">` : `<span class="avatar">${esc(u.name[0])}</span>`}${pill(u.status)}</div>
    ${farmer ? select('Fulfillment I offer', 'mode', ['both','delivery','pickup'], u.mode) + field('Delivery fee (₱)', 'fee', u.fee, 'number', 'min="0" step="1"') + field('Pickup location', 'pickup', u.pickup) + field('Farm name (optional)', 'farmName', u.farmName) + field('Farm location', 'location', u.location) : field('Delivery address', 'address', u.address)}
    ${field('Full name', 'name', u.name)}${field('Contact number', 'phone', u.phone, 'tel')}${field('Email', 'email', u.email, 'email', 'readonly')}${select('Barangay', 'brgy', BARANGAYS, u.brgy)}${fileField('Profile picture (optional)', 'photo')}
    ${['Rejected','Needs correction'].includes(u.status) ? fileField('Resubmit valid ID', 'validId') : ''}
    <p class="auth-demo">Others see only your name, photo, barangay and verification status.</p><button class="btn btn-primary" type="submit">Save changes</button></form></div>`
  };
};
actions.saveProfile = async (_, form) => {
  const u = me(), v = values(form);
  if (!v.name || !v.phone) return toast('Name and contact number are required.');
  if (u.role === 'farmer' && !(Number(v.fee) >= 0)) return toast('The delivery fee cannot be negative.');
  const file = $('[name=photo]', form).files[0], idFile = $('[name=validId]', form)?.files[0];
  if (file) { try { u.photo = await readPhoto(file); } catch (e) { return toast('That photo could not be read.'); } }
  if (idFile) { u.idFile = idFile.name; u.status = 'Pending'; }
  Object.assign(u, { name: v.name, phone: v.phone, brgy: v.brgy });
  if (u.role === 'farmer') Object.assign(u, { mode: v.mode, fee: Number(v.fee), pickup: v.pickup, farmName: v.farmName, location: v.location });
  else u.address = v.address;
  save(); render(); toast('Profile saved');
};

/* ---------- router ---------- */
function header(u, name) {
  const active = { product: 'shop', order: u.role === 'admin' ? 'reports' : 'orders', edit: 'products' }[name] || name;
  return `<header class="site-header"><div class="wrap header-row">${brand}
    <nav class="main-nav" aria-label="Main">${NAV[u.role].map(([r, l]) => `<a href="#${r}" ${r === active ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
    <div class="header-actions">${u.role !== 'admin' ? link('Messages', 'messages', 'btn-ghost btn-small') : ''}
    <span class="account-label acct-chip"><span class="avatar">${esc(u.name[0].toUpperCase())}</span><span class="acct-text"><strong>${esc(u.name)}</strong><small>${u.role}</small></span></span>
    <button type="button" class="icon-btn" data-do="theme" aria-label="Switch colour theme"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4 A8 8 0 0 1 12 20 Z" fill="currentColor"/></svg></button>
    ${u.role === 'buyer' ? `<button type="button" class="cart-btn" data-do="openCart" aria-label="Open your Sako, ${cartCount()} items">${icon('M9 3H15L14 7C19 9 21.5 14 20.5 18C20 21 17.5 21.5 12 21.5S4 21 3.5 18C2.5 14 5 9 10 7Z')}<span class="cart-label">Sako</span><span class="cart-count">${cartCount()}</span></button>` : ''}
    <button type="button" class="logout-btn" data-do="logout">${icon('M10 4H5v16h5M15 8l4 4-4 4M19 12H9')}<span>Log out</span></button></div></div></header>`;
}
actions.theme = () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark'; render();
};
function render() {
  charts.forEach((c) => c.destroy()); charts = [];
  let [name, arg] = location.hash.slice(1).split('/');
  const u = me();
  if (!u) { if (name !== 'register') name = 'login'; }
  else if (!ALLOWED[u.role].includes(name)) { name = home(); arg = undefined; }
  const y = scrollY, page = routes[name](arg), app = $('#app');
  document.body.classList.toggle('auth-page', !u);
  if (!u) app.innerHTML = page.html;
  else {
    const status = u.status !== 'Verified' ? `<p class="note">Account status: <b>${esc(u.status)}</b></p>` : '';
    app.innerHTML = header(u, name) + (page.bleed ? `<main class="bleed">${status}${page.html}</main>` : `<main class="wrap app-main">${status}${page.html}</main>`)
      + (u.role === 'buyer' && !['chat','messages'].includes(name) ? '<a class="chat-launch btn btn-primary" href="#messages">Chat with a farmer</a>' : '');
  }
  page.after?.(); renderDrawer(); scrollTo({ top: y, behavior: 'instant' });
}

/* Buttons and forms are handled here (no native submit, so it also works in sandboxed previews). */
function submit(form) { actions[form.dataset.submit](form.dataset.arg, form); }
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]');
  if (b) return actions[b.dataset.do](b.dataset.arg);
  const s = e.target.closest('[type=submit]');
  if (s) { e.preventDefault(); submit(s.closest('form')); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeModal(); actions.closeDrawer(); }
  if (e.key === 'Enter' && e.target.matches('form[data-submit] input')) { e.preventDefault(); submit(e.target.form); }
});
document.addEventListener('submit', (e) => e.preventDefault());
window.addEventListener('hashchange', () => { closeModal(); drawer.open = false; render(); scrollTo({ top: 0, behavior: 'instant' }); });
render();
