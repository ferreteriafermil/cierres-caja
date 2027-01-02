'use strict';
/* Cierres y estados financieros · Grupo Fermil — v2.0
   Misma interfaz del prototipo, con datos reales en Firebase (proyecto cierres-fermil). */
const FB_CONFIG = { apiKey: 'AIzaSyCqlaEjgRwxaqX8CwIJ_PKnd4Jj1lTE_t0', authDomain: 'cierres-fermil.firebaseapp.com', projectId: 'cierres-fermil', storageBucket: 'cierres-fermil.firebasestorage.app', messagingSenderId: '464952528543', appId: '1:464952528543:web:ecdb86d53f8d3274bc1caa' };
const VERSION = '2.0';
const ADMIN_INICIAL = 'administracionfermil@gmail.com';
const DOMINIO = '@cierres-fermil.app';
const TOL_BS = 1000, TOL_USD = 0.01;
const DEN = { usd: [1, 2, 5, 10, 20, 50, 100], bs: [5, 10, 20, 50, 100, 200, 500] };
const BANCOS = ['Banesco', 'Venezuela', 'Provincial', 'Bancamiga', 'BFC', 'Mercantil', 'BNC', 'Bicentenario', 'Tesoro', 'Otro'];

const NAV = [
  ['sep', 'Día a día'], ['inicio', 'Panel del día'], ['cierre', 'Cierre del cajero'], ['semaforo', 'Semáforo de cajas'], ['banco', 'Cuadre con el banco'], ['fotos', 'Fotos por revisar'],
  ['sep', 'Tesorería'], ['tesoreria', 'Bolívares en bancos'], ['divisas', 'Divisas a administración'],
  ['sep', 'Datos'], ['robot', 'Robot PLADE'], ['tasa', 'Tasa especial'], ['gastos', 'Gastos por tienda'], ['compras', 'Relación de compras'], ['ajustes', 'Ventas N/A y prepagados'], ['creditos', 'Créditos'], ['cashea', 'Cashea'],
  ['sep', 'Resultados'], ['ef', 'Estado financiero'], ['utilidad', 'Utilidad real'], ['franquicia', 'Franquicia Fermil'],
  ['sep', 'Ajustes'], ['config', 'Bancos y cajas'], ['usuarios', 'Usuarios y permisos'], ['manual', 'Cómo funciona']
];
const MODS = NAV.filter(([k]) => k !== 'sep');
const ROL_INFO = {
  admin: ['Administradora', 'Todo el sistema, usuarios y reglas'],
  ana: ['Analista / administradora', 'Ve y carga todo, menos usuarios'],
  sup: ['Supervisora de caja', 'Cajas, fotos, divisas, tasa, compras, ajustes y Cashea'],
  ger: ['Gerente de tienda', 'Ventas N/A, prepagados y ajustes de su tienda'],
  cajero: ['Cajero', 'Solo el cierre de su caja'],
  tes: ['Tesorería (bolívares)', 'Bolívares en bancos y gastos'],
  pagos: ['Divisas', 'Recibir y certificar las divisas'],
  socio: ['Socio (lectura)', 'Estado financiero y utilidad de su tienda']
};
const PLANT = {
  admin: { all: 'e' },
  ana: { all: 'e', except: ['usuarios'] },
  sup: { inicio: 'e', fotos: 'e', semaforo: 'e', banco: 'e', tesoreria: 'v', divisas: 'e', robot: 'e', tasa: 'e', compras: 'e', ajustes: 'e', creditos: 'v', cashea: 'e', ef: 'v', utilidad: 'v', manual: 'v' },
  ger: { ajustes: 'e', manual: 'v' },
  cajero: { cierre: 'e', manual: 'v' },
  tes: { tesoreria: 'e', gastos: 'e', banco: 'e', manual: 'v' },
  pagos: { divisas: 'e', tasa: 'v', manual: 'v' },
  socio: { ef: 'v', utilidad: 'v', compras: 'v', manual: 'v' }
};
const permDe = (r) => { const P = PLANT[r] || {}, o = {}; MODS.forEach(([k]) => { if (P.all && !(P.except || []).includes(k)) o[k] = P.all; else if (P[k]) o[k] = P[k]; }); return o; };

const CAT_INI = {
  tiendas: [
    { id: 'CEN', nom: 'Inversiones Fermil Centro', act: true, socio: 0, fr: 0, cajas: [
      { id: 'CAJA UNDA 1', nom: 'Caja 1 · Unda', pto: ['BANESCO DESI UNDA'], pm: ['BANESCO DESI UNDA'] }, { id: 'CAJA UNDA 2', nom: 'Caja 2 · Unda', pto: ['BANESCO EMI2 UNDA'], pm: ['BANESCO EMI2 UNDA'] },
      { id: 'CAJA UNDA FISCAL 1', nom: 'Caja fiscal 1 · Unda', pto: [], pm: [] }, { id: 'CAJA UNDA FISCAL 2', nom: 'Caja fiscal 2 · Unda', pto: ['BANESCO FISCAL UNDA'], pm: ['BANESCO FISCAL UNDA'] }, { id: 'FRAILIN', nom: 'Caja de contingencia · Unda', pto: [], pm: ['VENEZUELA UNDA'] }] },
    { id: 'INV', nom: 'Inversiones Fermil', act: true, socio: 0, fr: 0, cajas: [
      { id: 'CAJA COLONIA', nom: 'Caja 1 · Colonia', pto: ['BANESCO MARI'], pm: ['BANESCO MARI'] }, { id: 'CAJA COLONIA 1', nom: 'Caja 2 · Colonia', pto: ['BANESCO FISCAL COLONIA'], pm: ['VENEZUELA COLONIA'] }] },
    { id: 'ESQ', nom: 'Inversiones La Esquina del Constructor', act: true, socio: 0, fr: 0, cajas: [
      { id: 'CAJA 5TA', nom: 'Caja 1 · Quinta', pto: ['BANESCO ER'], pm: ['BANESCO ER'] }, { id: 'CAJA QUINTA', nom: 'Caja 2 · Quinta', pto: ['VENEZUELA QUINTA'], pm: ['VENEZUELA QUINTA'] }] },
    { id: 'BIS', nom: 'Ferreagro Fermil Biscucuy', act: true, socio: 50, fr: 3, cajas: [
      { id: 'CAJA BISCUCUY', nom: 'Caja 1 · Biscucuy', pto: ['PROVINCIAL ARLE'], pm: ['PROVINCIAL ARLE'] }, { id: 'CAJA BISCUCUY 2', nom: 'Caja 2 · Biscucuy', pto: [], pm: [] },
      { id: 'CAJA BISCUCUY FISCAL', nom: 'Caja fiscal · Biscucuy', pto: ['BANESCO FISCAL BISCUCUY'], pm: [] }, { id: 'DEPOSITOB', nom: 'Caja depósito · Biscucuy', pto: [], pm: ['PROVINCIAL ARLE'] }] },
    { id: 'ING', nom: 'Ingco Biscucuy', act: true, socio: 0, fr: 3, cajas: [
      { id: 'CAJA INGCO', nom: 'Caja 1 · Ingco', pto: ['BANESCO FISCAL INGCO'], pm: ['PROVINCIAL ARLE'] }, { id: 'CAJA INGCO FISCAL', nom: 'Caja fiscal · Ingco', pto: [], pm: [] }, { id: 'ARLENIS', nom: 'Caja 2 · Ingco', pto: [], pm: [] }] }
  ],
  cuentas: [
    ['CEN', 'BANESCO DESI UNDA', 'Personal (notas)', 'Banesco', 'Personal'], ['CEN', 'BANESCO EMI2 UNDA', 'Personal (notas)', 'Banesco', 'Personal'], ['CEN', 'BANESCO FISCAL UNDA', 'Inversiones Fermil Centro', 'Banesco', 'Jurídica'], ['CEN', 'VENEZUELA UNDA', 'Inversiones Fermil Centro', 'Venezuela', 'Jurídica'], ['CEN', 'BANCAMIGA UNDA CAJA 1', 'Inversiones Fermil Centro', 'Bancamiga', 'Jurídica', false],
    ['INV', 'BANESCO MARI', 'Personal (notas)', 'Banesco', 'Personal'], ['INV', 'BANESCO FISCAL COLONIA', 'Inversiones Fermil', 'Banesco', 'Jurídica'], ['INV', 'VENEZUELA COLONIA', 'Inversiones Fermil', 'Venezuela', 'Jurídica'],
    ['ESQ', 'BANESCO ER', 'Personal (notas)', 'Banesco', 'Personal'], ['ESQ', 'VENEZUELA QUINTA', 'La Esquina del Constructor', 'Venezuela', 'Jurídica'],
    ['BIS', 'PROVINCIAL ARLE', 'Personal (notas)', 'Provincial', 'Personal'], ['BIS', 'BANESCO FISCAL BISCUCUY', 'Ferreagro Fermil Biscucuy', 'Banesco', 'Jurídica'], ['BIS', 'VENEZUELA BISCUCUY', 'Ferreagro Fermil Biscucuy', 'Venezuela', 'Jurídica'],
    ['ING', 'BANESCO FISCAL INGCO', 'Ingco Biscucuy', 'Banesco', 'Jurídica']
  ].map(([ti, p, tit, b, e, act]) => ({ ti, p, tit, b, e, act: act !== false }))
};

/* ───────── utilidades ───────── */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (n, d = 2) => (Number(n) || 0).toLocaleString('es-VE', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (n) => '$ ' + nf(n);
const bs = (n) => 'Bs ' + nf(n);
const num = (v) => { if (typeof v === 'number') return v; const s = String(v ?? '').replace(/[^\d,.\-]/g, ''); if (!s) return 0; const t = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s; return parseFloat(t) || 0; };
const hoyISO = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const masDias = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return hoyISO(d); };
const fechaVE = (iso) => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const nomMes = (m) => MESES[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
const mesAnt = (m) => { const d = new Date(m + '-15T12:00:00'); d.setMonth(d.getMonth() - 1); return hoyISO(d).slice(0, 7); };
const finMes = (m) => { const d = new Date(m + '-15T12:00:00'); d.setMonth(d.getMonth() + 1, 0); return hoyISO(d); };
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sumDen = (o) => Object.entries(o || {}).reduce((a, [d, c]) => a + Number(d) * (num(c) || 0), 0);
const suma = (a, f = (x) => x) => a.reduce((s, x) => s + (Number(f(x)) || 0), 0);
function toast(m, ms = 3500) { $$('.toast').forEach((t) => t.remove()); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), ms); }
const cargarScript = (src) => new Promise((ok, mal) => { if ($(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error('No se pudo cargar una librería. Revise el internet.')); document.head.appendChild(s); });
const aEmail = (u) => { u = String(u || '').trim().toLowerCase(); return u.includes('@') ? u : u.replace(/\s+/g, '.') + DOMINIO; };
const tit = (h, p, acc = '') => `<div class="tit"><div><h1>${h}</h1><p>${p}</p></div><div class="acc noimp">${acc}</div></div>`;
const kpi = (s, b, sp = '', dest) => `<div class="kpi ${dest ? 'dest' : ''}"><small>${s}</small><b>${b}</b><span>${sp}</span></div>`;
const PILL = { ok: '<span class="pill ok">● Cuadró</span>', pv: '<span class="pill pv">● Diferencia menor</span>', er: '<span class="pill er">● Revisar</span>', na: '<span class="pill" style="background:#eceeec;color:#555">○ Sin cierre</span>', sp: '<span class="pill av">○ Falta PLADE</span>', rv: '<span class="pill ok">✓ Revisado</span>' };
const vacio = (t, p = '') => `<div class="card"><div class="vacio"><b>${t}</b>${p}</div></div>`;
async function comprimir(file) {
  const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No se pudo leer la foto.')); i.src = URL.createObjectURL(file); });
  const f = Math.min(1, 1100 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src);
  let q = 0.6, out = c.toDataURL('image/jpeg', q); while (out.length > 600000 && q > 0.3) { q -= 0.1; out = c.toDataURL('image/jpeg', q); } return out;
}
function modal(t, html, pie = '') { cerrarModal(); const d = document.createElement('div'); d.className = 'modal'; d.innerHTML = `<div class="dlg" role="dialog" aria-label="${esc(t)}"><header><b>${esc(t)}</b><button data-a="cerrar" aria-label="Cerrar">×</button></header><div class="cu">${html}</div>${pie ? `<footer>${pie}</footer>` : ''}</div>`; document.body.appendChild(d); }
function cerrarModal() { $$('.modal').forEach((m) => m.remove()); }
async function leerExcel(file) {
  await cargarScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: false }), ws = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
}
/* Ordenar tablas al hacer clic en el encabezado */
document.addEventListener('click', (e) => {
  const th = e.target.closest('table.ord th'); if (!th) return;
  const tb = th.closest('table'), i = [...th.parentNode.children].indexOf(th), body = tb.tBodies[0]; if (!body) return;
  const asc = th.dataset.dir !== 'asc'; $$('th', tb).forEach((x) => delete x.dataset.dir); th.dataset.dir = asc ? 'asc' : 'desc';
  const filas = [...body.rows].filter((r) => !r.classList.contains('tot')), tot = [...body.rows].filter((r) => r.classList.contains('tot'));
  const val = (r) => { const t = (r.cells[i] || {}).textContent || ''; const n = num(t); return /\d/.test(t) && !/[a-z]{3}/i.test(t.replace(/bs|\$/gi, '')) ? n : t.toLowerCase(); };
  filas.sort((a, b) => { const x = val(a), y = val(b); return (x > y ? 1 : x < y ? -1 : 0) * (asc ? 1 : -1); });
  filas.concat(tot).forEach((r) => body.appendChild(r));
});

/* ───────── estado y Firebase ───────── */
const ST = { user: null, me: null, cfg: null, cat: null, vista: 'inicio', fecha: hoyISO(), tienda: null, mes: hoyISO().slice(0, 7), dia: { cierres: new Map(), plade: null }, mesD: null, tasas: {}, pladeMes: [], cierresMes: [], fotosMem: {}, det: null, uEd: null, tabUs: 'lista', ftSel: null, ftF: 'pend' };
let app2 = null;
firebase.initializeApp(FB_CONFIG);
const auth = firebase.auth(), db = firebase.firestore();

const esAdmin = () => ST.user === ADMIN_INICIAL || (ST.me && ST.me.rol === 'admin');
const permisos = () => esAdmin() ? permDe('admin') : (ST.me && ST.me.p) || permDe(ST.me && ST.me.rol);
const puede = (k) => permisos()[k] || '';
const edita = (k) => puede(k) === 'e';
const esCajero = () => !esAdmin() && ST.me && ST.me.rol === 'cajero';
const tiendasMias = () => { const ts = ST.cat.tiendas.map((t) => t.id); if (esAdmin() || !ST.me || (ST.me.tiendas || []).includes('todas')) return ts; return ts.filter((t) => (ST.me.tiendas || []).includes(t)); };
const tiendaDe = (caja) => ST.cat.tiendas.find((t) => t.cajas.some((c) => c.id === caja));
const cajaDe = (caja) => { for (const t of ST.cat.tiendas) { const c = t.cajas.find((x) => x.id === caja); if (c) return c; } return null; };
const principalDe = (id) => { const k = cajaDe(id); return k && k.con && cajaDe(k.con) ? k.con : id; };
const grupoDe = (id) => { const pr = principalDe(id), t = tiendaDe(pr); return t ? [pr, ...t.cajas.filter((k) => k.con === pr && k.id !== pr).map((k) => k.id)] : [id]; };
/* Suma lo de PLADE de todas las cajas que se cierran juntas (p. ej. Caja 1 + Caja fiscal 1) */
function pladeGrupo(PL, id) {
  if (!PL) return null; const ids = grupoDe(id), L = ids.map((k) => PL.cajas[k]).filter(Boolean); if (!L.length) return null;
  const o = { usd: 0, bs: 0, zelle: 0, usdt: 0, cashea: 0, otro: 0, pto: {}, pm: {} };
  L.forEach((c) => { ['usd', 'bs', 'zelle', 'usdt', 'cashea', 'otro'].forEach((k) => o[k] += num(c[k])); ['pto', 'pm'].forEach((k) => Object.entries(c[k] || {}).forEach(([a, v]) => o[k][a] = (o[k][a] || 0) + num(v))); });
  return o;
}
const nomCaja = (caja) => (cajaDe(caja) || {}).nom || caja;
const nomTienda = (id) => id === 'FRA' ? 'Franquicia Fermil' : (ST.cat.tiendas.find((t) => t.id === id) || {}).nom || id;
const tiendaAct = () => ST.cat.tiendas.find((t) => t.id === ST.tienda) || ST.cat.tiendas[0];
const quien = () => esAdmin() && !(ST.me && ST.me.n) ? 'Administradora' : (ST.me && ST.me.n) || ST.user;

function migrarCatalogo(c) {
  if (!c) return { ...JSON.parse(JSON.stringify(CAT_INI)), v2: true };
  if (!c.v2) { (c.tiendas || []).forEach((t) => t.act = true); c.v2 = true; }
  if (!c.cuentas || !Array.isArray(c.cuentas) || typeof c.cuentas[0] === 'string') {
    const ctas = []; (c.tiendas || []).forEach((t) => (t.cuentas || []).forEach((p) => { const base = CAT_INI.cuentas.find((x) => x.p === p); ctas.push(base ? { ...base, ti: t.id } : { ti: t.id, p, tit: '', b: 'Otro', e: 'Jurídica', act: true }); }));
    CAT_INI.cuentas.forEach((x) => { if (!ctas.some((y) => y.p === x.p && y.ti === x.ti)) ctas.push({ ...x }); });
    c.cuentas = ctas;
  }
  c.tiendas.forEach((t) => { const b = CAT_INI.tiendas.find((x) => x.id === t.id) || {}; if (t.socio == null) t.socio = b.socio || 0; if (t.fr == null) t.fr = b.fr || 0; delete t.cuentas;
    t.cajas.forEach((k) => { const bk = (b.cajas || []).find((x) => x.id === k.id) || {}; if (!k.pto) k.pto = k.puntos && k.puntos.length ? k.puntos : (bk.pto || []); if (!k.pm) k.pm = bk.pm || []; delete k.puntos; }); });
  return c;
}

auth.onAuthStateChanged(async (u) => {
  if (!u) { ST.user = null; return pintarLogin(); }
  ST.user = (u.email || '').toLowerCase();
  $('#raiz').innerHTML = '<div class="login"><div class="caja"><form><h1>Cargando…</h1><p>Leyendo sus permisos.</p></form></div></div>';
  try {
    let cfg = await db.collection('config').doc('usuarios').get();
    if (!cfg.exists && ST.user === ADMIN_INICIAL) { await db.collection('config').doc('usuarios').set({ usuarios: { [ADMIN_INICIAL]: { n: 'Erika Virguez', rol: 'admin', tiendas: ['todas'], act: true, p: permDe('admin') } } }); cfg = await db.collection('config').doc('usuarios').get(); }
    ST.cfg = cfg.exists ? cfg.data() : { usuarios: {} };
    ST.me = (ST.cfg.usuarios || {})[ST.user] || null;
    if (!esAdmin() && (!ST.me || !ST.me.act)) { await auth.signOut(); return pintarLogin('Su usuario no tiene acceso. Pídaselo a la administradora.'); }
    const cat = await db.collection('config').doc('catalogo').get();
    ST.cat = migrarCatalogo(cat.exists ? cat.data() : null);
    if (esAdmin()) {
      if (!cat.exists || !cat.data().v2) await db.collection('config').doc('catalogo').set(ST.cat);
      const us = ST.cfg.usuarios || {}; let cambio = false;
      Object.values(us).forEach((x) => { if (!x.p) { x.p = permDe(x.rol); cambio = true; } });
      if (cambio) await db.collection('config').doc('usuarios').set({ usuarios: us });
    }
    const ts = tiendasMias(); ST.tienda = ts.includes(ST.tienda) ? ST.tienda : (esCajero() ? (tiendaDe(ST.me.caja) || {}).id : ts.find((t) => (ST.cat.tiendas.find((x) => x.id === t) || {}).act) || ts[0]);
    const vs = MODS.map(([k]) => k).filter((k) => puede(k)); ST.vista = esCajero() ? 'cierre' : vs.includes('inicio') ? 'inicio' : vs[0] || 'manual';
    if (esCajero()) await prepararCierre();
    await ir(ST.vista);
  } catch (x) { console.error(x); pintarLogin(/permission/i.test(x.code || x.message) ? 'Su usuario no tiene permiso. Avise a la administradora.' : 'No se pudo conectar: ' + (x.message || x)); }
});

function pintarLogin(msg = '') {
  $('#raiz').innerHTML = `<div class="login"><div class="caja"><div class="lhead"><img src="logo.png" alt="Ferretería Fermil"></div><form id="fLogin"><h1>Cierres y estados financieros</h1><p>Grupo Fermil · entre con el usuario y la clave que le dio la administradora.</p>
   <label for="lu">Usuario</label><input id="lu" autocomplete="username" autocapitalize="none" placeholder="ej.: caja1.unda o su correo" required>
   <label for="lc">Clave</label><input id="lc" type="password" autocomplete="current-password" required>
   <div class="err" id="lerr">${esc(msg)}</div><button class="btn" style="width:100%" type="submit">Entrar</button>
   <p class="mini" style="margin-top:12px">¿Olvidó su clave? Pídale a la administradora que se la cambie. · Versión ${VERSION}</p></form></div></div>`;
}

/* ───────── carga de datos ───────── */
const veTodas = () => esAdmin() || (ST.me && (ST.me.tiendas || []).includes('todas'));
const qTiendas = (q) => veTodas() ? q : q.where('tienda', 'in', tiendasMias().slice(0, 30));
async function cargarDia() {
  ST.dia = { cierres: new Map(), plade: null, fecha: ST.fecha };
  const snap = await qTiendas(db.collection('cierres').where('fecha', '==', ST.fecha)).get();
  snap.forEach((d) => { const x = d.data(); if (tiendasMias().includes(x.tienda)) ST.dia.cierres.set(d.id, { ...x, id: d.id }); });
  const p = await db.collection('plade').doc(ST.fecha).get(); ST.dia.plade = p.exists ? p.data() : null;
}
async function cargarMes() {
  const m = ST.mes, ini = m + '-01', fin = finMes(m);
  const [ps, cs, md, tz] = await Promise.all([
    db.collection('plade').where('fecha', '>=', ini).where('fecha', '<=', fin).get(),
    qTiendas(db.collection('cierres').where('mes', '==', m)).get(),
    ST.tienda ? db.collection('meses').doc(ST.tienda + '_' + m).get() : null,
    db.collection('tasas').doc(m).get()
  ]);
  ST.pladeMes = []; ps.forEach((d) => ST.pladeMes.push(d.data())); ST.pladeMes.sort((a, b) => a.fecha.localeCompare(b.fecha));
  ST.cierresMes = []; cs.forEach((d) => { const x = d.data(); if (tiendasMias().includes(x.tienda)) ST.cierresMes.push({ ...x, id: d.id }); });
  ST.mesD = md && md.exists ? md.data() : { tienda: ST.tienda, mes: m };
  ST.tasas = tz.exists ? tz.data() : { mes: m, dias: {}, def: '' };
  if (ST.tienda && ['compras', 'ef', 'utilidad'].includes(ST.vista)) { const a = await cargarMesDe(ST.tienda, mesAnt(m)); ST.mesD._pendAuto = suma((a.compras || []).filter((c) => c.st === 'pasa'), (c) => num(c.usd)); }
}
async function cargarMesDe(tienda, m) { const d = await db.collection('meses').doc(tienda + '_' + m).get(); return d.exists ? d.data() : { tienda, mes: m }; }
async function guardarMes(campo, valor) {
  ST.mesD[campo] = valor; ST.mesD.tienda = ST.tienda; ST.mesD.mes = ST.mes;
  await db.collection('meses').doc(ST.tienda + '_' + ST.mes).set({ tienda: ST.tienda, mes: ST.mes, [campo]: valor, ts: Date.now(), por: quien() }, { merge: true });
}
const tasaDia = (f) => num((ST.tasas.dias || {})[f]) || num(ST.tasas.def) || 0;

/* ───────── pantalla ───────── */
const VISTAS = {};
const DIARIAS = ['inicio', 'semaforo', 'fotos', 'banco'];
const MENSUALES = ['tesoreria', 'divisas', 'tasa', 'gastos', 'compras', 'ajustes', 'creditos', 'cashea', 'ef', 'utilidad', 'franquicia', 'robot'];
async function ir(v) {
  ST.vista = v; cerrarModal();
  $('#raiz').querySelector('main') && ($('#raiz main').innerHTML = '<div class="vacio">Cargando…</div>');
  try {
    if (DIARIAS.includes(v) || (v === 'cierre' && !esCajero())) await cargarDia();
    if (MENSUALES.includes(v)) await cargarMes();
    if (v === 'franquicia') ST.fra = await Promise.all(ST.cat.tiendas.filter((t) => num(t.fr) > 0).map(async (t) => ({ t, d: await cargarMesDe(t.id, ST.mes) })));
    if (v === 'cierre' && esCajero()) await cargarMisCierres();
  } catch (x) { console.error(x); toast('No se pudieron leer los datos: ' + (/permission/i.test(x.code || '') ? 'su usuario no tiene permiso.' : x.message), 6000); }
  pintar(); window.scrollTo(0, 0);
}
function pintar() {
  const vs = MODS.map(([k]) => k).filter((k) => puede(k)); if (!vs.includes(ST.vista)) ST.vista = vs[0] || 'manual';
  let nav = '', sep = null;
  NAV.forEach(([k, l]) => { if (k === 'sep') { sep = l; return; } if (!puede(k)) return; if (sep) { nav += `<div class="sep">${sep}</div>`; sep = null; } nav += `<button data-v="${k}" class="${ST.vista === k ? 'on' : ''}">${l}</button>`; });
  const diaria = DIARIAS.includes(ST.vista) || (ST.vista === 'cierre' && !esCajero()), mensual = MENSUALES.includes(ST.vista);
  const ts = tiendasMias().map((id) => ST.cat.tiendas.find((t) => t.id === id));
  const selTi = !esCajero() && ['cierre', 'gastos', 'compras', 'ajustes', 'creditos', 'cashea', 'ef', 'utilidad', 'divisas', 'tesoreria', 'fotos', 'banco'].includes(ST.vista)
    ? `<div><label for="selTi">Tienda</label><select id="selTi">${ts.map((t) => `<option value="${t.id}" ${t.id === ST.tienda ? 'selected' : ''}>${esc(t.nom)}${t.act ? '' : ' (fuera del piloto)'}</option>`).join('')}</select></div>` : '';
  const selDia = diaria ? `<div><label for="selFe">Día</label><input type="date" id="selFe" value="${ST.fecha}" max="${hoyISO()}"></div>` : '';
  const selMes = mensual ? `<div><label for="selMes">Mes</label><input type="month" id="selMes" value="${ST.mes}" max="${hoyISO().slice(0, 7)}"></div>` : '';
  const rol = esAdmin() ? ROL_INFO.admin[0] : (ROL_INFO[ST.me.rol] || [ST.me.rol])[0];
  const sub = esCajero() ? nomCaja(ST.me.caja) + ' · ' + (tiendaDe(ST.me.caja) || {}).nom : rol;
  const solo = puede(ST.vista) === 'v';
  $('#raiz').innerHTML = `<div class="app"><aside class="side" id="side"><div class="logo"><img src="logo.png" alt=""><b>GRUPO FERMIL</b><small>Cierres y estados financieros</small></div>
   <nav class="nav" aria-label="Secciones">${nav}</nav><div class="pie"><div class="u">${esc(quien())} · ${esc(sub)}</div><button class="btn salir" data-a="salir">Salir del sistema</button></div></aside>
   <div><div class="top noimp"><button class="btn sec menu" data-a="menu">Menú</button>${selTi}${selDia}${selMes}
    ${mensual && puede('tasa') ? `<div><label>Tasa especial</label><span class="pill ${num(ST.tasas.def) ? 'esp' : 'pv'}">${num(ST.tasas.def) ? 'Bs ' + nf(ST.tasas.def) + ' (del mes)' : 'Sin cargar'}</span></div>` : ''}
    <div style="margin-left:auto;text-align:right" class="mini">Versión ${VERSION}</div></div>
   <main class="main${solo ? ' solo' : ''}">${solo ? '<div class="aviso in noimp">Tienes este módulo <b>solo para ver</b>: no puedes cambiar nada aquí.</div>' : ''}${(VISTAS[ST.vista] || (() => vacio('Módulo no disponible')))()}</main></div></div>`;
  if (solo) $$('main input, main select, main textarea, main button.edit').forEach((x) => { if (!x.closest('.top') && !x.dataset.libre && !x.closest('.noimp.card')) x.disabled = true; });
  if (ST.vista === 'fotos' && typeof cargarFotoSel === 'function') cargarFotoSel();
}
const CLAVES = ['id', 'data-bill', 'data-lt', 'data-pg', 'data-b', 'data-row', 'data-ef', 'data-efd', 'data-util', 'data-div', 'data-tasa', 'data-cfg', 'data-mes', 'data-fd'];
function repintar() {
  setTimeout(() => {
    const y = window.scrollY, el = document.activeElement; let sel = null, pos = null;
    if (el && el.matches && el.matches('input,select,textarea')) { const k = CLAVES.find((a) => el.getAttribute(a)); if (k) sel = `[${k}="${CSS.escape(el.getAttribute(k))}"]`; try { pos = el.selectionStart; } catch { pos = null; } }
    pintar(); window.scrollTo(0, y);
    if (sel) { const n = $(sel); if (n) { n.focus(); try { if (pos != null) n.setSelectionRange(pos, pos); } catch { /* sin cursor */ } } }
  }, 0);
}
