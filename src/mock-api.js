/**
 * MOCK TRISTATE LVS API
 * Each function marked with the real endpoint to replace.
 */

const { v4: uuidv4 } = require('uuid');

const PRODUCTS = [
  { id:'HIK-DS2CD2143', sku:'HIK-DS2CD2143G2-I', name:'Hikvision 4MP AcuSense Fixed Dome Network Camera', brand:'Hikvision', category:'Video Surveillance', subcategory:'IP Cameras', price:142.99, stock:48, description:'4MP, 2.8mm fixed lens, IR 30m, built-in mic, H.265+, IP67, IK10, PoE, AcuSense human/vehicle detection.', specs:{ resolution:'4MP', lens:'2.8mm', ir_range:'30m', poe:true, rating:'IP67/IK10' } },
  { id:'HIK-DS2CD2183', sku:'HIK-DS2CD2183G2-I', name:'Hikvision 8MP AcuSense Fixed Dome Camera', brand:'Hikvision', category:'Video Surveillance', subcategory:'IP Cameras', price:219.99, stock:22, description:'8MP (4K), 2.8mm fixed lens, IR 30m, H.265+, IP67, IK10, PoE, AcuSense deep learning.', specs:{ resolution:'8MP (4K)', lens:'2.8mm', ir_range:'30m', poe:true, rating:'IP67/IK10' } },
  { id:'UNV-IPC3614SB', sku:'UNV-IPC3614SB-ADF28KM', name:'Uniview 4MP HD LightHunter IR Fixed Bullet Camera', brand:'Uniview', category:'Video Surveillance', subcategory:'IP Cameras', price:98.50, stock:65, description:'4MP, 2.8mm lens, Smart IR 30m, LightHunter low-light, 120dB WDR, mic, IP67, PoE.', specs:{ resolution:'4MP', lens:'2.8mm', ir_range:'30m', poe:true, rating:'IP67' } },
  { id:'HAR536-32', sku:'HAR536-32', name:'Hunt CCTV 32-Channel Hybrid DVR 8MP', brand:'Hunt CCTV', category:'Video Surveillance', subcategory:'DVR/NVR', price:389.99, stock:12, description:'32CH Hybrid DVR, 8MP TVI, 6MP IP, 4 SATA bays, H.265+, HDMI/VGA.', specs:{ channels:32, max_resolution:'8MP', hdd_bays:4, type:'Hybrid DVR' } },
  { id:'HIK-DS7732', sku:'HIK-DS-7732NI-K4', name:'Hikvision 32-Channel 4K NVR', brand:'Hikvision', category:'Video Surveillance', subcategory:'DVR/NVR', price:459.99, stock:8, description:'32CH NVR, 8MP recording, 4 SATA, 256Mbps, H.265+, ANR support.', specs:{ channels:32, max_resolution:'8MP (4K)', hdd_bays:4, bandwidth:'256Mbps' } },
  { id:'HIK-DS-K1T342', sku:'HIK-DS-K1T342MWX', name:'Hikvision MinMoe Face Recognition Terminal', brand:'Hikvision', category:'Access Control', subcategory:'Readers & Terminals', price:329.99, stock:15, description:'Face recognition, 4.3" LCD, mask detection, Wiegand, RS-485.', specs:{ screen:'4.3" LCD', capacity:'1500 faces', interface:'Wiegand/RS-485' } },
  { id:'HID-SIGNO40', sku:'HID-40TKS-T0-000000', name:'HID Signo 40 Smart Card Reader', brand:'HID Global', category:'Access Control', subcategory:'Readers & Terminals', price:189.99, stock:34, description:'Multi-tech card reader, iCLASS SE, SEOS, Mobile Access, Bluetooth, OSDP/Wiegand.', specs:{ technology:'Multi-tech', bluetooth:true, interface:'OSDP/Wiegand' } },
  { id:'UB-USW-PRO-48', sku:'USW-Pro-48-POE', name:'Ubiquiti UniFi Pro 48-Port PoE Switch', brand:'Ubiquiti', category:'Networking', subcategory:'Switches', price:899.00, stock:6, description:'48-port Gigabit PoE+, 4 SFP+ 10G uplinks, 600W PoE budget, Layer 3.', specs:{ ports:48, poe_budget:'600W', uplinks:'4x SFP+ 10G', layer:3 } },
  { id:'UB-U6-PRO', sku:'U6-Pro', name:'Ubiquiti UniFi 6 Pro Access Point', brand:'Ubiquiti', category:'Networking', subcategory:'Access Points', price:149.00, stock:42, description:'Wi-Fi 6, 2x2 MIMO, 5.3 Gbps, PoE powered, 300+ clients.', specs:{ standard:'Wi-Fi 6', speed:'5.3 Gbps', poe:true, clients:'300+' } },
  { id:'TP-SG1016PE', sku:'TL-SG1016PE', name:'TP-Link 16-Port Gigabit PoE+ Smart Switch', brand:'TP-Link', category:'Networking', subcategory:'Switches', price:179.99, stock:28, description:'16 Gigabit ports (8 PoE+), 110W PoE budget, VLAN, QoS, web managed.', specs:{ ports:16, poe_ports:8, poe_budget:'110W', managed:true } },
  { id:'AIPH-JO-1MD', sku:'AIPH-JO-1MD', name:'Aiphone JO Series Video Intercom Set', brand:'Aiphone', category:'Intercom Systems', subcategory:'Video Intercom', price:299.99, stock:18, description:'Video intercom, 7" monitor, door station with camera, 2-wire.', specs:{ screen:'7" LCD', wiring:'2-wire', type:'Video' } },
  { id:'WB-CAT6-1000BL', sku:'CAT6-1000-BL', name:'Cat6 Plenum Cable 1000ft - Blue', brand:'Wavenet', category:'Wire & Cable', subcategory:'Network Cable', price:189.99, stock:120, description:'1000ft Cat6 plenum (CMP), 23AWG solid copper, 550MHz, UL listed.', specs:{ length:'1000ft', gauge:'23AWG', rating:'Plenum CMP', frequency:'550MHz' } },
  { id:'WB-RG59-SIAM', sku:'RG59-SIAMESE-1000', name:'RG59 Siamese Cable 1000ft - Black', brand:'Wavenet', category:'Wire & Cable', subcategory:'Coax Cable', price:149.99, stock:85, description:'RG59 + 18/2 siamese for CCTV, 1000ft, solid copper.', specs:{ length:'1000ft', type:'RG59 + 18/2 Power', use:'CCTV' } },
  { id:'DSC-PG9872', sku:'PG9872', name:'DSC PowerG 360 Ceiling Mount PIR Detector', brand:'DSC', category:'Fire - Life Safety', subcategory:'Detectors', price:89.99, stock:40, description:'Wireless 915MHz PowerG, 360 degree coverage, ceiling PIR, 2km range.', specs:{ frequency:'915MHz', coverage:'360deg', range:'2km', mount:'Ceiling' } },
  { id:'PW-UPS1500', sku:'CP1500AVRLCD', name:'CyberPower 1500VA UPS with LCD', brand:'CyberPower', category:'Power - Surge - UPS', subcategory:'UPS', price:179.99, stock:25, description:'1500VA/900W, AVR, LCD, 12 outlets (6 battery + 6 surge), line-interactive.', specs:{ va:'1500VA', watts:'900W', outlets:12, battery_outlets:6, type:'Line-Interactive' } },
];

const sessions = {};
const carts = {};
const MOCK_USERS = {
  'demo@tristatelvs.com': { id:'usr_001', name:'Demo User', email:'demo@tristatelvs.com', password:'demo123', company:'ABC Security Solutions' },
  'john@installer.com': { id:'usr_002', name:'John Installer', email:'john@installer.com', password:'john123', company:'JR Installations' },
};

// ── Replace with: GET {API}/products?q=&category=&brand= ──
function searchProducts({ query, category, brand, min_price, max_price, limit = 5 }) {
  let r = [...PRODUCTS];
  if (query) { const q = query.toLowerCase(); r = r.filter(p => (p.name+p.description+p.brand+p.category+p.subcategory+p.sku).toLowerCase().includes(q)); }
  if (category) { const c = category.toLowerCase(); r = r.filter(p => (p.category+' '+p.subcategory).toLowerCase().includes(c)); }
  if (brand) { const b = brand.toLowerCase(); r = r.filter(p => p.brand.toLowerCase().includes(b)); }
  if (min_price) r = r.filter(p => p.price >= min_price);
  if (max_price) r = r.filter(p => p.price <= max_price);
  return { results: r.slice(0, limit).map(p => ({ id:p.id, sku:p.sku, name:p.name, brand:p.brand, category:p.category, price:p.price, stock:p.stock, description:p.description, specs:p.specs })), total: r.length };
}

// ── Replace with: GET {API}/products/{id} ──
function getProductDetails({ product_id }) {
  return PRODUCTS.find(p => p.id === product_id) || { error: 'Product not found' };
}

// ── Replace with: GET {API}/categories ──
function getCategories() {
  const cats = {};
  PRODUCTS.forEach(p => { if (!cats[p.category]) cats[p.category] = new Set(); cats[p.category].add(p.subcategory); });
  return Object.entries(cats).map(([name, subs]) => ({ name, subcategories:[...subs], product_count: PRODUCTS.filter(p => p.category === name).length }));
}

// ── Replace with: POST {API}/auth/login ──
function login({ email, password }) {
  const u = MOCK_USERS[email];
  if (!u || u.password !== password) return { error: 'Invalid email or password' };
  const sid = uuidv4();
  sessions[sid] = { userId:u.id, email:u.email, name:u.name, company:u.company };
  carts[sid] = carts[sid] || [];
  return { session_id: sid, user: { name:u.name, email:u.email, company:u.company } };
}

function checkAuth(sid) { return sessions[sid] || null; }

function _cartSummary(sid) {
  const items = carts[sid] || [];
  const subtotal = items.reduce((s,i) => s + i.price * i.quantity, 0);
  return { items, item_count: items.reduce((s,i) => s+i.quantity, 0), subtotal: Math.round(subtotal*100)/100 };
}

// ── Replace with: POST {API}/cart/items ──
function addToCart({ session_id, product_id, quantity = 1 }) {
  if (!sessions[session_id]) return { error: 'Not authenticated. Please log in first.' };
  const p = PRODUCTS.find(x => x.id === product_id);
  if (!p) return { error: 'Product not found' };
  if (p.stock < quantity) return { error: 'Only ' + p.stock + ' units available' };
  if (!carts[session_id]) carts[session_id] = [];
  const ex = carts[session_id].find(i => i.product_id === product_id);
  if (ex) ex.quantity += quantity;
  else carts[session_id].push({ product_id:p.id, name:p.name, sku:p.sku, price:p.price, quantity });
  return { message: 'Added ' + quantity + 'x ' + p.name + ' to cart', cart: _cartSummary(session_id) };
}

// ── Replace with: GET {API}/cart ──
function getCart({ session_id }) {
  if (!sessions[session_id]) return { error: 'Not authenticated. Please log in first.' };
  return _cartSummary(session_id);
}

// ── Replace with: DELETE {API}/cart/items/{id} ──
function removeFromCart({ session_id, product_id }) {
  if (!sessions[session_id]) return { error: 'Not authenticated' };
  carts[session_id] = (carts[session_id]||[]).filter(i => i.product_id !== product_id);
  return { message: 'Item removed', cart: _cartSummary(session_id) };
}

// ── Replace with: POST {API}/orders ──
function checkout({ session_id, shipping_address, payment_method }) {
  if (!sessions[session_id]) return { error: 'Not authenticated. Please log in first.' };
  const cart = _cartSummary(session_id);
  if (cart.items.length === 0) return { error: 'Cart is empty' };
  const orderId = 'ORD-' + Date.now().toString(36).toUpperCase();
  const tax = Math.round(cart.subtotal * 0.08875 * 100) / 100;
  const total = Math.round((cart.subtotal + tax) * 100) / 100;
  carts[session_id] = [];
  return { order_id: orderId, status:'confirmed', items:cart.items, subtotal:cart.subtotal, tax, total, shipping_address: shipping_address||'On file', payment_method: payment_method||'Account credit', estimated_delivery:'3-5 business days', message:'Order '+orderId+' placed successfully!' };
}

module.exports = { searchProducts, getProductDetails, getCategories, login, checkAuth, addToCart, getCart, removeFromCart, checkout };
