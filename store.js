/* Sample data + browser storage. Replace this file with Laravel/Supabase calls later. */
const KEY = 'kabukid-web-v1';
const BARANGAYS = ['Poblacion','Baroro','Cabaroan','Nagsaraboan','Sapilang'];
const UNITS = ['kg','bundle','sack','piece','100g'];
let memory = null;

function hash(s) { // demo only; Laravel's Hash::make replaces this
  let h = 5381;
  for (const c of 'kb:' + s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return h.toString(36);
}
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString(); };

function seed() {
  const u = (id, role, name, brgy, extra = {}) => ({ id, role, name, brgy, email: id + '@demo.ph', pass: hash('kabukid123'), phone: '09XX XXX XXXX', status: 'Verified', idFile: 'sample-id.jpg', blocked: [], ...extra });
  const farm = (farmName, location, fee, mode = 'both') => ({ farmName, location, fee, mode, pickup: 'Farm gate, ' + location });
  const users = [
    u('admin', 'admin', 'Admin', 'Poblacion'),
    u('buyer', 'buyer', 'Juan Dela Cruz', 'Poblacion', { address: '' }),
    u('ramon', 'farmer', 'Mang Ramon', 'Baroro', farm('Ramon Family Farm', 'Brgy. Baroro', 50)),
    u('rosa', 'farmer', 'Aling Rosa', 'Cabaroan', farm('Rosa Fruit Orchard', 'Brgy. Cabaroan', 0, 'pickup')),
    u('ben', 'farmer', 'Mang Ben', 'Sapilang', farm('Ben Harvest Farm', 'Brgy. Sapilang', 60)),
    u('pedro', 'farmer', 'Pedro (sample)', 'Nagsaraboan', { ...farm('', 'Brgy. Nagsaraboan', 40), status: 'Pending' })
  ];
  const p = (id, farmer, name, cat, price, unit, stock, img, desc) => ({ id, farmer, name, cat, price, unit, stock, img: img && `assets/${img}.jpeg`, desc, hidden: false });
  const products = [
    p('p1','ramon','Talong','Vegetables',40,'kg',25,'talong','Long purple eggplant, harvested this morning.'),
    p('p2','ramon','Sitaw','Vegetables',50,'bundle',50,'sitaw','Fresh string beans.'),
    p('p3','ramon','Kangkong','Vegetables',30,'kg',10,'kangkong','Leafy and crisp.'),
    p('p4','ben','Talong','Vegetables',45,'kg',18,'talong','Picked to order.'),
    p('p5','ben','Carrots','Vegetables',100,'kg',50,'carrots','Sweet carrots.'),
    p('p6','rosa','Avocado','Fruits',50,'kg',20,'avocado','Ripens in two to three days.'),
    p('p7','rosa','Dragon Fruit','Fruits',150,'kg',30,'dragonfruit','Red dragon fruit.'),
    p('p8','rosa','Grapes','Fruits',200,'kg',20,'grapes','Sweet table grapes.'),
    p('p9','ben','Bigas 5kg','Crops and grains',220,'sack',50,'bigas','Well-milled rice.'),
    p('p10','ben','Munggo','Crops and grains',15,'100g',100,'munggo','Dried mung beans.'),
    p('p11','ben','Corn','Crops and grains',35,'kg',40,'corn','Yellow corn.'),
    p('p12','ramon','Black Beans','Crops and grains',15,'100g',100,'blackbeans','Dried black beans.')
  ];
  const o = (id, farmer, pid, qty, method, status, ago) => {
    const pr = products.find((x) => x.id === pid), f = users.find((x) => x.id === farmer);
    return { id, buyer: 'buyer', farmer, items: [{ pid, name: pr.name, unit: pr.unit, price: pr.price, qty }], method, fee: method === 'delivery' ? f.fee : 0, address: method === 'delivery' ? 'Sample address, Brgy. Poblacion' : '', note: '', reason: '', status, date: daysAgo(ago) };
  };
  const orders = [
    o(1001,'rosa','p7',2,'pickup','Completed',75), o(1002,'ben','p9',3,'delivery','Completed',48),
    o(1003,'ramon','p1',10,'delivery','Completed',33), o(1004,'ramon','p2',8,'pickup','Completed',20),
    o(1005,'rosa','p6',4,'pickup','Completed',9), o(1006,'ben','p5',2,'delivery','Completed',4),
    o(1007,'ramon','p1',5,'delivery','Preparing',0), o(1008,'ramon','p3',3,'pickup','Pending',0)
  ];
  return { users, products, orders, cats: ['Vegetables','Fruits','Crops and grains'], cart: [], chats: {}, reports: [], me: null, next: 1009 };
}

function load() {
  if (memory) return memory;
  try { memory = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* storage blocked */ }
  return (memory = memory || seed());
}
const db = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { toast('Browser storage is full or blocked. Changes last until you close the page.'); }
}
function resetData() { try { localStorage.removeItem(KEY); } catch (e) {} Object.assign(db, seed()); save(); }
