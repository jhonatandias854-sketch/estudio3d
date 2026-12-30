// Estúdio 3D — loja pública + gestão de custos
// Funciona sem build: abra index.html via GitHub Pages ou qualquer servidor estático.
{
const CFG = window.APP_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const parseBR = v => { if (typeof v === 'number') return v; let s = String(v ?? '').trim().replace(/\s|R\$/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); return parseFloat(s); };
const num = v => { const n = parseBR(v); return Number.isFinite(n) ? n : 0; };
const numOrNull = v => { const n = parseBR(v); return v === '' || v == null || !Number.isFinite(n) ? null : n; };
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brl = n => BRL.format(n || 0);
const fmt = (n, d = 0) => (n || 0).toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d });
const r2 = n => Math.round((n || 0) * 100) / 100;
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const pad = n => String(n).padStart(2, '0');
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const monthKey = s => String(s || '').slice(0, 7);
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const monthLabel = k => { const [y, m] = k.split('-'); return `${MONTHS[+m - 1]}/${y.slice(2)}`; };
const addMonths = (k, n) => { let [y, m] = k.split('-').map(Number); m += n; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return `${y}-${pad(m)}`; };
const dateBR = s => { const [y, m, d] = String(s).split('-'); return d ? `${d}/${m}/${y}` : s; };

const DEFAULTS = {
  store_name: 'Meu Estúdio 3D', tagline: 'Peças impressas em 3D, camada por camada.', whatsapp: '', instagram: '',
  kwh: 0.95, power_w: 150, printer_cost: 4500, lifespan_h: 5000, maint_h: 0.3,
  failure: 10, packaging: 2.5, labor_h: 20, margin: 100, fee: 0, round: true
};
const LICENSES = {
  comercial: 'Uso comercial permitido', comprada: 'Licença comercial comprada',
  pessoal: 'Só uso pessoal', nao_verificada: 'Não verificada'
};
const SELLABLE = ['comercial', 'comprada'];
const AVAIL = ['Pronta entrega', 'Sob encomenda', 'Esgotado'];
const TX_CATS = ['Venda', 'Filamento', 'Energia', 'Manutenção', 'Peças de reposição', 'Embalagem', 'Frete', 'Marketing', 'Impressora', 'Acessórios', 'Ferramentas', 'Outros'];
const KIND = { receita: ['Receita', 'ok'], despesa: ['Despesa', 'bad'], investimento: ['Investimento', 'blue'] };
const ADMIN = ['painel', 'pedidos', 'personalizados', 'calculadora', 'produtos', 'filamentos', 'financas', 'tendencias', 'config'];
const TABLES = ['filaments', 'products', 'transactions', 'trends', 'orders', 'custom_requests'];
const RSTATUS = { novo: ['Novo', 'blue'], orcado: ['Orçado', 'warn'], aceito: ['Virou pedido', 'ok'], recusado: ['Recusado', 'bad'] };
const OSTATUS = { novo: ['Novo', 'blue'], pago: ['Pago', 'warn'], imprimindo: ['Imprimindo', 'warn'], pronto: ['Pronto', 'ok'], enviado: ['Enviado', ''], cancelado: ['Cancelado', 'bad'] };
const OFLOW = ['novo', 'pago', 'imprimindo', 'pronto', 'enviado'];

// ---------- dados de exemplo ----------
function seed() {
  const cur = monthKey(todayStr()), m = i => addMonths(cur, -i) + '-' + pad(5 + i * 3);
  const f = (name, material, color, hex, price, rem, stock) => ({ id: uid(), name, material, color, color_hex: hex, brand: 'Exemplo', price_kg: price, remaining_g: rem, in_stock: stock });
  const preto = f('PLA Preto', 'PLA', 'Preto', '#222222', 89.9, 620, true);
  const branco = f('PLA Branco', 'PLA', 'Branco', '#f1f0eb', 89.9, 840, true);
  const laranja = f('PETG Laranja', 'PETG', 'Laranja', '#ff6a1a', 99.9, 410, true);
  const dourado = f('PLA Silk Dourado', 'PLA Silk', 'Dourado', '#c9a227', 119.9, 0, false);
  const p = (name, category, desc, mats, real, h, labor, license, availability, published) => ({
    id: uid(), name, category, description: desc, image: '', makerworld_url: 'https://makerworld.com/', license, notes: '',
    materials: mats.map(([fl, g]) => ({ filament_id: fl.id, grams: g })), grams_real: real, print_hours: h, labor_min: labor,
    extra_cost: 0, margin: null, price_manual: null, sale_price: 0, colors: [], availability, published, created_at: new Date().toISOString()
  });
  const products = [
    p('Dragão articulado', 'Brinquedos', 'Dragão flexível impresso inteiro, sem montagem. Cerca de 30 cm.', [[laranja, 58]], 64, 3.2, 10, 'comercial', 'Pronta entrega', true),
    p('Vaso espiral', 'Decoração', 'Vaso em espiral com parede fina, ótimo para plantas secas e flores artificiais.', [[branco, 120]], 131, 5.5, 5, 'comercial', 'Pronta entrega', true),
    p('Suporte de fone', 'Setup', 'Suporte de mesa com base pesada para headset.', [[preto, 95]], null, 4, 5, 'comprada', 'Sob encomenda', true),
    p('Chaveiro com nome', 'Chaveiros', 'Chaveiro em duas cores com o nome que você quiser.', [[preto, 6], [laranja, 4]], 15, 0.8, 8, 'comercial', 'Sob encomenda', true),
    p('Luminária lua', 'Decoração', 'Luminária com textura de lua e base dourada.', [[branco, 140], [dourado, 12]], null, 7, 15, 'pessoal', 'Sob encomenda', false)
  ];
  const t = (date, kind, category, description, amount) => ({ id: uid(), date, kind, category, description, amount, product_id: null });
  const transactions = [
    t(m(5), 'investimento', 'Impressora', 'Impressora 3D + kit inicial', 4500),
    t(m(5), 'investimento', 'Filamento', 'Primeiros 4 rolos', 380),
    t(m(4), 'receita', 'Venda', '3x Chaveiro com nome', 54), t(m(4), 'receita', 'Venda', '1x Dragão articulado', 49.9), t(m(4), 'despesa', 'Embalagem', 'Saquinhos e etiquetas', 35),
    t(m(3), 'receita', 'Venda', 'Encomenda de chaveiros (12)', 216), t(m(3), 'receita', 'Venda', '2x Vaso espiral', 119.8), t(m(3), 'despesa', 'Filamento', 'PETG Laranja 1 kg', 99.9),
    t(m(2), 'receita', 'Venda', '4x Dragão articulado', 199.6), t(m(2), 'receita', 'Venda', '3x Suporte de fone', 179.7), t(m(2), 'despesa', 'Filamento', 'PLA Preto + Branco', 179.8), t(m(2), 'despesa', 'Energia', 'Parte da conta de luz', 42),
    t(m(1), 'receita', 'Venda', 'Feira de artesanato', 486), t(m(1), 'receita', 'Venda', '2x Vaso espiral', 119.8), t(m(1), 'despesa', 'Filamento', 'PLA Silk Dourado', 119.9), t(m(1), 'despesa', 'Marketing', 'Impulsionamento Instagram', 50),
    t(m(0), 'receita', 'Venda', '5x Chaveiro com nome', 90), t(m(0), 'receita', 'Venda', '2x Dragão articulado', 99.8), t(m(0), 'despesa', 'Energia', 'Parte da conta de luz', 48)
  ];
  const tr = (term, interest, notes, category = 'Geral') => ({ id: uid(), term, category, interest, notes, updated_at: new Date().toISOString() });
  const trends = [
    tr('dragão articulado', 82, 'Exemplo: procura alta perto do Dia das Crianças e do Natal.', 'Brinquedos'),
    tr('chaveiro personalizado', 74, 'Exemplo: bom para encomendas de empresas e festas.', 'Personalizados'),
    tr('vaso 3d', 55, '', 'Decoração'), tr('suporte para controle', 48, '', 'Utilidades'), tr('luminária 3d', 40, '', 'Decoração')
  ];
  const o = (customer, p, qty, color, status, days, unit_price) => { const d = new Date(); d.setDate(d.getDate() + days); return { id: uid(), customer, contact: '', product_id: p.id, product_name: p.name, qty, color, unit_price, status, due_date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, notes: '', transaction_id: null, stock_deducted: false, created_at: new Date().toISOString() }; };
  const orders = [o('Ana (exemplo)', products[1], 2, 'Branco', 'pago', 2, 49.9), o('Carlos (exemplo)', products[0], 1, 'Laranja', 'novo', 4, 34.9), o('Bia (exemplo)', products[3], 5, 'Preto e laranja', 'imprimindo', 1, 15.9)];
  return { sample: true, settings: { ...DEFAULTS }, filaments: [preto, branco, laranja, dourado], products, transactions, trends, orders };
}

// ---------- fotos dos pedidos personalizados ----------
const blobToDataURL = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
async function shrinkPhoto(file, max = 1600) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('formato de imagem não suportado')); i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('não foi possível preparar a foto')), 'image/jpeg', 0.85));
  } finally { URL.revokeObjectURL(url); }
}

// ---------- armazenamento ----------
const LS_KEY = 'estudio3d:data:v1';
const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };

class LocalStore {
  constructor() { this.mode = 'local'; let d = null; try { d = JSON.parse(lsGet(LS_KEY) || 'null'); } catch {} this.d = d || seed(); if (!d) this.save(); }
  save() { lsSet(LS_KEY, JSON.stringify(this.d)); }
  async list(t) { return structuredClone(this.d[t] || []); }
  async upsert(t, row) {
    const arr = this.d[t] ||= []; row = { ...row }; if (!row.id) row.id = uid(); if (!row.created_at) row.created_at = new Date().toISOString();
    const i = arr.findIndex(r => r.id === row.id); if (i >= 0) arr[i] = { ...arr[i], ...row }; else arr.unshift(row);
    this.save(); return row;
  }
  async remove(t, id) { this.d[t] = (this.d[t] || []).filter(r => r.id !== id); this.save(); }
  async getSettings() { return { ...DEFAULTS, ...(this.d.settings || {}) }; }
  async saveSettings(s) { this.d.settings = s; this.save(); }
  async catalog() { return this.d.products.filter(p => p.published); }
  async storeInfo() { return this.getSettings(); }
  async sendRequest(row, blobs) { const photo_paths = await Promise.all(blobs.map(blobToDataURL)); await this.upsert('custom_requests', { ...row, photo_paths, status: 'novo' }); }
  async photoUrls(paths) { return paths || []; }
  async removePhotos() {}
  reset(data) { this.d = data || seed(); this.save(); }
}

class SupaStore {
  constructor(sb) { this.mode = 'supabase'; this.sb = sb; }
  async q(p) { const { data, error } = await p; if (error) throw error; return data; }
  list(t) {
    const o = { products: ['created_at', false], transactions: ['date', false], orders: ['created_at', false], custom_requests: ['created_at', false], filaments: ['name', true], trends: ['interest', false] }[t];
    return this.q(this.sb.from(t).select('*').order(o[0], { ascending: o[1] }));
  }
  upsert(t, row) { const r = { ...row }; if (!r.id) delete r.id; return this.q(this.sb.from(t).upsert(r).select().single()); }
  remove(t, id) { return this.q(this.sb.from(t).delete().eq('id', id)); }
  async getSettings() { const r = await this.q(this.sb.from('settings').select('data').eq('id', 1).maybeSingle()); return { ...DEFAULTS, ...(r?.data || {}) }; }
  async saveSettings(s) {
    const now = new Date().toISOString();
    await this.q(this.sb.from('settings').upsert({ id: 1, data: s, updated_at: now }));
    await this.q(this.sb.from('store_public').upsert({ id: 1, store_name: s.store_name, tagline: s.tagline, whatsapp: s.whatsapp, instagram: s.instagram, updated_at: now }));
  }
  catalog() { return this.q(this.sb.from('catalog').select('*')); }
  async sendRequest(row, blobs) {
    const photo_paths = [];
    for (const b of blobs) {
      const path = `uploads/${uid()}.jpg`;
      const { error } = await this.sb.storage.from('pedidos').upload(path, b, { contentType: 'image/jpeg', upsert: false });
      if (error) throw error; photo_paths.push(path);
    }
    const { error } = await this.sb.from('custom_requests').insert({ ...row, photo_paths });
    if (error) throw error;
  }
  async photoUrls(paths) {
    if (!paths?.length) return [];
    const { data, error } = await this.sb.storage.from('pedidos').createSignedUrls(paths, 3600);
    if (error) throw error; return data.map(d => d.signedUrl);
  }
  async removePhotos(paths) { if (paths?.length) await this.sb.storage.from('pedidos').remove(paths); }
  async storeInfo() { const r = await this.q(this.sb.from('store_public').select('store_name,tagline,whatsapp,instagram').eq('id', 1).maybeSingle()); const o = { ...DEFAULTS }; for (const k in r || {}) if (r[k]) o[k] = r[k]; return o; }
}

// ---------- estado ----------
let store, sb = null, session = null, loaded = false, pub = null;
const state = { settings: { ...DEFAULTS }, filaments: [], products: [], transactions: [], trends: [], orders: [] };
const ui = { cat: 'Todas', q: '', pfilter: 'todos', finMonth: monthKey(todayStr()), finAll: false, compare: new Set(), tcat: 'Todas', geo: 'BR' };
try { const g = localStorage.getItem('estudio3d:geo'); if (/^BR(-[A-Z]{2})?$/.test(g || '')) ui.geo = g; } catch {}
const app = $('#app');
const fil = id => state.filaments.find(f => f.id === id);

function errMsg(e) {
  const m = e?.message || String(e);
  if (e?.code === '42501' || /row-level security|permission denied/i.test(m)) return 'Sem permissão. Adicione seu usuário na tabela admins (veja o README).';
  return 'Erro: ' + m;
}
let toastTimer;
function toast(msg, err = false) {
  const t = $('#toast'); t.textContent = msg; t.className = 'toast show' + (err ? ' err' : '');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.className = 'toast', err ? 5000 : 2400);
}

// ---------- cálculo de custo e preço ----------
function calc(p, s = state.settings) {
  const lines = (p.materials || []).filter(l => l && (l.filament_id || num(l.grams)));
  const est = lines.reduce((a, l) => a + num(l.grams), 0);
  const real = num(p.grams_real) > 0 ? num(p.grams_real) : est;
  const k = est > 0 ? real / est : 1;
  let filament = 0, missing = false; const colors = [];
  for (const l of lines) {
    const f = fil(l.filament_id), g = num(l.grams) * k;
    if (f) { filament += g * num(f.price_kg) / 1000; colors.push(f.color_hex || '#888'); if (!f.in_stock || num(f.remaining_g) < g) missing = true; }
    else missing = true;
  }
  const h = num(p.print_hours);
  const energy = num(s.power_w) / 1000 * h * num(s.kwh);
  const risk = (filament + energy) * num(s.failure) / 100;
  const printer = h * (num(s.printer_cost) / Math.max(1, num(s.lifespan_h)) + num(s.maint_h));
  const labor = num(p.labor_min) / 60 * num(s.labor_h);
  const other = num(s.packaging) + num(p.extra_cost);
  const cost = filament + energy + risk + printer + labor + other;
  const margin = p.margin == null || p.margin === '' ? num(s.margin) : num(p.margin);
  const fee = Math.min(num(s.fee), 90) / 100;
  let suggested = cost * (1 + margin / 100) / (1 - fee);
  if (s.round && suggested > 0) suggested = Math.ceil(suggested + 0.1) - 0.1;
  const price = num(p.price_manual) > 0 ? num(p.price_manual) : suggested;
  const profit = price * (1 - fee) - cost;
  return {
    est, real, waste: est > 0 && num(p.grams_real) > 0 ? (real - est) / est * 100 : 0, filament, energy, risk, printer, labor, other, cost,
    margin, suggested, price, fee: price * fee, profit, profitH: h > 0 ? profit / h : 0, realMargin: cost > 0 ? profit / cost * 100 : 0,
    colors: [...new Set(colors)], missing, h
  };
}
function productRow(p) {
  const c = calc(p);
  return {
    id: p.id || undefined, name: (p.name || '').trim() || 'Sem nome', description: p.description || '', category: (p.category || '').trim(), image: p.image || '',
    makerworld_url: p.makerworld_url || '', license: p.license || 'nao_verificada', notes: p.notes || '',
    materials: (p.materials || []).filter(l => l.filament_id || num(l.grams)).map(l => ({ filament_id: l.filament_id || null, grams: num(l.grams) })),
    grams_real: numOrNull(p.grams_real), print_hours: num(p.print_hours), labor_min: num(p.labor_min), extra_cost: num(p.extra_cost),
    margin: numOrNull(p.margin), price_manual: numOrNull(p.price_manual), sale_price: r2(c.price), colors: c.colors,
    availability: p.availability || 'Sob encomenda', published: !!p.published
  };
}
async function syncPrices() {
  for (const p of state.products) {
    const row = productRow(p);
    if (r2(p.sale_price) !== row.sale_price || JSON.stringify(p.colors || []) !== JSON.stringify(row.colors)) await store.upsert('products', row);
  }
  state.products = await store.list('products'); pub = null;
}
function finance() {
  const by = {}; let inv = 0, rec = 0, desp = 0;
  for (const t of state.transactions) {
    const a = num(t.amount), k = monthKey(t.date); const b = by[k] ||= { r: 0, d: 0, i: 0 };
    if (t.kind === 'receita') { rec += a; b.r += a; } else if (t.kind === 'despesa') { desp += a; b.d += a; } else { inv += a; b.i += a; }
  }
  const cur = monthKey(todayStr());
  const recent = [1, 2, 3].map(i => addMonths(cur, -i)).filter(k => by[k] && (by[k].r || by[k].d));
  const avgMonths = recent.length ? recent : (by[cur] ? [cur] : []);
  const avg = avgMonths.length ? avgMonths.reduce((a, k) => a + by[k].r - by[k].d, 0) / avgMonths.length : 0;
  const net = rec - desp, remaining = Math.max(0, inv - net);
  return {
    by, inv, rec, desp, net, avg, remaining, cur, pct: inv > 0 ? Math.max(0, Math.min(100, net / inv * 100)) : 0,
    months: inv <= 0 ? null : remaining === 0 ? 0 : avg > 0 ? Math.ceil(remaining / avg) : null
  };
}

// ---------- desenhos ----------
function heroArt() {
  const n = 22, layers = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), w = 150 + 70 * Math.sin(t * Math.PI * 1.05 + 0.25) - 40 * t, y = 318 - i * 10.5;
    layers.push(`<g class="layer" style="--i:${i}"><rect x="${240 - w / 2}" y="${y}" width="${w}" height="10" rx="5" fill="url(#${i % 2 ? 'la' : 'lb'})"/><rect x="${240 - w / 2 + 6}" y="${y + 1}" width="${w * 0.42}" height="2" rx="1" fill="#fff" opacity=".55"/></g>`);
  }
  const top = 318 - (n - 1) * 10.5;
  return `<svg class="hero-art" viewBox="0 0 480 420" role="img" aria-label="Vaso sendo impresso em 3D, camada por camada">
  <defs>
    <linearGradient id="la" x1="0" x2="1"><stop offset="0" stop-color="#fffaf5"/><stop offset=".6" stop-color="#f6e7dc"/><stop offset="1" stop-color="#d9c2b2"/></linearGradient>
    <linearGradient id="lb" x1="0" x2="1"><stop offset="0" stop-color="#fff3ea"/><stop offset=".6" stop-color="#eedccf"/><stop offset="1" stop-color="#cfb5a3"/></linearGradient>
    <linearGradient id="pl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3430"/><stop offset="1" stop-color="#1f1b19"/></linearGradient>
    <pattern id="tx" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".9" fill="#c9a96a" opacity=".35"/></pattern>
  </defs>
  <polygon points="40,420 90,330 390,330 440,420" fill="url(#pl)"/>
  <polygon points="40,420 90,330 390,330 440,420" fill="url(#tx)"/>
  <polygon points="90,330 390,330 392,334 88,334" fill="#5a524b"/>
  <ellipse cx="240" cy="330" rx="120" ry="9" fill="#000" opacity=".35"/>
  ${layers.join('')}
  <g class="nozzle" style="--dur:${n * 80}ms;--to:${-(n - 1) * 10.5}px;transform-box:view-box">
    <g transform="translate(0 ${318 - top})">
      <rect x="-10" y="${top - 60}" width="500" height="12" rx="2" fill="#1c1a18" opacity=".85"/>
      <rect x="236" y="${top - 140}" width="8" height="80" fill="#ff5a1f" stroke="#1c1a18" stroke-width="2"/>
      <rect x="206" y="${top - 70}" width="68" height="44" rx="6" fill="#1c1a18"/>
      <rect x="214" y="${top - 62}" width="30" height="4" rx="2" fill="#5a524b"/>
      <rect x="220" y="${top - 26}" width="40" height="12" fill="#b9b1a5"/>
      <polygon points="226,${top - 14} 254,${top - 14} 244,${top - 2} 236,${top - 2}" fill="#d6a640"/>
    </g>
  </g>
</svg>`;
}
function thumbSVG(colors, seedTxt = '') {
  const cs = colors && colors.length ? colors : ['#bdb5aa'];
  let h = 0; for (const ch of seedTxt) h = (h * 31 + ch.charCodeAt(0)) % 997;
  const shape = h % 3, n = 14, rows = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const w = shape === 0 ? 70 + 40 * Math.sin(t * Math.PI) : shape === 1 ? 120 - 70 * t : 60 + 50 * Math.abs(Math.sin(t * Math.PI * 1.6));
    rows.push(`<rect x="${100 - w / 2}" y="${118 - i * 7}" width="${w}" height="6.4" rx="3.2" fill="${esc(cs[Math.floor(i / n * cs.length)])}"/>`);
  }
  const hx = String(cs[0]).replace('#', ''), lum = hx.length === 6 ? (0.299 * parseInt(hx.slice(0, 2), 16) + 0.587 * parseInt(hx.slice(2, 4), 16) + 0.114 * parseInt(hx.slice(4, 6), 16)) / 255 : 0.5;
  const bgc = lum > 0.8 ? '#c9c1b5' : `color-mix(in oklab, ${esc(cs[0])} 18%, #efebe4)`;
  return `<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="150" fill="#d8d2c8" style="fill:${bgc}"/><rect y="125" width="200" height="25" fill="#2a2623"/>${rows.join('')}</svg>`;
}
const media = (img, colors, name) => img ? `<img src="${esc(img)}" alt="${esc(name)}" loading="lazy">` : thumbSVG(colors, name);
const logo = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#ff5a1f"/><rect x="9" y="5" width="14" height="9" rx="2" fill="#1c1a18"/><polygon points="12,14 20,14 17.5,18 14.5,18" fill="#1c1a18"/><rect x="7" y="21" width="18" height="2.6" rx="1.3" fill="#fff"/><rect x="9" y="24.6" width="14" height="2.6" rx="1.3" fill="#fff" opacity=".8"/></svg>`;
const ICONS = {
  calculadora: '<path d="M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1 3v4h10V5zm0 7v2h2v-2zm4 0v2h2v-2zm4 0v6h2v-6zm-8 4v2h2v-2zm4 0v2h2v-2z"/>',
  painel: '<path d="M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z"/>',
  pedidos: '<path d="M9 2h6a1 1 0 0 1 1 1v1h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V3a1 1 0 0 1 1-1zm1 2v2h4V4zM7 10v2h10v-2zm0 4v2h7v-2z"/>',
  personalizados: '<path d="M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm1 2v9.6l3.8-3.8 3 3 4.2-4.2L19 13.6V6zm4 1.5a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z"/>',
  produtos: '<path d="M12 2 3 7v10l9 5 9-5V7zm0 2.3L18.6 8 12 11.7 5.4 8zM5 9.7l6 3.4v6.6l-6-3.3zm8 10v-6.6l6-3.4v6.7z"/>',
  filamentos: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/>',
  financas: '<path d="M4 20h16v2H4zm1-3h3V9H5zm5.5 0h3V4h-3zM16 17h3v-6h-3z"/>',
  tendencias: '<path d="m3 17 6-6 4 4 7-7v5h2V4h-9v2h5l-5 5-4-4-8 8z"/>',
  config: '<path d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.4-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4L10.6 6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.4L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.4 2.5-1a7.4 7.4 0 0 0 1.7 1l.4 2.7h4l.4-2.7a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.4zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/>'
};
const NAV = { painel: 'Painel', pedidos: 'Pedidos', personalizados: 'Sob medida', calculadora: 'Calculadora', produtos: 'Peças e custos', filamentos: 'Filamentos', financas: 'Finanças', tendencias: 'Tendências', config: 'Configurações' };

// ---------- roteamento ----------
const route = () => (location.hash.slice(1) || 'loja');
let renderSeq = 0;
async function render() {
  const r = route(), seq = ++renderSeq;
  closeModal();
  if (ADMIN.includes(r)) {
    if (store.mode === 'supabase' && !session) return renderLogin();
    if (!loaded) {
      app.innerHTML = '<div class="loading"><span class="spin"></span>Carregando sua oficina…</div>';
      try { await loadAll(); } catch (e) { app.innerHTML = `<div class="login"><div class="empty"><b>Não deu para carregar os dados.</b><span>${esc(errMsg(e))}</span><a class="btn" href="#painel" data-act="retry">Tentar de novo</a></div></div>`; return; }
      if (seq !== renderSeq) return;
    }
    renderAdmin(r);
  } else await renderShop(seq);
  window.scrollTo(0, 0);
}
async function loadAll() {
  const [settings, ...lists] = await Promise.all([store.getSettings(), ...TABLES.map(t => store.list(t))]);
  state.settings = settings; TABLES.forEach((t, i) => state[t] = lists[i]); loaded = true;
}

// ---------- loja pública ----------
async function renderShop(seq) {
  if (!pub) {
    try { const [info, items] = await Promise.all([store.storeInfo(), store.catalog()]); pub = { info, items }; }
    catch (e) { pub = { info: { ...DEFAULTS }, items: [], err: errMsg(e) }; }
    if (seq !== renderSeq) return;
  }
  const { info, items } = pub;
  document.title = info.store_name;
  const cats = ['Todas', ...new Set(items.map(i => i.category).filter(Boolean))];
  if (!cats.includes(ui.cat)) ui.cat = 'Todas';
  const shown = items.filter(i => ui.cat === 'Todas' || i.category === ui.cat);
  const wa = String(info.whatsapp || '').replace(/\D/g, '');
  const waLink = txt => wa ? `https://wa.me/${wa}?text=${encodeURIComponent(txt)}` : '';
  const ig = String(info.instagram || '').replace(/^@/, '');
  const prices = items.map(i => num(i.sale_price)).filter(Boolean), minPrice = prices.length ? Math.min(...prices) : 0;
  app.innerHTML = `
  <header class="top"><a class="brand" href="#loja">${logo}<span>${esc(info.store_name)}</span></a>
    <nav><a href="#pecas" data-act="jump">Peças</a><a href="#sob-medida" data-act="jump">Sob medida</a><a href="#como" data-act="jump">Como pedir</a>${ig ? `<a href="https://instagram.com/${esc(ig)}" target="_blank" rel="noopener">Instagram</a>` : ''}</nav></header>
  <section class="hero"><div class="wrap">
    <div class="copy">
      <h1>${esc(info.tagline)}</h1>
      <p>Escolha a peça, combine a cor e a gente imprime para você.</p>
      <div class="cta"><a class="btn dark" href="#pecas" data-act="jump">Ver as peças</a><a class="btn ghost" href="#sob-medida" data-act="jump">Pedido personalizado</a>${wa ? `<a class="btn ghost" href="${waLink('Olá! Quero fazer um pedido de impressão 3D.')}" target="_blank" rel="noopener">Pedir pelo WhatsApp</a>` : ''}</div>
      <div class="stats"><div><b>${items.length}</b>peças no catálogo</div>${minPrice ? `<div><b>${brl(minPrice)}</b>a partir de</div>` : ''}<div><b>${new Set(items.flatMap(i => i.colors || [])).size || '—'}</b>cores disponíveis</div></div>
    </div>
    ${heroArt()}
  </div></section>
  <section class="band" id="pecas"><div class="wrap">
    <h2>Peças disponíveis</h2>
    ${pub.err ? `<p class="notice">${esc(pub.err)}</p>` : ''}
    ${cats.length > 2 ? `<div class="chips" role="group" aria-label="Filtrar por categoria">${cats.map(c => `<button class="chip" data-act="cat" data-v="${esc(c)}" aria-pressed="${c === ui.cat}">${esc(c)}</button>`).join('')}</div>` : '<div style="height:18px"></div>'}
    ${shown.length ? `<div class="cards">${shown.map(i => {
      const av = i.availability || 'Sob encomenda', cls = av === 'Pronta entrega' ? 'ok' : av === 'Esgotado' ? 'bad' : 'warn';
      const link = waLink(`Olá! Tenho interesse na peça "${i.name}" (${brl(i.sale_price)}).`);
      return `<article class="card"><div class="ph">${media(i.image, i.colors, i.name)}<span class="badge dot ${cls}">${esc(av)}</span></div>
        <div class="body"><div class="muted small">${esc(i.category || 'Impressão 3D')}</div><h3>${esc(i.name)}</h3>
        ${i.description ? `<p class="desc">${esc(i.description)}</p>` : ''}
        <div class="foot"><span class="price">${brl(i.sale_price)}</span><span class="swatches" aria-label="Cores">${(i.colors || []).map(c => `<i class="sw" style="background:${esc(c)}"></i>`).join('')}</span></div>
        ${link && av !== 'Esgotado' ? `<a class="btn orange sm" href="${link}" target="_blank" rel="noopener">Pedir no WhatsApp</a>` : ''}</div></article>`;
    }).join('')}</div>` : `<div class="empty"><b>Nenhuma peça publicada ainda.</b><span>As peças aparecem aqui quando forem marcadas como visíveis na gestão.</span></div>`}
  </div></section>
  <section class="band custom" id="sob-medida"><div class="wrap custom-grid">
    <div class="custom-copy">
      <h2>Não achou o que queria?</h2>
      <p>Manda uma foto de referência e conta como você imagina a peça. A gente avalia se dá para imprimir e responde com o orçamento pelo WhatsApp.</p>
      <ul class="ticks"><li>Pode ser foto da internet, print ou desenho</li><li>Diga tamanho, cores e para quando precisa</li><li>Sem compromisso: você só confirma depois do orçamento</li></ul>
    </div>
    <div id="req-box">${requestForm()}</div>
  </div></section>
  <section class="band how" id="como"><div class="wrap">
    <h2>Como pedir</h2>
    <div class="steps">
      <div><h3>Escolha a peça</h3><p>Veja o catálogo e toque em “Pedir no WhatsApp” na peça que você quer.</p></div>
      <div><h3>Combine os detalhes</h3><p>Cor, tamanho, personalização e prazo são combinados direto na conversa.</p></div>
      <div><h3>Receba impressa</h3><p>Peças de pronta entrega saem em seguida; encomendas são impressas sob medida.</p></div>
    </div>
    ${wa ? `<p style="margin-top:24px"><a class="btn orange" href="${waLink('Olá! Quero fazer um pedido de impressão 3D.')}" target="_blank" rel="noopener">Falar no WhatsApp</a> <span class="nowrap" style="margin-left:8px">+${esc(wa)}</span></p>` : ''}
  </div></section>
  <footer class="band"><div class="wrap foot-site"><span>© ${new Date().getFullYear()} ${esc(info.store_name)}</span><a href="#painel">Área do gestor</a></div></footer>`;
  bindRequestForm(wa);
}
function requestForm() {
  return `<form id="req-form" class="req-form" novalidate>
    <div class="grid2"><label class="f">Seu nome<input name="name" autocomplete="name" maxlength="120" required></label>
      <label class="f">WhatsApp<input name="contact" type="tel" inputmode="tel" autocomplete="tel" maxlength="40" placeholder="(61) 99999-8888" required></label></div>
    <label class="f">O que você quer?<textarea name="description" maxlength="2000" rows="4" required placeholder="Ex.: Dá para fazer assim? Um porta-retrato de coração com o nome Ana, igual ao da foto."></textarea></label>
    <div class="f"><span>Fotos de referência <span class="h">(até 3)</span></span>
      <label class="drop"><input type="file" name="photos" accept="image/*" multiple><span>📷 Escolher fotos</span></label>
      <div class="req-thumbs" id="req-thumbs"></div></div>
    <div class="grid3"><label class="f">Quantidade<input name="qty" inputmode="numeric" value="1"></label>
      <label class="f">Tamanho aproximado<input name="size" maxlength="120" placeholder="ex.: 15 cm"></label>
      <label class="f">Para quando<input type="date" name="due_date"></label></div>
    <label class="f">Cores<input name="colors" maxlength="200" placeholder="ex.: dourado e vermelho"></label>
    <label class="hp" aria-hidden="true">Site<input name="site" tabindex="-1" autocomplete="off"></label>
    <button class="btn orange" type="submit">Enviar pedido</button>
    <p class="small muted">Suas fotos ficam guardadas só para o orçamento.</p>
  </form>`;
}
function bindRequestForm(wa) {
  const form = $('#req-form'); if (!form) return;
  let files = [];
  const thumbs = () => { $('#req-thumbs').innerHTML = files.map((f, i) => `<figure><img src="${URL.createObjectURL(f)}" alt="Foto ${i + 1}"><button type="button" data-i="${i}" aria-label="Remover foto ${i + 1}">×</button></figure>`).join(''); };
  form.photos.addEventListener('change', () => {
    const add = [...form.photos.files].filter(f => f.type.startsWith('image/'));
    files = [...files, ...add].slice(0, 3); form.photos.value = '';
    if (add.length && files.length === 3) toast('Até 3 fotos por pedido.');
    thumbs();
  });
  $('#req-thumbs').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (!b) return; files.splice(+b.dataset.i, 1); thumbs(); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (form.site.value) return;
    const v = k => form[k].value.trim();
    const row = { name: v('name'), contact: v('contact'), description: v('description'), qty: Math.min(1000, Math.max(1, Math.round(num(v('qty')) || 1))), size: v('size') || null, colors: v('colors') || null, due_date: v('due_date') || null };
    if (!row.name) { toast('Informe seu nome.', true); form.name.focus(); return; }
    if (String(row.contact).replace(/\D/g, '').length < 10) { toast('Informe um WhatsApp com DDD.', true); form.contact.focus(); return; }
    if (row.description.length < 5) { toast('Conte um pouco sobre a peça que você quer.', true); form.description.focus(); return; }
    const btn = $('button[type=submit]', form); btn.disabled = true; btn.textContent = 'Enviando…';
    try {
      const blobs = []; for (const f of files) blobs.push(await shrinkPhoto(f));
      await store.sendRequest(row, blobs);
      if (store.mode === 'local') state.custom_requests = await store.list('custom_requests');
      const msg = `Olá! Acabei de enviar um pedido personalizado pelo site${files.length ? ` (com ${files.length} foto${files.length > 1 ? 's' : ''})` : ''}: ${row.description.slice(0, 300)}`;
      $('#req-box').innerHTML = `<div class="req-done"><b>Pedido enviado! 🎉</b><p>Recebemos sua descrição${files.length ? ' e as fotos' : ''}. Vamos avaliar e responder com o orçamento no WhatsApp ${esc(row.contact)}.</p>
        ${wa ? `<a class="btn orange" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Avisar no WhatsApp</a>` : ''}
        <button class="btn ghost" type="button" data-act="req-again">Enviar outro pedido</button></div>`;
    } catch (err) { console.error(err); toast('Não foi possível enviar: ' + (err.message || err), true); btn.disabled = false; btn.textContent = 'Enviar pedido'; }
  });
}

// ---------- login ----------
function renderLogin() {
  app.innerHTML = `<div class="login"><form id="login-form">
    <a class="brand" href="#loja">${logo}<span>Área do gestor</span></a>
    <label class="f">E-mail<input type="email" name="email" autocomplete="username" required></label>
    <label class="f">Senha<input type="password" name="password" autocomplete="current-password" required></label>
    <button class="btn" type="submit">Entrar</button>
    <a class="small muted" href="#loja">Voltar para a loja</a></form></div>`;
  $('#login-form').addEventListener('submit', async e => {
    e.preventDefault(); const fd = new FormData(e.target);
    const { error } = await sb.auth.signInWithPassword({ email: fd.get('email'), password: fd.get('password') });
    if (error) toast('Não foi possível entrar: ' + error.message, true);
  });
}

// ---------- gestão: casca ----------
function renderAdmin(r) {
  document.title = NAV[r] + ' · Gestão';
  const local = store.mode === 'local';
  app.innerHTML = `<div class="admin">
    <aside class="side"><a class="brand" href="#painel">${logo}<span>Gestão</span></a>
      <nav aria-label="Gestão">${ADMIN.map(k => `<a href="#${k}" ${k === r ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS[k]}</svg>${NAV[k]}${k === 'personalizados' && newReqs() ? `<span class="nbadge" aria-label="${newReqs()} novos">${newReqs()}</span>` : ''}</a>`).join('')}</nav>
      <div class="bottom"><a class="btn ghost sm" href="#loja">Ver a loja</a>${local ? '<span class="badge warn dot">Modo local</span>' : '<button class="btn ghost sm" data-act="logout">Sair</button>'}</div>
    </aside>
    <main class="main" id="view">${local ? `<div class="notice"><span>⚑</span><div><b>Modo local.</b> Os dados ficam só neste navegador e a loja ainda não aparece para outras pessoas. Conecte o Supabase (veja o README) para publicar de verdade.${store.d?.sample ? ' Os números atuais são <b>dados de exemplo</b>; apague em Configurações quando quiser começar.' : ''}</div></div>` : ''}${VIEWS[r]()}</main></div>`;
  afterRender[r]?.();
}
const newReqs = () => (state.custom_requests || []).filter(r => r.status === 'novo').length;
const head = (title, sub, actions = '') => `<div class="head"><div><h1>${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}</div>${actions}</div>`;
const kpi = (l, v, d = '', cls = '') => `<div class="kpi"><span class="l">${l}</span><span class="v">${v}</span>${d ? `<span class="d ${cls}">${d}</span>` : ''}</div>`;

// ---------- painel ----------
let chartObs;
const VIEWS = {};
const afterRender = {};
VIEWS.painel = () => {
  const F = finance(), cm = F.by[F.cur] || { r: 0, d: 0 }, pm = F.by[addMonths(F.cur, -1)] || { r: 0, d: 0 };
  const lucro = cm.r - cm.d, lucroAnt = pm.r - pm.d;
  const title = F.inv > 0 ? (F.remaining === 0 ? 'Investimento recuperado. Daqui pra frente é lucro.' : `Você já recuperou ${fmt(F.pct)}% do investimento`) : 'Cadastre seu investimento para acompanhar o payback';
  const sub = F.inv > 0 && F.remaining > 0 ? (F.months ? `No ritmo dos últimos meses (${brl(F.avg)} de lucro por mês), faltam cerca de <b>${F.months} ${F.months === 1 ? 'mês' : 'meses'}</b>.` : 'Ainda não há lucro médio suficiente para estimar o prazo.') : '';
  const ranked = state.products.map(p => ({ p, c: calc(p) })).filter(x => x.c.h > 0).sort((a, b) => b.c.profitH - a.c.profitH).slice(0, 5);
  const maxH = Math.max(1, ...ranked.map(x => x.c.profitH));
  const alerts = [];
  for (const p of state.products) {
    const c = calc(p);
    if (p.published && c.missing) alerts.push(['warn', `<b>${esc(p.name)}</b> está visível na loja, mas falta filamento.`]);
    if (p.published && !SELLABLE.includes(p.license)) alerts.push(['bad', `<b>${esc(p.name)}</b> está visível, mas a licença é “${esc(LICENSES[p.license] || 'não verificada')}”.`]);
    if (c.profit < 0) alerts.push(['bad', `<b>${esc(p.name)}</b> está com prejuízo no preço atual.`]);
  }
  const today = todayStr();
  for (const od of state.orders || []) if (!['pronto', 'enviado', 'cancelado'].includes(od.status) && od.due_date && od.due_date < today) alerts.unshift(['bad', `Pedido de <b>${esc(od.customer)}</b> (${esc(od.product_name)}) passou do prazo.`]);
  const openN = (state.orders || []).filter(od => !['enviado', 'cancelado'].includes(od.status)).length;
  if (openN) alerts.unshift(['blue', `<a href="#pedidos"><b>${openN} pedido${openN > 1 ? 's' : ''} em aberto</b></a>`]);
  for (const f of state.filaments) if (f.in_stock && num(f.remaining_g) < 200) alerts.push(['warn', `Filamento <b>${esc(f.name)}</b> com só ${fmt(num(f.remaining_g))} g.`]);
  const delta = lucroAnt ? (lucro - lucroAnt) / Math.abs(lucroAnt) * 100 : null;
  return head(title, sub, `<button class="btn" data-act="tx-new">Lançar receita/despesa</button>`) + `
  <div class="kpis">
    ${kpi('Receita do mês', brl(cm.r))}
    ${kpi('Despesas do mês', brl(cm.d))}
    ${kpi('Lucro do mês', brl(lucro), delta == null ? '' : `${delta >= 0 ? '▲' : '▼'} ${fmt(Math.abs(delta))}% vs mês anterior`, delta >= 0 ? 'up' : 'down')}
    ${kpi('Lucro acumulado', brl(F.net), `de ${brl(F.inv)} investidos`, 'muted')}
  </div>
  <div class="cols">
    <div class="panel"><h3>Receitas e despesas — últimos 6 meses</h3><div class="fig" id="chart"><svg></svg></div>
      <div class="legend"><span><i style="background:var(--orange)"></i>Receita</span><span><i style="background:var(--muted)"></i>Despesa</span><span><i style="background:var(--ink);height:3px;vertical-align:3px"></i>Lucro</span></div></div>
    <div class="panel payback"><h3>Payback</h3>
      <div class="big">${fmt(F.pct)}%</div>
      <div class="bar" role="progressbar" aria-valuenow="${Math.round(F.pct)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${F.pct}%"></i></div>
      <div class="rows small">
        <div class="row-bar"><span>Investido</span><b class="num">${brl(F.inv)}</b></div>
        <div class="row-bar"><span>Lucro acumulado</span><b class="num">${brl(F.net)}</b></div>
        <div class="row-bar"><span>Falta recuperar</span><b class="num">${brl(F.remaining)}</b></div>
        <div class="row-bar"><span>Previsão</span><b class="num">${F.months == null ? '—' : F.months === 0 ? 'Concluído' : `~${F.months} ${F.months === 1 ? 'mês' : 'meses'}`}</b></div>
      </div></div>
  </div>
  <div class="cols">
    <div class="panel"><h3>Peças que mais rendem por hora de impressora</h3>
      ${ranked.length ? `<div class="rows">${ranked.map(x => `<div class="row-bar"><span>${esc(x.p.name)}</span><b class="num">${brl(x.c.profitH)}/h</b><div class="track"><i style="width:${Math.max(2, x.c.profitH / maxH * 100)}%"></i></div></div>`).join('')}</div>` : '<p class="muted">Cadastre peças com tempo de impressão.</p>'}</div>
    <div class="panel"><h3>Atenção</h3>${alerts.length ? `<ul class="alerts">${alerts.slice(0, 8).map(([c, t]) => `<li><span class="badge dot ${c}"></span><span>${t}</span></li>`).join('')}</ul>` : '<p class="muted">Tudo certo por aqui.</p>'}</div>
  </div>`;
};
afterRender.painel = () => {
  const box = $('#chart'), svg = box.querySelector('svg'), F = finance();
  const keys = Array.from({ length: 6 }, (_, i) => addMonths(F.cur, i - 5));
  const data = keys.map(k => ({ k, r: F.by[k]?.r || 0, d: F.by[k]?.d || 0 }));
  const draw = () => {
    const W = box.clientWidth, H = box.clientHeight; if (W < 120 || H < 120) return; const padL = W < 520 ? 8 : 56, padB = 28, padT = 12;
    const max = Math.max(10, ...data.map(x => Math.max(x.r, x.d)));
    const step = Math.pow(10, Math.floor(Math.log10(max))), top = Math.ceil(max / step) * step;
    const y = v => padT + (H - padT - padB) * (1 - v / top), gw = (W - padL - 8) / data.length, bw = Math.min(28, gw * 0.3);
    let s = '';
    if (W >= 520) for (let i = 0; i <= 4; i++) { const v = top * i / 4; s += `<line x1="${padL}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${padL - 8}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="var(--muted)">${v >= 1000 ? fmt(v / 1000, 1) + ' mil' : fmt(v)}</text>`; }
    else s += `<line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="var(--line)"/>`;
    const pts = [];
    data.forEach((x, i) => {
      const cx = padL + gw * i + gw / 2;
      s += `<rect x="${cx - bw - 2}" y="${y(x.r)}" width="${bw}" height="${y(0) - y(x.r)}" rx="3" fill="var(--orange)"><title>Receita ${monthLabel(x.k)}: ${brl(x.r)}</title></rect>`;
      s += `<rect x="${cx + 2}" y="${y(x.d)}" width="${bw}" height="${y(0) - y(x.d)}" rx="3" fill="var(--muted)" opacity=".7"><title>Despesa ${monthLabel(x.k)}: ${brl(x.d)}</title></rect>`;
      s += `<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--muted)">${W < 520 ? MONTHS[+x.k.slice(5) - 1] : monthLabel(x.k)}</text>`;
      pts.push([cx, y(Math.max(0, x.r - x.d))]);
    });
    s += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/>` + pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/>`).join('');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
  };
  chartObs?.disconnect(); chartObs = new ResizeObserver(draw); chartObs.observe(box);
};

// ---------- peças ----------
VIEWS.produtos = () => {
  const cats = [...new Set(state.products.map(p => p.category).filter(Boolean))];
  return head('Peças e custos', 'Custo real de cada peça com filamento, energia, desgaste da impressora e mão de obra. Use o peso real (com torre e purgas) para acertar o preço.', `<button class="btn" data-act="p-new">Nova peça</button>`) + `
  <div class="toolbar"><input type="search" id="pq" placeholder="Buscar peça…" value="${esc(ui.q)}" aria-label="Buscar peça">
    <select id="pf" aria-label="Filtro">${[['todos', 'Todas'], ['pub', 'Visíveis na loja'], ['oculto', 'Ocultas'], ['falta', 'Falta filamento'], ['licenca', 'Licença pendente'], ...cats.map(c => ['c:' + c, c])].map(([v, l]) => `<option value="${esc(v)}" ${ui.pfilter === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
  <div id="plist">${productTable()}</div>`;
};
function productTable() {
  const q = ui.q.toLowerCase(), f = ui.pfilter;
  const rows = state.products.map(p => ({ p, c: calc(p) })).filter(({ p, c }) =>
    (!q || (p.name + ' ' + (p.category || '')).toLowerCase().includes(q)) &&
    (f === 'todos' || (f === 'pub' && p.published) || (f === 'oculto' && !p.published) || (f === 'falta' && c.missing) || (f === 'licenca' && !SELLABLE.includes(p.license)) || (f.startsWith('c:') && p.category === f.slice(2))));
  if (!state.products.length) return `<div class="empty"><b>Nenhuma peça cadastrada.</b><span>Comece pela peça que você mais imprime.</span><button class="btn" data-act="p-new">Cadastrar peça</button></div>`;
  if (!rows.length) return `<div class="empty">Nenhuma peça com esse filtro.</div>`;
  return `<div class="panel" style="padding:6px 10px"><table class="stack"><thead><tr><th>Peça</th><th class="num">Gramas</th><th class="num">Custo</th><th class="num">Preço</th><th class="num">Lucro</th><th>Na loja</th><th></th></tr></thead><tbody>
  ${rows.map(({ p, c }) => `<tr>
    <td class="pcell"><div class="pname"><div class="thumb">${media(p.image, c.colors, p.name)}</div><div><b>${esc(p.name)}</b><div class="small muted">${esc(p.category || 'Sem categoria')} · ${fmt(c.h, 1)} h
      ${c.missing ? ' · <span class="badge warn dot">falta filamento</span>' : ''}${!SELLABLE.includes(p.license) ? ' · <span class="badge bad dot">licença</span>' : ''}</div></div></div></td>
    <td class="num">${num(p.grams_real) > 0 ? `${fmt(c.est)} → <b>${fmt(c.real)}</b> g` : `${fmt(c.est)} g <span class="muted small">(projeto)</span>`}</td>
    <td class="num">${brl(c.cost)}</td><td class="num"><b>${brl(c.price)}</b></td>
    <td class="num" style="color:${c.profit < 0 ? 'var(--bad)' : 'inherit'}">${brl(c.profit)} <span class="muted small">(${fmt(c.realMargin)}%)</span></td>
    <td><label class="switch" title="Visível na loja"><input type="checkbox" data-act="pub" data-id="${esc(p.id)}" ${p.published ? 'checked' : ''} aria-label="Visível na loja: ${esc(p.name)}"><span></span></label></td>
    <td><div class="acts"><button class="btn ghost sm" data-act="sell" data-id="${esc(p.id)}">Vender</button><button class="btn sm" data-act="p-edit" data-id="${esc(p.id)}">Editar</button></div></td></tr>`).join('')}
  </tbody></table></div>`;
}
afterRender.produtos = () => {
  $('#pq').addEventListener('input', e => { ui.q = e.target.value; $('#plist').innerHTML = productTable(); });
  $('#pf').addEventListener('change', e => { ui.pfilter = e.target.value; $('#plist').innerHTML = productTable(); });
};
function filamentOptions(sel) {
  return `<option value="">Escolha o filamento</option>` + state.filaments.map(f => `<option value="${esc(f.id)}" ${f.id === sel ? 'selected' : ''}>${esc(f.name)}${f.in_stock ? '' : ' (sem estoque)'} · ${brl(f.price_kg)}/kg</option>`).join('');
}
const mline = l => `<div class="mline" data-line><select name="mf" aria-label="Filamento">${filamentOptions(l.filament_id)}</select><input name="mg" inputmode="decimal" placeholder="g" value="${esc(l.grams ?? '')}" aria-label="Gramas no projeto"><button type="button" class="icon-btn" data-act="mline-del" aria-label="Remover filamento">×</button></div>`;
function calcHTML(c, p) {
  const L = (a, b) => `<div><span>${a}</span><span>${b}</span></div>`;
  return `<div class="muted small">Preço de venda${num(p.price_manual) > 0 ? ' (definido por você)' : ' sugerido'}</div>
    <div class="tot">${brl(c.price)}</div>
    <div class="small">Lucro por peça: <b>${brl(c.profit)}</b> (${fmt(c.realMargin)}% sobre o custo) · ${brl(c.profitH)}/h</div>
    ${num(p.price_manual) > 0 ? `<div class="small muted">Sugerido pela margem: ${brl(c.suggested)}</div>` : ''}
    <div class="lines">
      ${L(`Filamento (${fmt(c.real, 1)} g${c.waste ? `, ${c.waste > 0 ? '+' : ''}${fmt(c.waste)}% vs projeto` : ''})`, brl(c.filament))}
      ${L(`Energia (${fmt(c.h, 1)} h)`, brl(c.energy))}
      ${L('Reserva para falhas', brl(c.risk))}
      ${L('Desgaste e manutenção', brl(c.printer))}
      ${L('Mão de obra', brl(c.labor))}
      ${L('Embalagem e extras', brl(c.other))}
      ${c.fee ? L('Taxa de venda', brl(c.fee)) : ''}
      <div style="border:0"><b>Custo total</b><b>${brl(c.cost)}</b></div>
    </div>
    ${c.missing ? '<span class="badge warn dot">Falta filamento para esta peça</span>' : ''}`;
}
function openProduct(p) {
  const isNew = !p?.id;
  p = p ? structuredClone(p) : { name: '', category: '', description: '', image: '', makerworld_url: '', license: 'nao_verificada', notes: '', materials: [{ filament_id: state.filaments[0]?.id || '', grams: '' }], grams_real: null, print_hours: '', labor_min: 10, extra_cost: 0, margin: null, price_manual: null, availability: 'Sob encomenda', published: false };
  if (!p.materials?.length) p.materials = [{ filament_id: '', grams: '' }];
  const cats = [...new Set(state.products.map(x => x.category).filter(Boolean))];
  openModal(isNew ? 'Nova peça' : 'Editar peça', `<form id="pform" class="pform" novalidate>
    <div>
      <fieldset><legend>Peça</legend>
        <label class="f">Nome<input name="name" required value="${esc(p.name)}"></label>
        <div class="grid2"><label class="f">Categoria<input name="category" list="cats" value="${esc(p.category)}"><datalist id="cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
          <label class="f">Disponibilidade<select name="availability">${AVAIL.map(a => `<option ${a === p.availability ? 'selected' : ''}>${a}</option>`).join('')}</select></label></div>
        <label class="f">Descrição para a loja<textarea name="description">${esc(p.description)}</textarea></label>
        <div class="grid2"><div class="imgprev" id="imgprev">${media(p.image, calc(p).colors, p.name)}</div>
          <div style="display:grid;gap:10px;align-content:start"><label class="f">Foto<input type="file" accept="image/*" id="imgfile"><span class="h">A foto é reduzida automaticamente.</span></label>
          <label class="f">ou link da imagem<input name="image" value="${esc(p.image?.startsWith('data:') ? '' : p.image)}" placeholder="https://…"></label>
          <input type="hidden" name="imagedata" value="${esc(p.image?.startsWith('data:') ? p.image : '')}">
          ${p.image ? '<button type="button" class="btn ghost sm" data-act="img-clear">Remover foto</button>' : ''}</div></div>
        <label class="check"><input type="checkbox" name="published" ${p.published ? 'checked' : ''}> Visível na loja</label>
      </fieldset>
      <fieldset><legend>Impressão</legend>
        <div class="f" style="font-size:14px;font-weight:500">Filamentos e gramas do projeto (MakerWorld)</div>
        <div id="mlines" style="display:grid;gap:8px">${p.materials.map(mline).join('')}</div>
        <button type="button" class="btn ghost sm" data-act="mline-add" style="justify-self:start">+ Filamento</button>
        <div class="grid3">
          <label class="f">Peso real (g)<input name="grams_real" inputmode="decimal" value="${esc(p.grams_real ?? '')}" placeholder="pesado na balança"><span class="h">Inclua torre e purgas.</span></label>
          <label class="f">Tempo de impressão (h)<input name="print_hours" inputmode="decimal" value="${esc(p.print_hours)}" placeholder="ex.: 3,5"></label>
          <label class="f">Acabamento (min)<input name="labor_min" inputmode="decimal" value="${esc(p.labor_min)}"></label>
        </div>
        <label class="f">Outros custos desta peça (R$)<input name="extra_cost" inputmode="decimal" value="${esc(p.extra_cost)}"><span class="h">Ímãs, argolas, LED, tinta…</span></label>
      </fieldset>
      <fieldset><legend>Preço</legend>
        <div class="grid2"><label class="f">Margem desta peça (%)<input name="margin" inputmode="decimal" value="${esc(p.margin ?? '')}" placeholder="padrão: ${fmt(state.settings.margin)}%"></label>
        <label class="f">Preço fixo (R$)<input name="price_manual" inputmode="decimal" value="${esc(p.price_manual ?? '')}" placeholder="deixe vazio para usar o sugerido"></label></div>
      </fieldset>
      <fieldset><legend>Licença e origem (só você vê)</legend>
        <label class="f">Link do projeto<input name="makerworld_url" value="${esc(p.makerworld_url)}" placeholder="https://makerworld.com/…"></label>
        <label class="f">Licença<select name="license">${Object.entries(LICENSES).map(([k, v]) => `<option value="${k}" ${k === p.license ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="f">Anotações<textarea name="notes" placeholder="Autor, condições da licença, configurações de impressão…">${esc(p.notes)}</textarea></label>
      </fieldset>
    </div>
    <aside class="calc" id="calc" aria-live="polite">${calcHTML(calc(p), p)}</aside>
  </form>`, `${isNew ? '' : `<button class="btn danger" data-act="del" data-t="products" data-id="${esc(p.id)}">Excluir</button>`}<button class="btn ghost" data-act="close">Cancelar</button><button class="btn" data-act="p-save" data-id="${esc(p.id || '')}">Salvar</button>`);
  const form = $('#pform');
  const upd = () => { const d = readProduct(form, p); $('#calc').innerHTML = calcHTML(calc(d), d); };
  form.addEventListener('input', upd); form.addEventListener('change', upd);
  $('#imgfile').addEventListener('change', async e => {
    const file = e.target.files[0]; if (!file) return;
    try { const data = await shrinkImage(file); form.imagedata.value = data; form.image.value = ''; $('#imgprev').innerHTML = `<img src="${data}" alt="">`; }
    catch { toast('Não consegui ler essa imagem.', true); }
  });
  form.image.addEventListener('change', () => { if (form.image.value) { form.imagedata.value = ''; $('#imgprev').innerHTML = `<img src="${esc(form.image.value)}" alt="">`; } });
}
function readProduct(form, base = {}) {
  const fd = new FormData(form), g = k => fd.get(k) ?? '';
  return {
    ...base, name: g('name'), category: g('category'), availability: g('availability'), description: g('description'),
    image: g('imagedata') || g('image').trim(), published: form.published.checked,
    materials: $$('[data-line]', form).map(l => ({ filament_id: $('select', l).value, grams: $('input', l).value })),
    grams_real: g('grams_real'), print_hours: g('print_hours'), labor_min: g('labor_min'), extra_cost: g('extra_cost'),
    margin: g('margin'), price_manual: g('price_manual'), makerworld_url: g('makerworld_url'), license: g('license'), notes: g('notes')
  };
}
function shrinkImage(file, max = 900) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.8)); };
    img.onerror = rej; img.src = url;
  });
}
function openSell(p) {
  const c = calc(p);
  openModal(`Vender: ${p.name}`, `<form id="sform" style="display:grid;gap:14px" novalidate>
    <div class="grid2"><label class="f">Quantidade<input name="qty" inputmode="numeric" value="1"></label><label class="f">Preço unitário (R$)<input name="price" inputmode="decimal" value="${fmt(c.price, 2)}"></label></div>
    <label class="f">Data<input type="date" name="date" value="${todayStr()}"></label>
    <label class="check"><input type="checkbox" name="deduct" checked> Descontar ${fmt(c.real)} g por peça do estoque de filamento</label>
    <p class="small muted" id="stot"></p></form>`, `<button class="btn ghost" data-act="close">Cancelar</button><button class="btn" data-act="sell-save" data-id="${esc(p.id)}">Registrar venda</button>`, true);
  const f = $('#sform'), t = () => { $('#stot').textContent = `Total: ${brl(num(f.qty.value) * num(f.price.value))} · lucro estimado ${brl(num(f.qty.value) * (num(f.price.value) * (1 - num(state.settings.fee) / 100) - c.cost))}`; };
  f.addEventListener('input', t); t();
}

// ---------- calculadora rápida ----------
// "4h54m", "4h54", "4:54", "4,9" ou "294min" → horas
function parseHours(v) {
  const t = String(v ?? '').trim().toLowerCase().replace(/\s/g, '');
  if (!t) return 0;
  let m = t.match(/^(?:(\d+(?:[.,]\d+)?)h)?(?:(\d+(?:[.,]\d+)?)m(?:in)?)?$/);
  if (m && (m[1] || m[2])) return num(m[1] || 0) + num(m[2] || 0) / 60;
  m = t.match(/^(\d+):(\d{1,2})$/); if (m) return num(m[1]) + num(m[2]) / 60;
  return num(t);
}
const CALC_KEY = 'estudio3d.calc';
const calcBlank = () => ({ name: '', materials: [{ filament_id: state.filaments.find(f => f.in_stock)?.id || state.filaments[0]?.id || '', grams: '' }], grams_real: '', time: '', labor_min: 10, extra_cost: 0, qty: 1, margin: '', price_manual: '' });
function calcDraft() {
  if (!ui.calc) { try { ui.calc = JSON.parse(localStorage.getItem(CALC_KEY)) || null; } catch { ui.calc = null; } }
  if (!ui.calc?.materials?.length) ui.calc = { ...calcBlank(), ...(ui.calc || {}), materials: calcBlank().materials };
  return ui.calc;
}
function readCalc(form) {
  const fd = new FormData(form), g = k => fd.get(k) ?? '';
  return { name: g('name'), materials: $$('[data-line]', form).map(l => ({ filament_id: $('select', l).value, grams: $('input', l).value })),
    grams_real: g('grams_real'), time: g('time'), labor_min: g('labor_min'), extra_cost: g('extra_cost'), qty: g('qty'), margin: g('margin'), price_manual: g('price_manual') };
}
const calcPiece = d => ({ name: d.name, materials: d.materials, grams_real: d.grams_real, print_hours: parseHours(d.time), labor_min: d.labor_min, extra_cost: d.extra_cost, margin: d.margin, price_manual: d.price_manual });
function calcQuoteText(d, c) {
  const q = Math.max(1, Math.round(num(d.qty) || 1));
  return `${d.name || 'Peça personalizada'}${q > 1 ? ` (${q} unidades)` : ''}\n` +
    `Valor: ${brl(c.price)}${q > 1 ? ` cada · total ${brl(c.price * q)}` : ''}\n` +
    `Prazo de impressão: cerca de ${fmt(c.h * q, 1)} h`;
}
function calcResult(d) {
  const c = calc(calcPiece(d)), q = Math.max(1, Math.round(num(d.qty) || 1));
  const none = !(c.est > 0) && !(num(d.grams_real) > 0);
  return none ? `<div class="muted small">Preencha o filamento, as gramas e o tempo para ver o custo.</div><div class="tot">${brl(0)}</div>`
    : calcHTML(c, calcPiece(d)) + (q > 1 ? `<div class="lines" style="margin-top:4px"><div><span>${q} unidades · custo</span><span>${brl(c.cost * q)}</span></div><div><span>${q} unidades · venda</span><span><b>${brl(c.price * q)}</b></span></div><div style="border:0"><span>${q} unidades · lucro</span><span>${brl(c.profit * q)}</span></div></div>` : '');
}
VIEWS.calculadora = () => {
  const d = calcDraft();
  return head('Calculadora de custo', 'Calcule o preço de uma peça sem cadastrar: escolha o filamento, as gramas e o tempo que o Bambu Studio mostra. Usa os mesmos valores de energia, desgaste, falhas e margem das Configurações.',
    `<button class="btn ghost" data-act="c-clear">Limpar</button>`) + `
  <form id="cform" class="pform" novalidate onsubmit="return false">
    <div class="panel" style="display:grid;gap:14px">
      <label class="f">Nome da peça (opcional)<input name="name" value="${esc(d.name)}" placeholder="ex.: Marcador de taça"></label>
      <div class="f" style="font-size:14px;font-weight:500">Filamentos e gramas</div>
      <div id="mlines" style="display:grid;gap:8px">${d.materials.map(mline).join('')}</div>
      <button type="button" class="btn ghost sm" data-act="mline-add" style="justify-self:start">+ Filamento</button>
      <div class="grid3">
        <label class="f">Tempo de impressão<input name="time" value="${esc(d.time)}" placeholder="ex.: 4h54m" autocomplete="off"><span class="h">Como aparece no Bambu: 4h54m, 4:54 ou 4,9</span></label>
        <label class="f">Peso real (g)<input name="grams_real" inputmode="decimal" value="${esc(d.grams_real)}" placeholder="opcional"><span class="h">Com torre e purgas, se souber.</span></label>
        <label class="f">Acabamento (min)<input name="labor_min" inputmode="decimal" value="${esc(d.labor_min)}"><span class="h">Tirar suporte, lixar, montar.</span></label>
      </div>
      <div class="grid3">
        <label class="f">Outros custos (R$)<input name="extra_cost" inputmode="decimal" value="${esc(d.extra_cost)}"><span class="h">Ímã, argola, tag…</span></label>
        <label class="f">Quantidade<input name="qty" inputmode="numeric" value="${esc(d.qty)}"><span class="h">Peças iguais no pedido.</span></label>
        <label class="f">Margem (%)<input name="margin" inputmode="decimal" value="${esc(d.margin)}" placeholder="padrão: ${fmt(state.settings.margin)}%"><span class="h">Lucro sobre o custo.</span></label>
      </div>
      <label class="f">Preço que você quer cobrar (R$)<input name="price_manual" inputmode="decimal" value="${esc(d.price_manual)}" placeholder="vazio = usa o preço sugerido"><span class="h">Preencha para ver o lucro de um preço já combinado.</span></label>
      <div class="acts" style="justify-content:flex-start;flex-wrap:wrap">
        <button type="button" class="btn" data-act="c-save">Salvar como peça</button>
        <button type="button" class="btn ghost" data-act="c-copy">Copiar orçamento</button>
      </div>
    </div>
    <aside class="calc" id="calc" aria-live="polite">${calcResult(d)}</aside>
  </form>`;
};
afterRender.calculadora = () => {
  const form = $('#cform');
  const upd = () => { ui.calc = readCalc(form); try { localStorage.setItem(CALC_KEY, JSON.stringify(ui.calc)); } catch {} $('#calc').innerHTML = calcResult(ui.calc); };
  form.addEventListener('input', upd); form.addEventListener('change', upd);
};

// ---------- pedidos ----------
async function deductStock(p, qty) {
  const c = calc(p); if (!(c.est > 0)) return;
  const k = c.real / c.est;
  for (const l of p.materials || []) { const fl = fil(l.filament_id); if (fl) await store.upsert('filaments', { ...fl, remaining_g: Math.max(0, r2(num(fl.remaining_g) - num(l.grams) * k * qty)) }); }
  state.filaments = await store.list('filaments');
}
function needs(p, qty) {
  if (!p) return [];
  const c = calc(p), k = c.est > 0 ? c.real / c.est : 1, out = [];
  for (const l of p.materials || []) {
    const f = fil(l.filament_id), g = num(l.grams) * k * qty;
    if (!f) out.push('filamento não cadastrado'); else if (!f.in_stock || num(f.remaining_g) < g) out.push(`${f.name}: precisa ${fmt(g)} g, tem ${fmt(num(f.remaining_g))} g`);
  }
  return out;
}
const oTotal = o => num(o.unit_price) * num(o.qty);
const waDigits = v => { let d = String(v || '').replace(/\D/g, ''); if (d.length === 10 || d.length === 11) d = '55' + d; return d; };
function waMsg(o) {
  const nome = o.customer.split(' ')[0], item = `${o.qty}x ${o.product_name}${o.color ? ` (${o.color})` : ''}`, loja = state.settings.store_name;
  return {
    novo: `Olá, ${nome}! Recebemos seu pedido na ${loja}: ${item}, total ${brl(oTotal(o))}. Assim que o pagamento for confirmado, ele entra na fila de impressão.`,
    pago: `Oi, ${nome}! Pagamento confirmado ✅ Seu pedido (${item}) já está na fila de impressão.`,
    imprimindo: `Oi, ${nome}! Seu pedido (${item}) acabou de entrar na impressora 🖨️ Te aviso quando ficar pronto.`,
    pronto: `Oi, ${nome}! Seu pedido (${item}) está pronto 🎉 Vamos combinar a entrega?`,
    enviado: `Oi, ${nome}! Seu pedido (${item}) foi enviado 📦 Qualquer coisa é só chamar.`,
    cancelado: `Oi, ${nome}! Seu pedido (${item}) foi cancelado. Se quiser, é só chamar para refazer.`
  }[o.status];
}
// Ao chegar em "pronto" (ou depois), lança a venda e desconta o filamento uma única vez.
async function applyOrder(o) {
  const p = state.products.find(x => x.id === o.product_id);
  const done = ['pronto', 'enviado'].includes(o.status);
  if (done && !o.transaction_id && oTotal(o) > 0) {
    const tx = await store.upsert('transactions', { date: todayStr(), kind: 'receita', category: 'Venda', description: `${o.qty}x ${o.product_name} – ${o.customer}`, amount: r2(oTotal(o)), product_id: o.product_id || null });
    o.transaction_id = tx.id; state.transactions = await store.list('transactions');
  }
  if (done && !o.stock_deducted && p) { await deductStock(p, num(o.qty)); o.stock_deducted = true; }
  o.updated_at = new Date().toISOString();
  const { id, customer, contact, product_id, product_name, qty, color, unit_price, status, due_date, notes, transaction_id, stock_deducted, updated_at } = o;
  return save('orders', { id, customer, contact, product_id: product_id || null, product_name, qty: Math.max(1, Math.round(num(qty))), color, unit_price: r2(num(unit_price)), status, due_date: due_date || null, notes, transaction_id: transaction_id || null, stock_deducted: !!stock_deducted, updated_at },
    status === 'pronto' ? 'Pedido pronto: venda lançada e estoque atualizado' : 'Pedido salvo');
}
VIEWS.pedidos = () => {
  const all = state.orders || [], f = ui.ofilter || 'abertos';
  const list = all.filter(o => f === 'todos' || (f === 'abertos' ? !['enviado', 'cancelado'].includes(o.status) : o.status === f))
    .sort((a, b) => OFLOW.indexOf(a.status) - OFLOW.indexOf(b.status) || String(a.due_date || '9').localeCompare(String(b.due_date || '9')));
  const count = k => all.filter(o => o.status === k).length, today = todayStr();
  const chips = [['abertos', `Em aberto (${all.filter(o => !['enviado', 'cancelado'].includes(o.status)).length})`], ...OFLOW.map(k => [k, `${OSTATUS[k][0]} (${count(k)})`]), ['cancelado', 'Cancelados'], ['todos', 'Todos']];
  return head('Pedidos', 'Do WhatsApp até a entrega. O botão <b>Imprimir</b> abre o projeto no MakerWorld (no celular, no Bambu Handy). Ao marcar <b>Pronto</b>, a venda entra em Finanças e o filamento sai do estoque.', `<button class="btn" data-act="o-new">Novo pedido</button>`) + `
  <div class="chips hscroll" role="group" aria-label="Filtrar pedidos" style="margin-top:0">${chips.map(([k, l]) => `<button class="chip" data-act="o-filter" data-v="${k}" aria-pressed="${k === f}">${l}</button>`).join('')}</div>
  ${list.length ? `<div class="fcards">${list.map(o => {
    const p = state.products.find(x => x.id === o.product_id), miss = ['novo', 'pago', 'imprimindo'].includes(o.status) ? needs(p, num(o.qty)) : [];
    const late = !['pronto', 'enviado', 'cancelado'].includes(o.status) && o.due_date && o.due_date < today;
    const nxt = OFLOW[OFLOW.indexOf(o.status) + 1], wa = waDigits(o.contact);
    return `<div class="fcard">
      <div style="display:flex;gap:12px;align-items:center"><div class="thumb">${media(p?.image, p ? calc(p).colors : [], o.product_name)}</div>
        <div style="flex:1"><h3>${esc(o.customer)}</h3><div class="small muted">${esc(o.qty)}x ${esc(o.product_name)}${o.color ? ' · ' + esc(o.color) : ''}</div></div>
        <span class="badge dot ${OSTATUS[o.status]?.[1] || ''}">${OSTATUS[o.status]?.[0] || esc(o.status)}</span></div>
      <div class="grid2 small"><div><span class="muted">Total</span><br><b>${brl(oTotal(o))}</b></div><div><span class="muted">Entrega</span><br><b style="color:${late ? 'var(--bad)' : 'inherit'}">${o.due_date ? dateBR(o.due_date) + (late ? ' · atrasado' : '') : '—'}</b></div></div>
      ${miss.length ? `<div class="small" style="color:var(--warn)">⚠ Falta filamento: ${esc(miss.join('; '))}</div>` : ''}
      ${o.notes ? `<div class="small muted">${esc(o.notes)}</div>` : ''}
      <div class="acts" style="justify-content:flex-start">
        ${['novo', 'pago', 'imprimindo'].includes(o.status) ? (p?.makerworld_url ? `<a class="btn orange sm" href="${esc(p.makerworld_url)}" target="_blank" rel="noopener">Imprimir</a>` : `<button class="btn orange sm" data-act="o-noprint">Imprimir</button>`) : ''}
        ${nxt && o.status !== 'cancelado' ? `<button class="btn sm" data-act="o-next" data-id="${esc(o.id)}">Marcar ${OSTATUS[nxt][0].toLowerCase()}</button>` : ''}
        ${wa ? `<a class="btn ghost sm" href="https://wa.me/${wa}?text=${encodeURIComponent(waMsg(o))}" target="_blank" rel="noopener">Avisar no WhatsApp</a>` : ''}
        <button class="btn ghost sm" data-act="o-edit" data-id="${esc(o.id)}">Editar</button></div></div>`;
  }).join('')}</div>` : `<div class="empty"><b>Nenhum pedido aqui.</b><span>Quando alguém pedir pelo WhatsApp, registre aqui em segundos.</span><button class="btn" data-act="o-new">Novo pedido</button></div>`}`;
};
function openOrder(o) {
  const isNew = !o;
  o = o ? { ...o } : { customer: '', contact: '', product_id: '', product_name: '', qty: 1, color: '', unit_price: '', status: 'novo', due_date: '', notes: '' };
  const colors = [...new Set(state.filaments.map(f => f.color).filter(Boolean))];
  openModal(isNew ? 'Novo pedido' : 'Editar pedido', `<form id="oform" style="display:grid;gap:14px" novalidate>
    <div class="grid2"><label class="f">Cliente<input name="customer" value="${esc(o.customer)}" required></label>
      <label class="f">WhatsApp<input name="contact" inputmode="tel" value="${esc(o.contact)}" placeholder="11 99999-8888"></label></div>
    <label class="f">Peça<select name="product_id"><option value="">Escolha a peça</option>${state.products.map(p => `<option value="${esc(p.id)}" ${p.id === o.product_id ? 'selected' : ''}>${esc(p.name)} · ${brl(calc(p).price)}</option>`).join('')}</select></label>
    <div class="grid3"><label class="f">Quantidade<input name="qty" inputmode="numeric" value="${esc(o.qty)}"></label>
      <label class="f">Preço unitário (R$)<input name="unit_price" inputmode="decimal" value="${o.unit_price === '' ? '' : fmt(num(o.unit_price), 2)}"></label>
      <label class="f">Cor<input name="color" list="ocolors" value="${esc(o.color)}"><datalist id="ocolors">${colors.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label></div>
    <div class="grid2"><label class="f">Entrega até<input type="date" name="due_date" value="${esc(o.due_date || '')}"></label>
      <label class="f">Situação<select name="status">${Object.entries(OSTATUS).map(([k, [l]]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <label class="f">Observações<textarea name="notes" placeholder="Personalização, endereço, forma de pagamento…">${esc(o.notes)}</textarea></label>
    <p class="small" id="oinfo"></p></form>`,
    `${isNew ? '' : `<button class="btn danger" data-act="del" data-t="orders" data-id="${esc(o.id)}">Excluir</button>`}<button class="btn ghost" data-act="close">Cancelar</button><button class="btn" data-act="o-save" data-id="${esc(o.id || '')}">Salvar</button>`, true);
  const form = $('#oform');
  const info = () => {
    const p = state.products.find(x => x.id === form.product_id.value), qty = Math.max(1, Math.round(num(form.qty.value)));
    const miss = needs(p, qty), total = qty * num(form.unit_price.value);
    $('#oinfo').innerHTML = p ? `Total <b>${brl(total)}</b> · lucro estimado <b>${brl(qty * (num(form.unit_price.value) * (1 - num(state.settings.fee) / 100) - calc(p).cost))}</b>${miss.length ? `<br><span style="color:var(--warn)">⚠ Falta filamento: ${esc(miss.join('; '))}</span>` : ''}` : '';
  };
  form.product_id.addEventListener('change', () => { const p = state.products.find(x => x.id === form.product_id.value); if (p) form.unit_price.value = fmt(calc(p).price, 2); info(); });
  form.addEventListener('input', info); info();
}
afterRender.pedidos = () => {};

// ---------- pedidos personalizados (sob medida) ----------
const reqWaMsg = r => {
  const nome = String(r.name || '').split(' ')[0], loja = state.settings.store_name;
  if (r.status === 'orcado' && num(r.quote) > 0) return `Olá, ${nome}! Vi seu pedido personalizado na ${loja}. Dá para fazer sim 😊 O orçamento fica em ${brl(num(r.quote))}${num(r.qty) > 1 ? ` (${r.qty} unidades)` : ''}.${r.admin_notes ? ' ' + r.admin_notes : ''} Posso seguir com o pedido?`;
  if (r.status === 'recusado') return `Olá, ${nome}! Obrigado pelo pedido na ${loja}. Infelizmente essa peça não dá para fazermos agora.${r.admin_notes ? ' ' + r.admin_notes : ''}`;
  return `Olá, ${nome}! Recebi seu pedido personalizado na ${loja}: "${String(r.description || '').slice(0, 120)}". Vou avaliar e já te passo o orçamento.`;
};
VIEWS.personalizados = () => {
  const all = state.custom_requests || [], f = ui.rfilter || 'abertos';
  const list = all.filter(r => f === 'todos' || (f === 'abertos' ? ['novo', 'orcado'].includes(r.status) : r.status === f));
  const count = k => all.filter(r => r.status === k).length;
  const chips = [['abertos', `Em aberto (${count('novo') + count('orcado')})`], ...Object.entries(RSTATUS).map(([k, [l]]) => [k, `${l} (${count(k)})`]), ['todos', 'Todos']];
  return head('Sob medida', 'Pedidos personalizados que os clientes mandam pela loja, com descrição e fotos de referência. Responda com o orçamento e, se aceitarem, transforme em pedido com um toque.') + `
  <div class="chips hscroll" role="group" aria-label="Filtrar pedidos personalizados" style="margin-top:0">${chips.map(([k, l]) => `<button class="chip" data-act="r-filter" data-v="${k}" aria-pressed="${k === f}">${l}</button>`).join('')}</div>
  ${list.length ? `<div class="fcards">${list.map(r => {
    const wa = waDigits(r.contact);
    return `<div class="fcard">
      <div style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1"><h3>${esc(r.name)}</h3><div class="small muted">${new Date(r.created_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · ${esc(r.contact)}</div></div>
        <span class="badge dot ${RSTATUS[r.status]?.[1] || ''}">${RSTATUS[r.status]?.[0] || esc(r.status)}</span></div>
      ${(r.photo_paths || []).length ? `<div class="req-photos" data-rid="${esc(r.id)}">${r.photo_paths.map(() => '<a class="ph-wait" target="_blank" rel="noopener"><span class="spin"></span></a>').join('')}</div>` : '<div class="small muted">Sem foto</div>'}
      <p style="margin:0;white-space:pre-wrap">${esc(r.description)}</p>
      <div class="grid2 small"><div><span class="muted">Quantidade</span><br><b>${esc(r.qty)}</b></div><div><span class="muted">Para quando</span><br><b>${r.due_date ? dateBR(r.due_date) : '—'}</b></div>
        ${r.size ? `<div><span class="muted">Tamanho</span><br><b>${esc(r.size)}</b></div>` : ''}${r.colors ? `<div><span class="muted">Cores</span><br><b>${esc(r.colors)}</b></div>` : ''}
        ${num(r.quote) > 0 ? `<div><span class="muted">Orçamento</span><br><b>${brl(num(r.quote))}</b></div>` : ''}</div>
      ${r.admin_notes ? `<div class="small muted">Obs.: ${esc(r.admin_notes)}</div>` : ''}
      <div class="acts" style="justify-content:flex-start">
        ${wa ? `<a class="btn orange sm" href="https://wa.me/${wa}?text=${encodeURIComponent(reqWaMsg(r))}" target="_blank" rel="noopener">${r.status === 'orcado' ? 'Enviar orçamento' : 'Responder no WhatsApp'}</a>` : ''}
        ${['novo', 'orcado'].includes(r.status) ? `<button class="btn sm" data-act="r-quote" data-id="${esc(r.id)}">${r.status === 'orcado' ? 'Editar orçamento' : 'Orçar'}</button><button class="btn sm" data-act="r-order" data-id="${esc(r.id)}">Virar pedido</button>` : ''}
        ${r.status === 'novo' ? `<button class="btn ghost sm" data-act="r-refuse" data-id="${esc(r.id)}">Recusar</button>` : ''}
        <button class="btn danger sm" data-act="r-del" data-id="${esc(r.id)}">Excluir</button></div></div>`;
  }).join('')}</div>` : `<div class="empty"><b>Nenhum pedido personalizado aqui.</b><span>Quando um cliente enviar um pedido pela seção “Não achou o que queria?” da loja, ele aparece nesta tela com as fotos.</span></div>`}`;
};
afterRender.personalizados = async () => {
  for (const box of $$('.req-photos')) {
    const r = state.custom_requests.find(x => x.id === box.dataset.rid); if (!r) continue;
    try {
      const urls = await store.photoUrls(r.photo_paths);
      [...box.children].forEach((a, i) => { if (!urls[i]) return; a.href = urls[i]; a.className = ''; a.innerHTML = `<img src="${esc(urls[i])}" alt="Foto de referência ${i + 1} de ${esc(r.name)}" loading="lazy">`; });
    } catch (e) { box.innerHTML = `<span class="small muted">Não foi possível carregar as fotos (${esc(e.message || e)})</span>`; }
  }
};
function openQuote(r) {
  openModal('Orçamento', `<form id="qform" style="display:grid;gap:14px" novalidate>
    <p class="small muted" style="margin:0">${esc(r.name)} · ${esc(r.qty)} un. · ${esc(String(r.description).slice(0, 140))}</p>
    <label class="f">Valor total (R$)<input name="quote" inputmode="decimal" value="${num(r.quote) > 0 ? fmt(num(r.quote), 2) : ''}" required></label>
    <label class="f">Observação para o cliente <span class="h">(vai junto na mensagem)</span><textarea name="admin_notes" placeholder="ex.: fica pronto em 5 dias, na cor dourada">${esc(r.admin_notes || '')}</textarea></label></form>`,
    `<button class="btn ghost" data-act="close">Cancelar</button><button class="btn" data-act="r-quote-save" data-id="${esc(r.id)}">Salvar orçamento</button>`, true);
}
const reqRow = r => { const { id, name, contact, description, qty, size, colors, due_date, photo_paths, status, quote, admin_notes, order_id, created_at } = r; return { id, name, contact, description, qty, size, colors, due_date: due_date || null, photo_paths: photo_paths || [], status, quote: quote === '' || quote == null ? null : r2(num(quote)), admin_notes: admin_notes || null, order_id: order_id || null, created_at, updated_at: new Date().toISOString() }; };

// ---------- filamentos ----------
VIEWS.filamentos = () => head('Filamentos', 'Preço por quilo e quanto sobra em cada rolo. Peças com filamento em falta ficam sinalizadas.', `<button class="btn" data-act="f-new">Novo filamento</button>`) +
  (state.filaments.length ? `<div class="fcards">${state.filaments.map(f => {
    const rem = num(f.remaining_g), used = state.products.filter(p => (p.materials || []).some(m => m.filament_id === f.id)).length;
    return `<div class="fcard"><div class="spool"><svg class="spool-ico" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="21" fill="${esc(f.color_hex)}" stroke="var(--line)" stroke-width="2"/><circle cx="23" cy="23" r="13" fill="none" stroke="rgb(0 0 0/.18)" stroke-width="1" stroke-dasharray="2 2"/><circle cx="23" cy="23" r="7" fill="var(--surface)" stroke="var(--line)" stroke-width="2"/></svg>
      <div><h3>${esc(f.name)}</h3><div class="small muted">${esc([f.material, f.brand].filter(Boolean).join(' · '))}</div></div></div>
      <div class="grid2 small"><div><span class="muted">Preço</span><br><b>${brl(f.price_kg)}/kg</b></div><div><span class="muted">Por grama</span><br><b>${brl(num(f.price_kg) / 1000)}</b></div></div>
      <div class="small"><div style="display:flex;justify-content:space-between"><span>Restante</span><b>${fmt(rem)} g</b></div><div class="meter"><i style="width:${Math.min(100, rem / 10)}%;background:${rem < 200 ? 'var(--bad)' : 'var(--ink)'}"></i></div></div>
      <div style="display:flex;gap:8px;align-items:center;justify-content:space-between"><span class="badge dot ${f.in_stock ? 'ok' : 'bad'}">${f.in_stock ? 'Em estoque' : 'Sem estoque'}</span><span class="small muted">${used} peça${used === 1 ? '' : 's'}</span><button class="btn sm" data-act="f-edit" data-id="${esc(f.id)}">Editar</button></div></div>`;
  }).join('')}</div>` : `<div class="empty"><b>Nenhum filamento cadastrado.</b><button class="btn" data-act="f-new">Cadastrar filamento</button></div>`);
function openFilament(f) {
  const isNew = !f; f = f || { name: '', material: 'PLA', color: '', color_hex: '#ff5a1f', brand: '', price_kg: '', remaining_g: 1000, in_stock: true };
  openModal(isNew ? 'Novo filamento' : 'Editar filamento', `<form id="fform" style="display:grid;gap:14px" novalidate>
    <label class="f">Nome<input name="name" value="${esc(f.name)}" placeholder="ex.: PLA Preto" required></label>
    <div class="grid2"><label class="f">Material<input name="material" list="mats" value="${esc(f.material)}"><datalist id="mats">${['PLA', 'PLA Silk', 'PLA Matte', 'PETG', 'ABS', 'ASA', 'TPU'].map(m => `<option value="${m}">`).join('')}</datalist></label><label class="f">Marca<input name="brand" value="${esc(f.brand)}"></label></div>
    <div class="grid2"><label class="f">Cor<input name="color" value="${esc(f.color)}"></label><label class="f">Tom<input type="color" name="color_hex" value="${esc(f.color_hex || '#888888')}"></label></div>
    <div class="grid2"><label class="f">Preço do rolo por kg (R$)<input name="price_kg" inputmode="decimal" value="${esc(f.price_kg)}"></label><label class="f">Restante (g)<input name="remaining_g" inputmode="decimal" value="${esc(f.remaining_g)}"></label></div>
    <label class="check"><input type="checkbox" name="in_stock" ${f.in_stock ? 'checked' : ''}> Tenho em estoque</label></form>`,
    `${isNew ? '' : `<button class="btn danger" data-act="del" data-t="filaments" data-id="${esc(f.id)}">Excluir</button>`}<button class="btn ghost" data-act="close">Cancelar</button><button class="btn" data-act="f-save" data-id="${esc(f.id || '')}">Salvar</button>`, true);
}

// ---------- finanças ----------
VIEWS.financas = () => {
  const F = finance(), m = ui.finMonth, b = F.by[m] || { r: 0, d: 0, i: 0 };
  const list = state.transactions.filter(t => ui.finAll || monthKey(t.date) === m).sort((a, c) => String(c.date).localeCompare(String(a.date)));
  const cats = {}; for (const t of list) if (t.kind === 'despesa') cats[t.category || 'Outros'] = (cats[t.category || 'Outros'] || 0) + num(t.amount);
  const catArr = Object.entries(cats).sort((a, c) => c[1] - a[1]), maxC = Math.max(1, ...catArr.map(c => c[1]));
  return head('Finanças', 'Receitas, despesas e investimentos. Lance a compra da impressora e acessórios como <b>investimento</b> para calcular o payback.', `<button class="btn" data-act="tx-new">Novo lançamento</button>`) + `
  <div class="toolbar"><input type="month" id="fm" value="${esc(m)}" aria-label="Mês" ${ui.finAll ? 'disabled' : ''}><label class="check"><input type="checkbox" id="fall" ${ui.finAll ? 'checked' : ''}> Ver tudo</label></div>
  <div class="kpis">${ui.finAll ? kpi('Receitas', brl(F.rec)) + kpi('Despesas', brl(F.desp)) + kpi('Investimentos', brl(F.inv)) + kpi('Saldo operacional', brl(F.net)) :
    kpi('Receitas', brl(b.r)) + kpi('Despesas', brl(b.d)) + kpi('Investimentos', brl(b.i)) + kpi('Lucro do mês', brl(b.r - b.d))}</div>
  <div class="cols"><div class="panel" style="padding:6px 10px">
    ${list.length ? `<table class="stack"><thead><tr><th>Data</th><th>Descrição</th><th>Tipo</th><th class="num">Valor</th><th></th></tr></thead><tbody>${list.map(t => `<tr>
      <td class="nowrap">${dateBR(t.date)}</td><td><b>${esc(t.description || t.category)}</b><div class="small muted">${esc(t.category || '')}</div></td>
      <td><span class="badge dot ${KIND[t.kind]?.[1]}">${KIND[t.kind]?.[0] || esc(t.kind)}</span></td>
      <td class="num" style="color:${t.kind === 'receita' ? 'var(--ok)' : 'inherit'}">${t.kind === 'receita' ? '+' : '−'} ${brl(t.amount)}</td>
      <td><div class="acts"><button class="btn ghost sm" data-act="tx-edit" data-id="${esc(t.id)}">Editar</button></div></td></tr>`).join('')}</tbody></table>`
    : `<div class="empty" style="margin:10px 0">Nenhum lançamento ${ui.finAll ? '' : 'neste mês'}.</div>`}</div>
    <div class="panel"><h3>Para onde foi o dinheiro</h3>${catArr.length ? `<div class="rows">${catArr.map(([k, v]) => `<div class="row-bar"><span>${esc(k)}</span><b class="num">${brl(v)}</b><div class="track"><i style="width:${v / maxC * 100}%;background:var(--muted)"></i></div></div>`).join('')}</div>` : '<p class="muted">Sem despesas no período.</p>'}</div></div>`;
};
afterRender.financas = () => {
  $('#fm').addEventListener('change', e => { if (e.target.value) { ui.finMonth = e.target.value; renderAdmin('financas'); } });
  $('#fall').addEventListener('change', e => { ui.finAll = e.target.checked; renderAdmin('financas'); });
};
function openTx(t) {
  const isNew = !t; t = t || { date: todayStr(), kind: 'receita', category: 'Venda', description: '', amount: '', product_id: null };
  openModal(isNew ? 'Novo lançamento' : 'Editar lançamento', `<form id="tform" style="display:grid;gap:14px" novalidate>
    <div class="chips" role="radiogroup" aria-label="Tipo" style="margin:0">${Object.entries(KIND).map(([k, [l]]) => `<label class="chip" style="display:flex;gap:8px;align-items:center"><input type="radio" name="kind" value="${k}" ${t.kind === k ? 'checked' : ''} style="width:18px;height:18px;min-height:0">${l}</label>`).join('')}</div>
    <div class="grid2"><label class="f">Valor (R$)<input name="amount" inputmode="decimal" value="${esc(t.amount === '' ? '' : fmt(num(t.amount), 2))}" required></label><label class="f">Data<input type="date" name="date" value="${esc(t.date)}"></label></div>
    <label class="f">Categoria<input name="category" list="txc" value="${esc(t.category)}"><datalist id="txc">${TX_CATS.map(c => `<option value="${c}">`).join('')}</datalist></label>
    <label class="f">Descrição<input name="description" value="${esc(t.description)}" placeholder="ex.: 2x Vaso espiral"></label></form>`,
    `${isNew ? '' : `<button class="btn danger" data-act="del" data-t="transactions" data-id="${esc(t.id)}">Excluir</button>`}<button class="btn ghost" data-act="close">Cancelar</button><button class="btn" data-act="tx-save" data-id="${esc(t.id || '')}" data-pid="${esc(t.product_id || '')}">Salvar</button>`, true);
}

// ---------- tendências ----------
const TREND_CATS = ['Decoração', 'Natal', 'Brinquedos', 'Utilidades', 'Personalizados', 'Geral'];
const TREND_GCAT = { 'Decoração': 11, 'Natal': 11 }; // 11 = categoria "Casa e jardim" no Google Trends
const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
const gtrends = (terms, cat) => `https://trends.google.com/trends/explore?geo=${ui.geo}&date=today%203-m${TREND_GCAT[cat] ? '&cat=' + TREND_GCAT[cat] : ''}&q=${terms.slice(0, 5).map(encodeURIComponent).join(',')}`;
const trendLinks = t => {
  const q = encodeURIComponent(t.term);
  return [['Google Trends', gtrends([t.term], t.category)], ['MakerWorld', `https://makerworld.com/pt/search/models?keyword=${q}`], ['Preços no Mercado Livre', `https://lista.mercadolivre.com.br/${encodeURIComponent(t.term.trim().replace(/\s+/g, '-'))}`]];
};
const compareHref = () => gtrends([...ui.compare], ui.tcat);
const shownTrends = () => [...state.trends].filter(t => ui.tcat === 'Todas' || (t.category || 'Geral') === ui.tcat).sort((a, b) => num(b.interest) - num(a.interest));
VIEWS.tendencias = () => {
  const list = shownTrends(), cats = ['Todas', ...TREND_CATS.filter(c => state.trends.some(t => (t.category || 'Geral') === c))];
  if (!cats.includes(ui.tcat)) ui.tcat = 'Todas';
  const top = list.slice(0, 5).map(t => t.term);
  return head('Tendências', 'Acompanhe o que as pessoas estão procurando. Filtre por categoria e região, abra no Google Trends para ver o interesse real e anote a nota de 0 a 100 aqui.',
  `<a class="btn ghost" href="https://trends.google.com/trending?geo=${ui.geo}" target="_blank" rel="noopener">Em alta agora${ui.geo === 'BR' ? ' no Brasil' : ' em ' + ui.geo.slice(3)}</a>`) + `
  <form id="trform" class="toolbar"><input name="term" placeholder="Novo termo, ex.: vaso decorativo 3d" aria-label="Novo termo">
    <select name="category" aria-label="Categoria do termo" style="flex:0 1 170px">${TREND_CATS.map(c => `<option ${c === (ui.tcat === 'Todas' ? 'Decoração' : ui.tcat) ? 'selected' : ''}>${c}</option>`).join('')}</select>
    <button class="btn" type="submit">Adicionar</button></form>
  <div class="toolbar">
    <div class="chips" role="group" aria-label="Filtrar por categoria" style="margin:0;flex:1 1 auto">${cats.map(c => `<button class="chip" data-act="tr-filter" data-v="${esc(c)}" aria-pressed="${c === ui.tcat}">${esc(c)}</button>`).join('')}</div>
    <select id="tgeo" aria-label="Região" style="flex:0 1 160px"><option value="BR">Brasil todo</option>${UFS.map(u => `<option value="BR-${u}" ${ui.geo === 'BR-' + u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
  <div class="toolbar">
    ${ui.tcat !== 'Todas' && top.length > 1 ? `<a class="btn orange" href="${gtrends(top, ui.tcat)}" target="_blank" rel="noopener">Comparar top ${top.length} de ${esc(ui.tcat)}</a>` : ''}
    <a class="btn ghost ${ui.compare.size < 2 ? 'off' : ''}" id="cmp" href="${compareHref()}" target="_blank" rel="noopener">Comparar selecionados (${ui.compare.size})</a></div>
  <p class="small muted" style="margin:-4px 0 16px">${TREND_GCAT[ui.tcat] ? 'Em Decoração e Natal, o Google Trends abre já filtrado na categoria "Casa e jardim". ' : ''}Peça ao Claude para pesquisar tendências de uma categoria e atualizar esta lista.</p>
  ${list.length ? `<div class="fcards">${list.map(t => `<div class="trend">
    <div style="display:flex;justify-content:space-between;gap:10px;align-items:start"><div><h3>${esc(t.term)}</h3><div class="small muted">Atualizado em ${dateBR(String(t.updated_at || '').slice(0, 10))}</div></div><span class="score">${fmt(num(t.interest))}</span></div>
    <select data-act="tr-cat" data-id="${esc(t.id)}" aria-label="Categoria de ${esc(t.term)}">${TREND_CATS.map(c => `<option ${c === (t.category || 'Geral') ? 'selected' : ''}>${c}</option>`).join('')}</select>
    <input type="range" min="0" max="100" value="${num(t.interest)}" data-act="tr-score" data-id="${esc(t.id)}" aria-label="Interesse de 0 a 100 para ${esc(t.term)}">
    <textarea data-act="tr-notes" data-id="${esc(t.id)}" placeholder="Anotações: época de pico, preço praticado, ideias…" aria-label="Anotações">${esc(t.notes)}</textarea>
    <div class="links">${trendLinks(t).map(([l, h]) => `<a class="btn ghost sm" href="${h}" target="_blank" rel="noopener">${l}</a>`).join('')}</div>
    <div style="display:flex;gap:8px;justify-content:space-between;align-items:center;flex-wrap:wrap"><label class="check small"><input type="checkbox" data-act="tr-cmp" data-term="${esc(t.term)}" ${ui.compare.has(t.term) ? 'checked' : ''}> Comparar</label>
      <span style="display:flex;gap:6px"><button class="btn ghost sm" data-act="tr-idea" data-term="${esc(t.term)}">Virar peça</button><button class="btn danger sm" data-act="del" data-t="trends" data-id="${esc(t.id)}">Excluir</button></span></div></div>`).join('')}</div>`
  : '<div class="empty">Nenhum termo nesta categoria ainda.</div>'}`;
};
afterRender.tendencias = () => {
  $('#trform').addEventListener('submit', async e => {
    e.preventDefault(); const term = e.target.term.value.trim(); if (!term) return;
    if (await save('trends', { term, category: e.target.category.value, interest: 0, notes: '', updated_at: new Date().toISOString() }, 'Termo adicionado')) renderAdmin('tendencias');
  });
  $('#tgeo').value = ui.geo;
  $('#tgeo').addEventListener('change', e => { ui.geo = e.target.value; lsSet('estudio3d:geo', ui.geo); renderAdmin('tendencias'); });
  for (const el of $$('[data-act=tr-score]')) el.addEventListener('input', () => { el.closest('.trend').querySelector('.score').textContent = el.value; });
};

// ---------- configurações ----------
VIEWS.config = () => {
  const s = state.settings, F = (k, l, h = '', type = 'text', extra = '') => `<label class="f">${l}<input name="${k}" ${type === 'text' ? 'inputmode="decimal"' : `type="${type}"`} value="${esc(type === 'text' ? fmt(num(s[k]), 2) : s[k])}" ${extra}>${h ? `<span class="h">${h}</span>` : ''}</label>`;
  return head('Configurações', 'Os valores daqui entram no cálculo de todas as peças. Ao salvar, os preços da loja são recalculados.') + `
  <form id="cform" novalidate>
    <fieldset><legend>Loja</legend><div class="grid2">
      <label class="f">Nome da loja<input name="store_name" value="${esc(s.store_name)}"></label>
      <label class="f">WhatsApp com DDI e DDD<input name="whatsapp" inputmode="tel" value="${esc(s.whatsapp)}" placeholder="5511999998888"></label></div>
      <label class="f">Frase de destaque<input name="tagline" value="${esc(s.tagline)}"></label>
      <label class="f">Instagram<input name="instagram" value="${esc(s.instagram)}" placeholder="@sualoja"></label></fieldset>
    <fieldset><legend>Impressora</legend><div class="grid3">
      ${F('printer_cost', 'Valor pago (R$)')}${F('lifespan_h', 'Vida útil estimada (h)', 'Para diluir o valor da máquina.')}${F('power_w', 'Consumo médio (W)', 'Média durante a impressão.')}</div>
      ${F('maint_h', 'Manutenção por hora (R$)', 'Bico, PTFE, correias, lubrificação…')}
      <p class="small muted" id="hourcost"></p></fieldset>
    <fieldset><legend>Operação</legend><div class="grid3">
      ${F('kwh', 'Energia (R$ por kWh)', 'Veja na sua conta de luz.')}${F('failure', 'Reserva para falhas (%)', 'Sobre filamento e energia.')}${F('packaging', 'Embalagem por peça (R$)')}</div>
      <div class="grid2">${F('labor_h', 'Sua hora de trabalho (R$)', 'Usada no tempo de acabamento.')}${F('fee', 'Taxa de venda (%)', 'Maquininha, marketplace… 0 se não houver.')}</div></fieldset>
    <fieldset><legend>Preço</legend><div class="grid2">${F('margin', 'Margem padrão sobre o custo (%)', '100% = preço é o dobro do custo.')}
      <label class="check"><input type="checkbox" name="round" ${s.round ? 'checked' : ''}> Arredondar preços para ,90</label></div></fieldset>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" type="submit">Salvar configurações</button></div>
  </form>
  <fieldset style="margin-top:24px"><legend>Dados</legend>
    <p class="small muted">Faça uma cópia de segurança de tudo ou leve os dados do modo local para o Supabase.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn ghost" data-act="export">Baixar cópia (JSON)</button><button class="btn ghost" data-act="copy-json">Copiar dados</button>
      <label class="btn ghost">Importar JSON<input type="file" accept="application/json" id="imp" hidden></label>
      ${store.mode === 'local' ? '<button class="btn danger" data-act="wipe">Apagar tudo e começar do zero</button><button class="btn ghost" data-act="sample">Restaurar exemplo</button>' : ''}</div></fieldset>`;
};
function readSettings(form) {
  const fd = new FormData(form), s = { ...state.settings };
  for (const k of ['printer_cost', 'lifespan_h', 'power_w', 'maint_h', 'kwh', 'failure', 'packaging', 'labor_h', 'fee', 'margin']) s[k] = num(fd.get(k));
  for (const k of ['store_name', 'whatsapp', 'tagline', 'instagram']) s[k] = String(fd.get(k) || '').trim();
  s.round = form.round.checked; return s;
}
afterRender.config = () => {
  const form = $('#cform');
  const hc = () => { const s = readSettings(form); $('#hourcost').innerHTML = `Custo fixo por hora de impressão: <b>${brl(num(s.printer_cost) / Math.max(1, num(s.lifespan_h)) + num(s.maint_h) + num(s.power_w) / 1000 * num(s.kwh))}</b> (desgaste + manutenção + energia).`; };
  form.addEventListener('input', hc); hc();
  form.addEventListener('submit', async e => {
    e.preventDefault();
    try { const s = readSettings(form); await store.saveSettings(s); state.settings = s; await syncPrices(); toast('Configurações salvas e preços recalculados'); renderAdmin('config'); }
    catch (err) { toast(errMsg(err), true); }
  });
  $('#imp').addEventListener('change', async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const d = JSON.parse(await file.text());
      if (store.mode === 'local') store.reset({ settings: { ...DEFAULTS, ...d.settings }, filaments: d.filaments || [], products: d.products || [], transactions: d.transactions || [], trends: d.trends || [] });
      else { if (d.settings) await store.saveSettings({ ...DEFAULTS, ...d.settings }); for (const t of TABLES) for (const row of d[t] || []) await store.upsert(t, row); }
      await loadAll(); pub = null; toast('Dados importados'); renderAdmin('config');
    } catch (err) { toast('Arquivo inválido: ' + (err.message || err), true); }
  });
};
const exportJSON = () => JSON.stringify({ exported_at: new Date().toISOString(), settings: state.settings, filaments: state.filaments, products: state.products, transactions: state.transactions, trends: state.trends }, null, 2);

// ---------- modal ----------
function openModal(title, body, foot, narrow = false) {
  const m = $('#modal');
  m.innerHTML = `<div class="sheet ${narrow ? 'narrow' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h3>${esc(title)}</h3><button class="icon-btn" data-act="close" aria-label="Fechar">×</button></header><div class="content">${body}</div><footer>${foot}</footer></div>`;
  m.hidden = false; document.body.style.overflow = 'hidden';
  setTimeout(() => $('.content input:not([type=hidden]):not([type=file]), .content select', m)?.focus({ preventScroll: true }), 30);
}
function closeModal() { const m = $('#modal'); if (!m || m.hidden) return; m.hidden = true; m.innerHTML = ''; document.body.style.overflow = ''; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ---------- gravação ----------
async function save(t, row, msg = 'Salvo') {
  try { if (store.d) store.d.sample = false; await store.upsert(t, row); state[t] = await store.list(t); pub = null; toast(msg); return true; }
  catch (e) { toast(errMsg(e), true); return false; }
}
const rerender = () => renderAdmin(route());

const ACTS = {
  retry: () => render(),
  jump: (b, e) => { e.preventDefault(); $(b.getAttribute('href'))?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
  cat: b => { ui.cat = b.dataset.v; renderShop(renderSeq); setTimeout(() => $('#pecas')?.scrollIntoView(), 0); },
  close: () => closeModal(),
  logout: async () => { await sb.auth.signOut(); loaded = false; location.hash = 'loja'; },
  'p-new': () => openProduct(null),
  'c-clear': () => { ui.calc = calcBlank(); try { localStorage.removeItem(CALC_KEY); } catch {} rerender(); },
  'c-save': () => { const d = readCalc($('#cform')), p = calcPiece(d); openProduct({ name: d.name || 'Nova peça', category: '', description: '', image: '', makerworld_url: '', license: 'nao_verificada', notes: d.time ? `Tempo no Bambu: ${d.time}` : '', materials: p.materials, grams_real: d.grams_real || null, print_hours: r2(p.print_hours), labor_min: d.labor_min, extra_cost: d.extra_cost, margin: d.margin || null, price_manual: d.price_manual || null, availability: 'Sob encomenda', published: false }); },
  'c-copy': async () => { const d = readCalc($('#cform')), c = calc(calcPiece(d)); if (!(c.cost > 0)) return toast('Preencha o filamento e o tempo primeiro.', true); try { await navigator.clipboard.writeText(calcQuoteText(d, c)); toast('Orçamento copiado'); } catch { toast('Não consegui copiar.', true); } },
  'p-edit': b => openProduct(state.products.find(p => p.id === b.dataset.id)),
  'mline-add': () => { $('#mlines').insertAdjacentHTML('beforeend', mline({ filament_id: '', grams: '' })); $('#mlines').closest('form').dispatchEvent(new Event('input')); },
  'mline-del': b => { const box = $('#mlines'); if (box.children.length > 1) b.closest('[data-line]').remove(); else { $('select', b.closest('[data-line]')).value = ''; $('input', b.closest('[data-line]')).value = ''; } box.closest('form').dispatchEvent(new Event('input')); },
  'img-clear': b => { const f = $('#pform'); f.imagedata.value = ''; f.image.value = ''; $('#imgprev').innerHTML = thumbSVG([], ''); b.remove(); },
  'p-save': async b => {
    const form = $('#pform'), base = state.products.find(p => p.id === b.dataset.id) || {};
    const d = readProduct(form, base); if (!d.name.trim()) { toast('Dê um nome para a peça.', true); form.name.focus(); return; }
    if (await save('products', productRow(d), 'Peça salva')) { closeModal(); rerender(); }
  },
  pub: async b => {
    const p = state.products.find(x => x.id === b.dataset.id); if (!p) return;
    if (b.checked && !SELLABLE.includes(p.license)) toast('Atenção: a licença desta peça não está marcada como comercial.', true);
    if (await save('products', productRow({ ...p, published: b.checked }), b.checked ? 'Peça visível na loja' : 'Peça ocultada da loja')) { if (route() === 'produtos') $('#plist').innerHTML = productTable(); }
    else b.checked = !b.checked;
  },
  sell: b => openSell(state.products.find(p => p.id === b.dataset.id)),
  'sell-save': async b => {
    const p = state.products.find(x => x.id === b.dataset.id), f = $('#sform'), qty = Math.max(1, Math.round(num(f.qty.value))), price = num(f.price.value), c = calc(p);
    if (!(price > 0)) { toast('Informe o preço.', true); return; }
    if (!await save('transactions', { date: f.date.value || todayStr(), kind: 'receita', category: 'Venda', description: `${qty}x ${p.name}`, amount: r2(qty * price), product_id: p.id }, 'Venda registrada')) return;
    if (f.deduct.checked) await deductStock(p, qty);
    closeModal(); rerender();
  },
  'o-new': () => openOrder(null),
  'o-edit': b => openOrder(state.orders.find(o => o.id === b.dataset.id)),
  'o-filter': b => { ui.ofilter = b.dataset.v; renderAdmin('pedidos'); },
  'o-noprint': () => toast('Cadastre o link do MakerWorld nesta peça (Peças e custos → Editar) para imprimir com um toque.', true),
  'o-next': async b => { const o = { ...state.orders.find(x => x.id === b.dataset.id) }; o.status = OFLOW[OFLOW.indexOf(o.status) + 1] || o.status; if (await applyOrder(o)) rerender(); },
  'o-save': async b => {
    const f = $('#oform'), base = state.orders.find(x => x.id === b.dataset.id) || {}, p = state.products.find(x => x.id === f.product_id.value);
    if (!f.customer.value.trim()) { toast('Informe o nome do cliente.', true); f.customer.focus(); return; }
    if (!p && !base.product_name) { toast('Escolha a peça.', true); return; }
    const o = { ...base, customer: f.customer.value.trim(), contact: f.contact.value.trim(), product_id: p?.id || base.product_id || null, product_name: p?.name || base.product_name, qty: Math.max(1, Math.round(num(f.qty.value))), color: f.color.value.trim(), unit_price: num(f.unit_price.value), status: f.status.value, due_date: f.due_date.value, notes: f.notes.value };
    if (await applyOrder(o)) { closeModal(); rerender(); }
  },
  'req-again': () => { $('#req-box').innerHTML = requestForm(); bindRequestForm(String(pub?.info?.whatsapp || '').replace(/\D/g, '')); },
  'r-filter': b => { ui.rfilter = b.dataset.v; renderAdmin('personalizados'); },
  'r-quote': b => openQuote(state.custom_requests.find(r => r.id === b.dataset.id)),
  'r-quote-save': async b => {
    const f = $('#qform'), r = state.custom_requests.find(x => x.id === b.dataset.id), v = num(f.quote.value);
    if (!(v > 0)) { toast('Informe o valor do orçamento.', true); f.quote.focus(); return; }
    if (await save('custom_requests', reqRow({ ...r, quote: v, admin_notes: f.admin_notes.value.trim(), status: 'orcado' }), 'Orçamento salvo. Toque em “Enviar orçamento” para mandar no WhatsApp.')) { closeModal(); rerender(); }
  },
  'r-refuse': async b => { const r = state.custom_requests.find(x => x.id === b.dataset.id); if (await save('custom_requests', reqRow({ ...r, status: 'recusado' }), 'Pedido marcado como recusado')) rerender(); },
  'r-order': async b => {
    const r = state.custom_requests.find(x => x.id === b.dataset.id); if (!r) return;
    const qty = Math.max(1, num(r.qty)), unit = num(r.quote) > 0 ? r2(num(r.quote) / qty) : 0;
    const o = { customer: r.name, contact: r.contact, product_id: null, product_name: 'Personalizado: ' + String(r.description).split('\n')[0].slice(0, 60), qty, color: r.colors || '', unit_price: unit, status: 'novo', due_date: r.due_date || '', notes: [r.description, r.size ? 'Tamanho: ' + r.size : '', r.admin_notes || ''].filter(Boolean).join(' · ') };
    if (!await applyOrder(o)) return;
    const created = state.orders.find(x => x.customer === o.customer && x.product_name === o.product_name);
    await save('custom_requests', reqRow({ ...r, status: 'aceito', order_id: created?.id || null }), 'Virou pedido! Ele já está em Pedidos.');
    location.hash = 'pedidos';
  },
  'r-del': async b => {
    if (!b.dataset.armed) { b.dataset.armed = '1'; const old = b.textContent; b.textContent = 'Toque de novo para excluir'; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = old; } }, 3500); return; }
    const r = state.custom_requests.find(x => x.id === b.dataset.id);
    try { await store.removePhotos(r?.photo_paths); await store.remove('custom_requests', b.dataset.id); state.custom_requests = await store.list('custom_requests'); toast('Pedido excluído com as fotos'); rerender(); }
    catch (e) { toast(errMsg(e), true); }
  },
  'f-new': () => openFilament(null),
  'f-edit': b => openFilament(state.filaments.find(f => f.id === b.dataset.id)),
  'f-save': async b => {
    const f = $('#fform'), base = state.filaments.find(x => x.id === b.dataset.id) || {};
    if (!f.name.value.trim()) { toast('Dê um nome ao filamento.', true); return; }
    const row = { id: base.id, name: f.name.value.trim(), material: f.material.value.trim(), brand: f.brand.value.trim(), color: f.color.value.trim(), color_hex: f.color_hex.value, price_kg: num(f.price_kg.value), remaining_g: num(f.remaining_g.value), in_stock: f.in_stock.checked };
    if (await save('filaments', row, 'Filamento salvo')) { await syncPrices(); closeModal(); rerender(); }
  },
  'tx-new': () => openTx(null),
  'tx-edit': b => openTx(state.transactions.find(t => t.id === b.dataset.id)),
  'tx-save': async b => {
    const f = $('#tform'), amount = num(f.amount.value);
    if (!(amount > 0)) { toast('Informe o valor.', true); f.amount.focus(); return; }
    const row = { id: b.dataset.id || undefined, date: f.date.value || todayStr(), kind: f.kind.value, category: f.category.value.trim() || 'Outros', description: f.description.value.trim(), amount: r2(amount), product_id: b.dataset.pid || null };
    if (await save('transactions', row, 'Lançamento salvo')) { closeModal(); rerender(); }
  },
  'tr-filter': b => { ui.tcat = b.dataset.v; renderAdmin('tendencias'); },
  'tr-cmp': b => { b.checked ? ui.compare.add(b.dataset.term) : ui.compare.delete(b.dataset.term); const a = $('#cmp'); a.href = compareHref(); a.textContent = `Comparar selecionados (${ui.compare.size})`; a.classList.toggle('off', ui.compare.size < 2); if (ui.compare.size > 5) toast('O Google Trends compara até 5 termos.'); },
  'tr-idea': b => openProduct({ ...{ name: b.dataset.term.replace(/^./, c => c.toUpperCase()), category: '', description: '', image: '', makerworld_url: `https://makerworld.com/pt/search/models?keyword=${encodeURIComponent(b.dataset.term)}`, license: 'nao_verificada', notes: '', materials: [{ filament_id: state.filaments[0]?.id || '', grams: '' }], grams_real: null, print_hours: '', labor_min: 10, extra_cost: 0, margin: null, price_manual: null, availability: 'Sob encomenda', published: false } }),
  del: async b => {
    if (!b.dataset.armed) { b.dataset.armed = '1'; const old = b.textContent; b.textContent = 'Toque de novo para excluir'; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = old; } }, 3500); return; }
    try { await store.remove(b.dataset.t, b.dataset.id); state[b.dataset.t] = await store.list(b.dataset.t); pub = null; toast('Excluído'); closeModal(); rerender(); }
    catch (e) { toast(errMsg(e), true); }
  },
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportJSON()], { type: 'application/json' })); a.download = `estudio3d-${todayStr()}.json`; document.body.append(a); a.click(); a.remove(); },
  'copy-json': async () => { try { await navigator.clipboard.writeText(exportJSON()); toast('Dados copiados'); } catch { toast('Não foi possível copiar aqui.', true); } },
  wipe: async b => {
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Toque de novo para apagar tudo'; return; }
    store.reset({ sample: false, settings: { ...state.settings }, filaments: [], products: [], transactions: [], trends: [] }); await loadAll(); pub = null; toast('Tudo apagado. Comece cadastrando seus filamentos.'); location.hash = 'filamentos';
  },
  sample: async () => { store.reset(); await loadAll(); await syncPrices(); toast('Dados de exemplo restaurados'); rerender(); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act; if (['pub', 'tr-cmp', 'tr-score', 'tr-notes', 'tr-cat'].includes(a)) return;
  if (b.tagName === 'A' && a !== 'jump' && a !== 'retry') return;
  if (a === 'retry') { e.preventDefault(); loaded = false; }
  ACTS[a]?.(b, e);
});
document.addEventListener('change', async e => {
  const b = e.target.closest?.('[data-act]'); if (!b) return; const a = b.dataset.act;
  if (a === 'pub' || a === 'tr-cmp') return ACTS[a](b, e);
  if (a === 'tr-score' || a === 'tr-notes' || a === 'tr-cat') {
    const t = state.trends.find(x => x.id === b.dataset.id); if (!t) return;
    const field = { 'tr-score': 'interest', 'tr-notes': 'notes', 'tr-cat': 'category' }[a];
    if (await save('trends', { ...t, [field]: a === 'tr-score' ? Math.round(num(b.value)) : b.value, updated_at: new Date().toISOString() }, 'Tendência atualizada') && a === 'tr-cat') renderAdmin('tendencias');
  }
});

// ---------- início ----------
async function init() {
  if (CFG.supabaseUrl && CFG.supabaseAnonKey) {
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');
      sb = mod.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey); store = new SupaStore(sb);
      session = (await sb.auth.getSession()).data.session;
      sb.auth.onAuthStateChange((ev, s) => { const changed = !!s !== !!session; session = s; if (changed) { loaded = false; render(); } });
    } catch (e) { console.error(e); store = new LocalStore(); setTimeout(() => toast('Não foi possível conectar ao Supabase; usando modo local.', true), 300); }
  } else store = new LocalStore();
  if (store.mode === 'local') { await loadAll(); await syncPrices(); }
  window.addEventListener('hashchange', render);
  render();
}
init();
}
