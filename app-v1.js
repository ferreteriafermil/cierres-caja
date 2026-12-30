'use strict';
/* Cierres de caja · Grupo Fermil — v1.0 (piloto)
   Cajero: cierre ciego desde el teléfono (billetes, puntos con lotes y foto, Zelle, Binance, Cashea, facturas manuales, observaciones).
   Supervisoras: semáforo por día, cuadre contra el reporte de PLADE, fotos, correcciones con motivo.
   Administradora: usuarios, cajas y puntos, archivo mensual de fotos. */
const FB_CONFIG = { apiKey: 'AIzaSyCqlaEjgRwxaqX8CwIJ_PKnd4Jj1lTE_t0', authDomain: 'cierres-fermil.firebaseapp.com', projectId: 'cierres-fermil', storageBucket: 'cierres-fermil.firebasestorage.app', messagingSenderId: '464952528543', appId: '1:464952528543:web:ecdb86d53f8d3274bc1caa' };
const VERSION = '1.1';
const ADMIN_INICIAL = 'administracionfermil@gmail.com';
const DOMINIO = '@cierres-fermil.app';
const TOL_BS = 1000, TOL_USD = 0.01;
const DEN_USD = [100, 50, 20, 10, 5, 2, 1];
const DEN_BS = [500, 200, 100, 50, 20, 10, 5];
const ROLES = { admin: 'Administradora', sup: 'Supervisora de caja', ana: 'Analista', cajero: 'Cajero' };
const CATALOGO_INI = { tiendas: [
  { id: 'CEN', nom: 'Inversiones Fermil Centro', act: true, cuentas: ['BANESCO FISCAL UNDA', 'VENEZUELA UNDA', 'BANESCO EMI2 UNDA', 'BANESCO DESI UNDA', 'BFC-V'], cajas: [
    { id: 'CAJA UNDA 1', nom: 'Caja 1 · Unda', puntos: ['BANESCO DESI UNDA'] }, { id: 'CAJA UNDA 2', nom: 'Caja 2 · Unda', puntos: ['BANESCO FISCAL UNDA'] },
    { id: 'CAJA UNDA FISCAL 1', nom: 'Caja fiscal 1 · Unda', puntos: [] }, { id: 'CAJA UNDA FISCAL 2', nom: 'Caja fiscal 2 · Unda', puntos: [] }, { id: 'FRAILIN', nom: 'Caja de contingencia · Unda', puntos: [] }] },
  { id: 'INV', nom: 'Inversiones Fermil', act: true, cuentas: ['VENEZUELA COLONIA', 'BANESCO FISCAL COLONIA', 'BANESCO MARI'], cajas: [
    { id: 'CAJA COLONIA', nom: 'Caja 1 · Colonia', puntos: ['BANESCO FISCAL COLONIA', 'BANESCO MARI'] }, { id: 'CAJA COLONIA 1', nom: 'Caja 2 · Colonia', puntos: [] }] },
  { id: 'ESQ', nom: 'Inversiones La Esquina del Constructor', act: true, cuentas: ['VENEZUELA QUINTA', 'BANESCO ER'], cajas: [
    { id: 'CAJA 5TA', nom: 'Caja 1 · Quinta', puntos: ['VENEZUELA QUINTA'] }, { id: 'CAJA QUINTA', nom: 'Caja 2 · Quinta', puntos: [] }] },
  { id: 'BIS', nom: 'Ferreagro Fermil Biscucuy', act: false, cuentas: ['VENEZUELA BISCUCUY', 'PROVINCIAL ARLE'], cajas: [
    { id: 'CAJA BISCUCUY', nom: 'Caja 1 · Biscucuy', puntos: ['VENEZUELA BISCUCUY', 'PROVINCIAL ARLE'] }, { id: 'CAJA BISCUCUY 2', nom: 'Caja 2 · Biscucuy', puntos: [] },
    { id: 'CAJA BISCUCUY FISCAL', nom: 'Caja fiscal · Biscucuy', puntos: [] }, { id: 'DEPOSITOB', nom: 'Caja depósito · Biscucuy', puntos: [] }] },
  { id: 'ING', nom: 'Ingco Biscucuy', act: false, cuentas: ['BANESCO FISCAL INGCO', 'PROVINCIAL ARLE'], cajas: [
    { id: 'CAJA INGCO', nom: 'Caja 1 · Ingco', puntos: ['BANESCO FISCAL INGCO'] }, { id: 'CAJA INGCO FISCAL', nom: 'Caja fiscal · Ingco', puntos: [] }, { id: 'ARLENIS', nom: 'Caja 2 · Ingco', puntos: [] }] }
] };

/* ───────── utilidades ───────── */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (n, d = 2) => (Number(n) || 0).toLocaleString('es-VE', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (n) => '$ ' + nf(n);
const bs = (n) => 'Bs ' + nf(n);
const num = (v) => { if (typeof v === 'number') return v; const s = String(v ?? '').replace(/[^\d,.\-]/g, ''); if (!s) return 0; const t = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s; return parseFloat(t) || 0; };
const hoyISO = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const ayerISO = () => { const d = new Date(); d.setDate(d.getDate() - 1); return hoyISO(d); };
const fechaVE = (iso) => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function toast(m, ms = 3500) { $$('.toast').forEach((t) => t.remove()); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), ms); }
const cargarScript = (src) => new Promise((ok, mal) => { if ($(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error('No se pudo cargar una librería. Revise el internet.')); document.head.appendChild(s); });
const aEmail = (u) => { u = String(u || '').trim().toLowerCase(); return u.includes('@') ? u : u.replace(/\s+/g, '.') + DOMINIO; };
const sumDen = (o) => Object.entries(o || {}).reduce((a, [d, c]) => a + Number(d) * (num(c) || 0), 0);

/* fotos del borrador guardadas en el teléfono (IndexedDB), por si la página se recarga */
const FotosTel = {
  db: null,
  abrir() { return this.db ? Promise.resolve(this.db) : new Promise((ok) => { try { const r = indexedDB.open('fermil-cierres', 1); r.onupgradeneeded = () => r.result.createObjectStore('fotos'); r.onsuccess = () => ok(this.db = r.result); r.onerror = () => ok(null); } catch { ok(null); } }); },
  async put(id, img) { const d = await this.abrir(); if (!d) return; await new Promise((ok) => { const t = d.transaction('fotos', 'readwrite'); t.objectStore('fotos').put(img, id); t.oncomplete = ok; t.onerror = ok; }); },
  async get(id) { const d = await this.abrir(); if (!d) return null; return new Promise((ok) => { const r = d.transaction('fotos').objectStore('fotos').get(id); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); }); },
  async limpiar() { const d = await this.abrir(); if (!d) return; await new Promise((ok) => { const t = d.transaction('fotos', 'readwrite'); t.objectStore('fotos').clear(); t.oncomplete = ok; t.onerror = ok; }); }
};

/* ───────── estado ───────── */
const ST = { user: null, me: null, cfg: null, cat: null, vista: '', fecha: hoyISO(), tienda: 'todas', borr: null, cierres: new Map(), plade: null, det: null, uEd: null };
let app2 = null;
firebase.initializeApp(FB_CONFIG);
const auth = firebase.auth(), db = firebase.firestore();

/* ───────── permisos ───────── */
const esAdmin = () => ST.user === ADMIN_INICIAL || (ST.me && ST.me.rol === 'admin');
const esSup = () => esAdmin() || (ST.me && ['sup', 'ana'].includes(ST.me.rol));
const misTiendas = () => { const ts = ST.cat.tiendas.map((t) => t.id); if (esAdmin() || !ST.me || (ST.me.tiendas || []).includes('todas')) return ts; return ts.filter((t) => (ST.me.tiendas || []).includes(t)); };
const tiendaDe = (caja) => ST.cat.tiendas.find((t) => t.cajas.some((c) => c.id === caja));
const cajaDe = (caja) => { for (const t of ST.cat.tiendas) { const c = t.cajas.find((x) => x.id === caja); if (c) return c; } return null; };
const nomCaja = (caja) => (cajaDe(caja) || {}).nom || caja;
const nomTienda = (id) => (ST.cat.tiendas.find((t) => t.id === id) || {}).nom || id;
const vistasDe = () => !ST.me && !esAdmin() ? [] : esAdmin() ? ['semaforo', 'plade', 'usuarios', 'cajas', 'archivo', 'ayuda'] : esSup() ? ['semaforo', 'plade', 'ayuda'] : ['cierre', 'mis', 'ayuda'];
const NOMV = { cierre: 'Mi cierre', mis: 'Mis cierres', semaforo: 'Semáforo', plade: 'Reporte PLADE', usuarios: 'Usuarios', cajas: 'Cajas y puntos', archivo: 'Archivo mensual', ayuda: 'Cómo funciona' };

/* ───────── arranque ───────── */
auth.onAuthStateChanged(async (u) => {
  if (!u) { ST.user = null; return pintarLogin(); }
  ST.user = (u.email || '').toLowerCase();
  try {
    let cfg = await db.collection('config').doc('usuarios').get();
    if (!cfg.exists && ST.user === ADMIN_INICIAL) { await db.collection('config').doc('usuarios').set({ usuarios: { [ADMIN_INICIAL]: { n: 'Administradora', rol: 'admin', tiendas: ['todas'], act: true } } }); cfg = await db.collection('config').doc('usuarios').get(); }
    ST.cfg = cfg.exists ? cfg.data() : { usuarios: {} };
    ST.me = (ST.cfg.usuarios || {})[ST.user] || null;
    if (!esAdmin() && (!ST.me || !ST.me.act)) { await auth.signOut(); return pintarLogin('Su usuario no tiene acceso. Pídaselo a la administradora.'); }
    let cat = await db.collection('config').doc('catalogo').get();
    if (!cat.exists && esAdmin()) { await db.collection('config').doc('catalogo').set(CATALOGO_INI); cat = await db.collection('config').doc('catalogo').get(); }
    ST.cat = cat.exists ? cat.data() : CATALOGO_INI;
    ST.vista = vistasDe()[0];
    if (ST.me && ST.me.rol === 'cajero') { cargarBorrador(); const ids = [...ST.borr.puntos.flatMap((p) => p.fotos), ...ST.borr.fotosCas, ...ST.borr.fotosMan]; for (const id of ids) { const img = await FotosTel.get(id); if (img) ST.fotosMem[id] = img; } }
    await cargarVista();
  } catch (x) { console.error(x); pintarLogin(/permission/i.test(x.code || x.message) ? 'Su usuario no tiene permiso. Avise a la administradora.' : 'No se pudo conectar: ' + (x.message || x)); }
});

function pintarLogin(msg = '') {
  $('#raiz').innerHTML = `<div class="login"><form id="fLogin"><h1>Cierres de caja</h1><p>Grupo Fermil · entre con el usuario y la clave que le dio la administradora.</p>
   <label for="lu">Usuario</label><input id="lu" autocomplete="username" autocapitalize="none" placeholder="ej.: caja1.unda" required>
   <label for="lc">Clave</label><input id="lc" type="password" autocomplete="current-password" required>
   <div class="err" id="lerr">${esc(msg)}</div><button class="btn full" type="submit">Entrar</button>
   <p style="margin-top:12px">¿Olvidó su clave? Pídale a la administradora que se la cambie.</p><p class="nota">Versión ${VERSION}</p></form></div>`;
}

async function cargarVista() {
  if (['semaforo'].includes(ST.vista)) await cargarDia();
  if (ST.vista === 'mis') await cargarMis();
  pintar();
}
async function cargarDia() {
  const ts = misTiendas(); ST.cierres = new Map();
  let q = db.collection('cierres').where('fecha', '==', ST.fecha);
  if (!(esAdmin() || (ST.me.tiendas || []).includes('todas'))) q = q.where('tienda', 'in', ts.slice(0, 30));
  const snap = await q.get(); snap.forEach((d) => ST.cierres.set(d.id, { ...d.data(), id: d.id }));
  const p = await db.collection('plade').doc(ST.fecha).get(); ST.plade = p.exists ? p.data() : null;
}
async function cargarMis() {
  const caja = ST.me.caja, mes = hoyISO().slice(0, 7); ST.mis = [];
  const snap = await db.collection('cierres').where('caja', '==', caja).where('mes', '==', mes).get();
  snap.forEach((d) => ST.mis.push({ ...d.data(), id: d.id })); ST.mis.sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/* ───────── pantalla ───────── */
function pintar() {
  const vs = vistasDe(), quien = esAdmin() ? 'Administradora' : ST.me ? (ST.me.n || ST.user) : ST.user;
  const sub = ST.me && ST.me.rol === 'cajero' ? (tiendaDe(ST.me.caja) || {}).nom || '' : ROLES[esAdmin() ? 'admin' : ST.me.rol];
  $('#raiz').innerHTML = `<div class="top"><div><b>Cierres de caja · Fermil</b><small>${esc(quien)} · ${esc(sub)}</small></div><div class="der"><button data-a="salir">Salir</button></div></div>
   <nav class="menu">${vs.map((v) => `<button class="${v === ST.vista ? 'on' : ''}" data-v="${v}">${NOMV[v]}</button>`).join('')}</nav>
   <main class="main">${(VISTAS[ST.vista] || (() => ''))()}</main>`;
}
const VISTAS = {};

/* ───────── CAJERO: cierre ciego ───────── */
const borrVacio = (caja) => ({ fecha: hoyISO(), caja, usdB: {}, bsB: {}, sueltos: '', fondoUsd: '', fondoBs: '', pagos: [], admUsd: '', admBs: '', puntos: ((cajaDe(caja) || {}).puntos || []).map((c) => ({ cta: c, lotes: [{ l: '', m: '' }], fotos: [] })), zelle: '', usdt: '', cashea: '', fotosCas: [], fotosMan: [], nMan: '', obs: '' });
const claveBorr = () => 'fermil.cierre.' + ST.user;
function cargarBorrador() { try { const b = JSON.parse(localStorage.getItem(claveBorr()) || 'null'); ST.borr = b && b.caja === ST.me.caja ? b : borrVacio(ST.me.caja); } catch { ST.borr = borrVacio(ST.me.caja); } ST.borr.puntos.forEach((p) => p.fotos = p.fotos || []); ST.fotosMem = ST.fotosMem || {}; }
function guardarBorrador() { try { localStorage.setItem(claveBorr(), JSON.stringify(ST.borr)); } catch { /* sin espacio */ } }
const declarado = (c) => {
  const pagosUsd = (c.pagos || []).filter((p) => p.mon === 'usd').reduce((a, p) => a + num(p.v), 0), pagosBs = (c.pagos || []).filter((p) => p.mon === 'bs').reduce((a, p) => a + num(p.v), 0);
  const contUsd = sumDen(c.usdB), contBs = sumDen(c.bsB) + num(c.sueltos);
  const puntos = {}; (c.puntos || []).forEach((p) => { puntos[p.cta] = (puntos[p.cta] || 0) + p.lotes.reduce((a, l) => a + num(l.m), 0); });
  return { contUsd, contBs, usd: contUsd - num(c.fondoUsd) + pagosUsd + num(c.admUsd), bs: contBs - num(c.fondoBs) + pagosBs + num(c.admBs), puntos, zelle: num(c.zelle), usdt: num(c.usdt), cashea: num(c.cashea), pagosUsd, pagosBs };
};
VISTAS.cierre = () => {
  const b = ST.borr, caja = ST.me.caja, t = tiendaDe(caja), D = declarado(b);
  if (!cajaDe(caja)) return `<div class="aviso er">Su usuario no tiene una caja asignada. Avise a la administradora.</div>`;
  const den = (k, lista, sim) => lista.map((d) => `<div class="den"><b>${sim} ${d}</b><input class="num" inputmode="numeric" data-den="${k}|${d}" value="${esc(b[k][d] || '')}" placeholder="0" aria-label="Cantidad de billetes de ${d}"><span>${nf(d * (num(b[k][d]) || 0))}</span></div>`).join('');
  const fotosDe = (ids) => ids.map((id) => ST.fotosMem[id] ? `<span style="position:relative"><img src="${ST.fotosMem[id]}" alt="Foto" data-verlocal="${id}"><button class="x" data-a="delFoto" data-id="${id}" style="position:absolute;top:-6px;right:-6px;width:26px;height:26px;border-radius:50%" aria-label="Quitar foto">✕</button></span>` : '<span class="pill pv">Foto perdida: tómala otra vez</span>').join('');
  const otras = t.cuentas.filter((c) => !b.puntos.some((p) => p.cta === c));
  return `<div class="card"><h3>${esc(nomCaja(caja))} <small>${esc(t.nom)}</small></h3>
    <div class="g2"><div><label for="cFe">Día del cierre</label><select id="cFe" data-b="fecha"><option value="${hoyISO()}" ${b.fecha === hoyISO() ? 'selected' : ''}>Hoy ${fechaVE(hoyISO())}</option><option value="${ayerISO()}" ${b.fecha === ayerISO() ? 'selected' : ''}>Ayer ${fechaVE(ayerISO())}</option></select></div><div class="aviso in" style="margin:0">Lo que escribas se guarda en el teléfono hasta que lo envíes.</div></div></div>
   <div class="card"><div class="paso"><span>1</span><div><b>Dólares en efectivo</b><small>Cuenta los billetes que hay en la caja.</small></div></div>${den('usdB', DEN_USD, '$')}<div class="tot"><span>Total contado</span><span>${usd(D.contUsd)}</span></div></div>
   <div class="card"><div class="paso"><span>2</span><div><b>Bolívares en efectivo</b><small>Billetes y, abajo, lo que haya en monedas o sueltos.</small></div></div>${den('bsB', DEN_BS, 'Bs')}<div class="den"><b>Sueltos</b><input class="num" inputmode="decimal" data-b="sueltos" value="${esc(b.sueltos)}" placeholder="0,00" aria-label="Sueltos en bolívares"><span></span></div><div class="tot"><span>Total contado</span><span>${bs(D.contBs)}</span></div></div>
   <div class="card"><div class="paso"><span>3</span><div><b>Fondo, pagos y envío a administración</b><small>Con cuánto abriste, qué pagaste desde la caja y qué mandaste a administración.</small></div></div>
    <div class="g2"><div><label for="cFu">Fondo con que abrí ($)</label><input id="cFu" class="num" inputmode="decimal" data-b="fondoUsd" value="${esc(b.fondoUsd)}" placeholder="0,00"></div><div><label for="cFb">Fondo con que abrí (Bs)</label><input id="cFb" class="num" inputmode="decimal" data-b="fondoBs" value="${esc(b.fondoBs)}" placeholder="0,00"></div>
     <div><label for="cAu">Envié a administración ($)</label><input id="cAu" class="num" inputmode="decimal" data-b="admUsd" value="${esc(b.admUsd)}" placeholder="0,00"></div><div><label for="cAb">Envié a administración (Bs)</label><input id="cAb" class="num" inputmode="decimal" data-b="admBs" value="${esc(b.admBs)}" placeholder="0,00"></div></div>
    <label style="margin-top:10px">Pagos hechos desde la caja</label>${b.pagos.map((p, i) => `<div class="fila3"><input data-pg="${i}|d" value="${esc(p.d)}" placeholder="Concepto: agua, flete…" aria-label="Concepto"><select data-pg="${i}|mon" aria-label="Moneda"><option value="usd" ${p.mon === 'usd' ? 'selected' : ''}>$</option><option value="bs" ${p.mon === 'bs' ? 'selected' : ''}>Bs</option></select><input class="num" inputmode="decimal" data-pg="${i}|v" value="${esc(p.v)}" placeholder="0,00" aria-label="Monto"><button class="x" data-a="delPago" data-i="${i}" aria-label="Quitar">✕</button></div>`).join('')}
    <button class="btn sec ch" data-a="addPago">+ Agregar un pago</button></div>
   <div class="card"><div class="paso"><span>4</span><div><b>Cierre de los puntos</b><small>Un recuadro por punto. Escribe cada lote del recibo y toma la foto.</small></div></div>
    ${b.puntos.map((p, i) => `<div class="punto"><h4>Punto · ${esc(p.cta)}</h4>${p.lotes.map((l, j) => `<div class="fila"><input inputmode="numeric" data-lt="${i}|${j}|l" value="${esc(l.l)}" placeholder="N.º de lote" aria-label="Número de lote"><input class="num" inputmode="decimal" data-lt="${i}|${j}|m" value="${esc(l.m)}" placeholder="Monto Bs" aria-label="Monto del lote"><button class="x" data-a="delLote" data-i="${i}" data-j="${j}" aria-label="Quitar lote">✕</button></div>`).join('')}
     <button class="btn sec ch" data-a="addLote" data-i="${i}">+ Otro lote</button> <span class="nota">Total: ${bs(p.lotes.reduce((a, l) => a + num(l.m), 0))}</span>
     <div class="fotos">${fotosDe(p.fotos)}<label class="subir">📷 Foto del cierre<input type="file" accept="image/*" capture="environment" data-foto="pto|${i}"></label></div></div>`).join('') || '<p class="nota">Esta caja no tiene puntos configurados.</p>'}
    ${otras.length ? `<div class="g2"><select id="nuevoPto" aria-label="Agregar otro punto">${otras.map((c) => `<option>${esc(c)}</option>`).join('')}</select><button class="btn sec ch" data-a="addPto">+ Tengo otro punto</button></div>` : ''}</div>
   <div class="card"><div class="paso"><span>5</span><div><b>Otros cobros</b><small>Los pagos móviles no se anotan: el sistema los confirma con el banco.</small></div></div>
    <div class="g3"><div><label for="cZe">Zelle ($)</label><input id="cZe" class="num" inputmode="decimal" data-b="zelle" value="${esc(b.zelle)}" placeholder="0,00"></div><div><label for="cUs">Binance / USDT ($)</label><input id="cUs" class="num" inputmode="decimal" data-b="usdt" value="${esc(b.usdt)}" placeholder="0,00"></div><div><label for="cCa">Cashea financiado ($)</label><input id="cCa" class="num" inputmode="decimal" data-b="cashea" value="${esc(b.cashea)}" placeholder="0,00"></div></div>
    <div class="fotos">${fotosDe(b.fotosCas)}<label class="subir">📷 Foto del cierre de Cashea<input type="file" accept="image/*" capture="environment" data-foto="cas"></label></div></div>
   <div class="card"><div class="paso"><span>6</span><div><b>Facturas manuales</b><small>Si hiciste facturas a mano, toma una foto de cada una.</small></div></div>
    <div class="fotos">${fotosDe(b.fotosMan)}<label class="subir">📷 Foto de factura manual<input type="file" accept="image/*" capture="environment" data-foto="man"></label></div></div>
   <div class="card"><div class="paso"><span>7</span><div><b>Observaciones</b><small>Cuéntale a la supervisora lo que pasó: un método mal registrado, un vuelto, algo raro.</small></div></div>
    <textarea rows="3" data-b="obs" placeholder="Ej.: la factura 130222 la cobré por pago móvil pero la registré como efectivo">${esc(b.obs)}</textarea></div>
   <button class="btn ama full" data-a="enviar">Enviar mi cierre</button><p class="nota" style="text-align:center">Al enviarlo ya no se puede cambiar. Solo la supervisora puede corregir.</p>`;
};
VISTAS.mis = () => `<div class="card"><h3>Mis cierres de este mes</h3>${(ST.mis || []).map((c) => { const D = declarado(c); return `<div class="caja"><span class="sem ${c.est === 'revisado' ? 'ok' : 'pv'}"></span><div><b>${fechaVE(c.fecha)}</b><span class="nota">${c.est === 'revisado' ? 'Revisado por la supervisora' : 'Enviado, por revisar'}</span></div><div class="der"><b>${usd(D.usd)}</b><span class="nota">${bs(D.bs)}</span></div></div>`; }).join('') || '<p class="nota">Todavía no has enviado cierres este mes.</p>'}</div>`;

async function comprimir(file) {
  const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No se pudo leer la foto.')); i.src = URL.createObjectURL(file); });
  const f = Math.min(1, 1100 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src);
  let q = 0.6, out = c.toDataURL('image/jpeg', q); while (out.length > 600000 && q > 0.3) { q -= 0.1; out = c.toDataURL('image/jpeg', q); } return out;
}
async function enviarCierre() {
  const b = ST.borr, caja = ST.me.caja, t = tiendaDe(caja), id = b.fecha + '_' + caja;
  const faltaFoto = b.puntos.some((p) => p.lotes.some((l) => num(l.m) > 0) && !p.fotos.length);
  if (faltaFoto) return toast('Falta la foto del cierre de algún punto.');
  if (b.fotosCas.length === 0 && num(b.cashea) > 0) return toast('Falta la foto del cierre de Cashea.');
  const ids = [...b.puntos.flatMap((p) => p.fotos), ...b.fotosCas, ...b.fotosMan];
  if (ids.some((x) => !ST.fotosMem[x])) return toast('Una foto se perdió al recargar la página. Tómala otra vez.', 5000);
  const ex = await db.collection('cierres').doc(id).get().catch(() => null);
  if (ex && ex.exists) return toast('Ya enviaste el cierre de ese día. Si hay un error, avísale a la supervisora.', 6000);
  const bt = $('[data-a=enviar]'); bt.disabled = true;
  try {
    let n = 0; for (const fid of ids) { bt.textContent = `Subiendo fotos… ${++n} de ${ids.length}`; await db.collection('fotos').doc(fid).set({ img: ST.fotosMem[fid], caja, tienda: t.id, fecha: b.fecha, mes: b.fecha.slice(0, 7), por: ST.user, ts: Date.now() }); }
    bt.textContent = 'Enviando cierre…';
    const doc = { ...JSON.parse(JSON.stringify(b)), id, caja, tienda: t.id, mes: b.fecha.slice(0, 7), por: ST.user, ts: Date.now(), est: 'enviado', corr: [] };
    await db.collection('cierres').doc(id).set(doc);
    localStorage.removeItem(claveBorr()); ST.fotosMem = {}; FotosTel.limpiar(); ST.borr = borrVacio(caja);
    $('.main').innerHTML = `<div class="card" style="text-align:center"><h3>✓ Cierre enviado</h3><p>${esc(nomCaja(caja))} · ${fechaVE(b.fecha)}</p><div class="kpis"><div class="kpi"><small>Efectivo $</small><b>${usd(declarado(doc).usd)}</b></div><div class="kpi"><small>Efectivo Bs</small><b>${bs(declarado(doc).bs)}</b></div><div class="kpi"><small>Puntos</small><b>${bs(Object.values(declarado(doc).puntos).reduce((a, v) => a + v, 0))}</b></div></div><p class="nota">La supervisora lo revisará contra PLADE. Ya puedes cerrar la página.</p><button class="btn sec" data-v="mis">Ver mis cierres</button></div>`;
  } catch (x) { bt.disabled = false; bt.textContent = 'Enviar mi cierre'; toast('No se pudo enviar: ' + (/permission/i.test(x.code || '') ? 'su usuario no tiene permiso para esta caja.' : (x.message || 'revise el internet')) + ' Lo escrito sigue guardado.', 7000); }
}

/* ───────── PLADE ───────── */
function catMet(cta, met) {
  const m = String(met).toUpperCase(), c = String(cta).toUpperCase().trim();
  if (c === 'SALDO CLIENTE' || m.includes('SALDO A CLIENTE')) return null;
  if (m.includes('CASHEA')) return 'cashea'; if (m.includes('BINANCE')) return 'usdt'; if (m.includes('DOLLAR BANESCO') || m.includes('ZELLE')) return 'zelle';
  if (c === 'CAJA DOLAR') return 'usd'; if (c === 'CAJA BOLIVAR') return 'bs';
  if (m.includes('PUNTO') || m.includes('PTO')) return 'pto'; if (m.includes('MOV') || m.includes('P.M')) return 'pm'; return 'otro';
}
async function leerPlade(file) {
  await cargarScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' }), ws = wb.Sheets[wb.SheetNames[0]];
  const filas = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
  const hi = filas.findIndex((r) => r.some((x) => String(x).trim().toUpperCase() === 'CUENTA') && r.some((x) => /M[ÉE]TODO/i.test(String(x))));
  if (hi < 0) throw new Error('Este archivo no parece el reporte de métodos de contado de PLADE (no encuentro las columnas CUENTA y MÉTODO).');
  const H = filas[hi].map((x) => String(x).trim().toUpperCase()), col = (re) => H.findIndex((h) => re.test(h));
  const iC = col(/^CUENTA$/), iM = col(/^M[ÉE]TODO$/), iU = col(/^USUARIO$/), iMo = col(/^MONTO \$$/), iCv = col(/^CONVERSI[ÓO]N$/), iF = col(/^FECHA PAGO$/), iFa = col(/^FACTURA$/), iFe = col(/^FECHA$/);
  const dias = {};
  for (const r of filas.slice(hi + 1)) {
    const caja = String(r[iU] || '').trim(); if (!caja) continue;
    let f = String(r[iF] || r[iFe] || '').trim(); if (/^\d{2}-\d{2}-\d{4}/.test(f)) f = f.slice(6, 10) + '-' + f.slice(3, 5) + '-' + f.slice(0, 2); else f = f.slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) continue;
    const k = catMet(r[iC], r[iM]); if (!k) continue;
    const conv = String(r[iCv] || ''), m$ = num(r[iMo]), mBs = /BS/i.test(conv) ? num(conv) : 0, cta = String(r[iC] || '').trim();
    const D = (dias[f] = dias[f] || { fecha: f, cajas: {} }), C = (D.cajas[caja] = D.cajas[caja] || { usd: 0, bs: 0, zelle: 0, usdt: 0, cashea: 0, pto: {}, pm: {}, otro: 0, facts: [] });
    if (k === 'usd' || k === 'zelle' || k === 'usdt' || k === 'cashea') C[k] += m$; else if (k === 'bs') C.bs += mBs; else if (k === 'pto' || k === 'pm') C[k][cta] = (C[k][cta] || 0) + mBs; else C.otro += m$;
    const fa = String(r[iFa] || '').trim(); if (fa && !C.facts.includes(fa)) C.facts.push(fa);
  }
  Object.values(dias).forEach((D) => Object.values(D.cajas).forEach((C) => { C.nFact = C.facts.length; delete C.facts; }));
  return dias;
}
VISTAS.plade = () => `<div class="card"><h3>Cargar el reporte de PLADE <small>mientras se instala el robot</small></h3>
  <p>En PLADE: <b>Reportes → Reporte de ventas → Métodos de contado</b>, del día que quieras, todas las cajas. Descárgalo en Excel y súbelo aquí.</p>
  <label class="subir">📄 Elegir el Excel de PLADE<input type="file" accept=".xlsx,.xls" id="fPlade"></label>
  <div id="pPrev"></div></div>`;
async function prevPlade(file) {
  const box = $('#pPrev'); box.innerHTML = '<p class="nota">Leyendo…</p>';
  try {
    const dias = await leerPlade(file); ST.pladeNuevo = dias; const fs = Object.keys(dias).sort();
    if (!fs.length) { box.innerHTML = '<div class="aviso pv">No encontré cobros con fecha en el archivo.</div>'; return; }
    box.innerHTML = fs.map((f) => { const D = dias[f]; return `<h4 style="margin:14px 0 6px">${fechaVE(f)} · ${Object.keys(D.cajas).length} cajas</h4><div class="tw"><table><thead><tr><th>Caja</th><th class="r">Efectivo $</th><th class="r">Efectivo Bs</th><th class="r">Puntos Bs</th><th class="r">Pago móvil Bs</th><th class="r">Zelle</th><th class="r">Binance</th><th class="r">Cashea</th><th class="r">Facturas</th></tr></thead><tbody>${Object.entries(D.cajas).sort().map(([c, C]) => `<tr><td>${esc(nomCaja(c))}<div class="nota">${esc(c)}</div></td><td class="r">${nf(C.usd)}</td><td class="r">${nf(C.bs)}</td><td class="r">${nf(Object.values(C.pto).reduce((a, v) => a + v, 0))}</td><td class="r">${nf(Object.values(C.pm).reduce((a, v) => a + v, 0))}</td><td class="r">${nf(C.zelle)}</td><td class="r">${nf(C.usdt)}</td><td class="r">${nf(C.cashea)}</td><td class="r">${C.nFact}</td></tr>`).join('')}</tbody></table></div>`; }).join('') + `<button class="btn full" style="margin-top:12px" data-a="guardarPlade">Guardar ${fs.length === 1 ? 'el día ' + fechaVE(fs[0]) : fs.length + ' días'}</button>`;
  } catch (x) { box.innerHTML = `<div class="aviso er">${esc(x.message)}</div>`; }
}

/* ───────── SUPERVISIÓN: semáforo y cuadre ───────── */
const CORR_CAMPOS = { usd: 'Efectivo $', bs: 'Efectivo Bs', zelle: 'Zelle $', usdt: 'Binance $', cashea: 'Cashea $' };
function conCorr(c) { const D = declarado(c), o = { ...D, puntos: { ...D.puntos } }; (c.corr || []).forEach((k) => { if (k.campo.startsWith('pto:')) o.puntos[k.campo.slice(4)] = k.nuevo; else o[k.campo] = k.nuevo; }); return o; }
function cuadre(c, P) {
  const D = conCorr(c), L = [];
  const add = (lab, campo, dec, pl, tipo) => { const dif = pl == null ? null : dec - pl, tol = tipo === 'bs' ? TOL_BS : TOL_USD; L.push({ lab, campo, dec, pl, dif, tipo, est: pl == null ? 'pv' : Math.abs(dif) <= tol ? 'ok' : 'er' }); };
  add('Efectivo en dólares', 'usd', D.usd, P ? P.usd : null, 'usd');
  add('Efectivo en bolívares', 'bs', D.bs, P ? P.bs : null, 'bs');
  const ctas = new Set([...Object.keys(D.puntos), ...Object.keys((P && P.pto) || {})]);
  ctas.forEach((k) => add('Punto · ' + k, 'pto:' + k, D.puntos[k] || 0, P ? ((P.pto || {})[k] || 0) : null, 'bs'));
  add('Zelle', 'zelle', D.zelle, P ? P.zelle : null, 'usd'); add('Binance', 'usdt', D.usdt, P ? P.usdt : null, 'usd'); add('Cashea', 'cashea', D.cashea, P ? P.cashea : null, 'usd');
  return L.filter((x) => x.dec || x.pl);
}
function estadoCaja(cajaId) {
  const c = ST.cierres.get(ST.fecha + '_' + cajaId), P = ST.plade && ST.plade.cajas[cajaId];
  if (!c) return P ? { s: 'er', t: 'Sin cierre: PLADE tiene ventas' } : { s: 'gr', t: 'Sin cierre ni ventas' };
  if (!P) return { s: 'pv', t: 'Falta el reporte de PLADE' };
  const L = cuadre(c, P), mal = L.filter((x) => x.est === 'er');
  if (c.est === 'revisado') return { s: mal.length ? 'pv' : 'ok', t: mal.length ? 'Revisado con diferencias' : 'Revisado' };
  return mal.length ? { s: 'er', t: mal.length + ' diferencia(s)' } : { s: 'ok', t: 'Cuadra' };
}
VISTAS.semaforo = () => {
  const ts = ST.cat.tiendas.filter((t) => misTiendas().includes(t.id) && (t.act || esAdmin())).filter((t) => ST.tienda === 'todas' || t.id === ST.tienda);
  const cajas = ts.flatMap((t) => t.cajas.map((c) => ({ t, c, e: estadoCaja(c.id) })));
  const n = (s) => cajas.filter((x) => x.e.s === s).length;
  return `<div class="filtros"><div><label for="sFe">Día</label><input type="date" id="sFe" value="${ST.fecha}"></div><div><label for="sTi">Tienda</label><select id="sTi"><option value="todas">Todas mis tiendas</option>${ST.cat.tiendas.filter((t) => misTiendas().includes(t.id)).map((t) => `<option value="${t.id}" ${ST.tienda === t.id ? 'selected' : ''}>${esc(t.nom)}${t.act ? '' : ' (inactiva)'}</option>`).join('')}</select></div></div>
   ${ST.plade ? `<div class="aviso ok">Reporte de PLADE de este día cargado ${ST.plade.por ? 'por ' + esc(ST.plade.por) : ''}.</div>` : `<div class="aviso pv">Todavía no se ha cargado el reporte de PLADE de este día. <button class="btn sec ch" data-v="plade">Cargarlo</button></div>`}
   <div class="kpis"><div class="kpi"><small>Cuadran</small><b>${n('ok')}</b></div><div class="kpi dest"><small>Por revisar</small><b>${n('pv')}</b></div><div class="kpi"><small>Con diferencia o sin cierre</small><b>${n('er')}</b></div><div class="kpi"><small>Cierres recibidos</small><b>${cajas.filter((x) => ST.cierres.has(ST.fecha + '_' + x.c.id)).length} de ${cajas.length}</b></div></div>
   ${ts.map((t) => `<div class="card"><h3>${esc(t.nom)}</h3>${t.cajas.map((c) => { const e = estadoCaja(c.id), ci = ST.cierres.get(ST.fecha + '_' + c.id), P = ST.plade && ST.plade.cajas[c.id]; return `<div class="caja" ${ci ? `data-det="${esc(ci.id)}"` : ''}><span class="sem ${e.s}"></span><div><b>${esc(c.nom)}</b><span class="nota">${esc(e.t)}${ci && ci.obs ? ' · 💬 tiene observación' : ''}</span></div><div class="der">${ci ? `<b>${usd(conCorr(ci).usd)}</b><span class="nota">${bs(conCorr(ci).bs)}</span>` : ''}${P ? `<span class="nota">${P.nFact != null ? P.nFact + ' facturas' : 'PLADE ✓'}</span>` : ''}</div></div>`; }).join('')}</div>`).join('')}`;
};
async function abrirDetalle(id) {
  const c = ST.cierres.get(id), P = ST.plade && ST.plade.cajas[c.caja], L = cuadre(c, P);
  const ids = [...(c.puntos || []).flatMap((p) => (p.fotos || []).map((f) => [f, 'Punto ' + p.cta])), ...(c.fotosCas || []).map((f) => [f, 'Cashea']), ...(c.fotosMan || []).map((f) => [f, 'Factura manual'])];
  const html = `<div class="aviso ${c.est === 'revisado' ? 'ok' : 'in'}">${c.est === 'revisado' ? `Revisado por ${esc(c.rev && c.rev.por)}.` : 'Enviado por el cajero, por revisar.'} Enviado ${new Date(c.ts).toLocaleString('es-VE')}.</div>
   ${c.obs ? `<div class="aviso pv"><b>Observación del cajero:</b> ${esc(c.obs)}</div>` : ''}
   <div class="tw"><table><thead><tr><th>Concepto</th><th class="r">Cajero</th><th class="r">PLADE</th><th class="r">Diferencia</th><th></th></tr></thead><tbody>${L.map((x) => `<tr><td>${esc(x.lab)}</td><td class="r">${nf(x.dec)}</td><td class="r">${x.pl == null ? '—' : nf(x.pl)}</td><td class="r">${x.dif == null ? '—' : nf(x.dif)}</td><td><span class="pill ${x.est}">${x.est === 'ok' ? 'Cuadra' : x.est === 'er' ? 'Revisar' : 'Falta PLADE'}</span> <button class="btn sec ch" data-corr="${esc(x.campo)}" data-lab="${esc(x.lab)}" data-val="${x.dec}">Corregir</button></td></tr>`).join('')}</tbody></table></div>
   <p class="nota">Tolerancia: Bs ${nf(TOL_BS, 0)} en bolívares; los dólares deben ser exactos.</p>
   <h4 style="margin:12px 0 6px">Detalle que escribió el cajero</h4>
   <div class="nota">Dólares contados ${usd(declarado(c).contUsd)} · fondo ${usd(num(c.fondoUsd))} · pagos ${usd(declarado(c).pagosUsd)} · enviado a administración ${usd(num(c.admUsd))}<br>Bolívares contados ${bs(declarado(c).contBs)} · fondo ${bs(num(c.fondoBs))} · pagos ${bs(declarado(c).pagosBs)} · enviado a administración ${bs(num(c.admBs))}</div>
   ${(c.pagos || []).length ? `<div class="nota">Pagos: ${c.pagos.map((p) => esc(p.d) + ' ' + (p.mon === 'usd' ? usd(num(p.v)) : bs(num(p.v)))).join(' · ')}</div>` : ''}
   ${(c.puntos || []).map((p) => `<div class="nota">Punto ${esc(p.cta)}: ${p.lotes.filter((l) => l.m).map((l) => 'lote ' + esc(l.l || '¿?') + ' ' + bs(num(l.m))).join(' · ') || 'sin lotes'}</div>`).join('')}
   ${(c.corr || []).length ? `<h4 style="margin:12px 0 6px">Correcciones</h4>${c.corr.map((k) => `<div class="nota">• ${esc(k.lab)}: ${nf(k.antes)} → <b>${nf(k.nuevo)}</b> · ${esc(k.motivo)} · ${esc(k.por)}</div>`).join('')}` : ''}
   <h4 style="margin:12px 0 6px">Fotos (${ids.length})</h4><div class="fotos" id="dFotos">${ids.map(([f, l]) => `<div style="text-align:center"><img alt="${esc(l)}" data-foto-id="${f}" style="background:#eee"><div class="nota">${esc(l)}</div></div>`).join('') || '<span class="nota">Sin fotos.</span>'}</div>`;
  modal(nomCaja(c.caja) + ' · ' + fechaVE(c.fecha), html, c.est === 'revisado' ? '' : `<button class="btn" data-a="revisado" data-id="${esc(id)}">Marcar como revisado</button>`);
  ST.det = id;
  for (const [f] of ids) { try { const d = await db.collection('fotos').doc(f).get(); const el = $(`img[data-foto-id="${f}"]`); if (el && d.exists) el.src = d.data().img; } catch { /* sin permiso o borrada */ } }
}
function modal(tit, html, pie = '') { cerrarModal(); const d = document.createElement('div'); d.className = 'modal'; d.innerHTML = `<div class="dlg" role="dialog" aria-label="${esc(tit)}"><header><b>${esc(tit)}</b><button data-a="cerrar" aria-label="Cerrar">×</button></header><div class="cu">${html}</div>${pie ? `<footer>${pie}</footer>` : ''}</div>`; document.body.appendChild(d); }
function cerrarModal() { $$('.modal').forEach((m) => m.remove()); }
async function corregir(campo, lab, val) {
  const nuevo = prompt(`${lab}\nEl cajero escribió ${nf(val)}.\n¿Cuál es el monto correcto?`); if (nuevo === null) return;
  const motivo = prompt('¿Por qué se corrige? (queda registrado)'); if (!motivo) return toast('La corrección necesita un motivo.');
  const c = ST.cierres.get(ST.det), corr = [...(c.corr || []).filter((k) => k.campo !== campo), { campo, lab, antes: val, nuevo: num(nuevo), motivo, por: ST.me ? ST.me.n || ST.user : ST.user, ts: Date.now() }];
  await db.collection('cierres').doc(c.id).update({ corr }); c.corr = corr; toast('Corrección guardada.'); pintar(); abrirDetalle(c.id);
}

/* ───────── ADMINISTRACIÓN ───────── */
VISTAS.usuarios = () => {
  const U = Object.entries(ST.cfg.usuarios || {}).sort((a, b) => (a[1].rol + a[1].n).localeCompare(b[1].rol + b[1].n));
  const ed = ST.uEd ? ST.cfg.usuarios[ST.uEd] : null;
  const cajasOpts = (sel) => ST.cat.tiendas.flatMap((t) => t.cajas.map((c) => `<option value="${esc(c.id)}" ${c.id === sel ? 'selected' : ''}>${esc(t.nom)} · ${esc(c.nom)}</option>`)).join('');
  const tiendasChk = (sel, pre) => `<div class="chips">${[['todas', 'Todas'], ...ST.cat.tiendas.map((t) => [t.id, t.nom])].map(([id, n]) => `<label><input type="checkbox" name="${pre}T" value="${id}" ${(sel || []).includes(id) ? 'checked' : ''}> ${esc(n)}</label>`).join('')}</div>`;
  return `<div class="card"><h3>Usuarios <small>${U.length}</small></h3><div class="tw"><table><thead><tr><th>Nombre</th><th>Usuario</th><th>Tipo</th><th>Tiendas / caja</th><th>Estado</th><th></th></tr></thead><tbody>${U.map(([e, u]) => `<tr><td><b>${esc(u.n)}</b></td><td class="nota">${esc(e.replace(DOMINIO, ''))}</td><td>${ROLES[u.rol] || u.rol}</td><td>${u.rol === 'cajero' ? esc(nomCaja(u.caja)) : (u.tiendas || []).map((t) => t === 'todas' ? 'Todas' : esc(nomTienda(t))).join(', ')}</td><td>${u.act ? '<span class="pill ok">Activo</span>' : '<span class="pill gr">Sin acceso</span>'}</td><td><button class="btn sec ch" data-ued="${esc(e)}">Editar</button></td></tr>`).join('')}</tbody></table></div></div>
   ${ed ? `<div class="card" id="uEd"><h3>Editar ${esc(ed.n)}</h3><form id="fEd"><div class="g2"><div><label for="eN">Nombre</label><input id="eN" value="${esc(ed.n)}"></div><div><label for="eR">Tipo</label><select id="eR">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${k === ed.rol ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
     <div><label for="eC">Caja (solo cajeros)</label><select id="eC"><option value="">—</option>${cajasOpts(ed.caja)}</select></div><div><label><input type="checkbox" id="eA" ${ed.act ? 'checked' : ''} style="width:auto"> Puede entrar</label></div></div>
     <label style="margin-top:8px">Tiendas que ve (supervisoras y analistas)</label>${tiendasChk(ed.tiendas, 'e')}
     <div style="display:flex;gap:8px;margin-top:12px"><button class="btn" type="submit">Guardar</button><button class="btn sec" type="button" data-a="cancelEd">Cancelar</button></div>
     <p class="nota">Para cambiarle la clave: Firebase → Authentication → Usuarios → los tres puntos del usuario → Restablecer contraseña, o elimínalo y créalo de nuevo aquí.</p></form></div>` : ''}
   <form class="card" id="fNuevo"><h3>Crear usuario</h3><div class="g2"><div><label for="nN">Nombre</label><input id="nN" required placeholder="Ej.: Caja 1 · Unda, o Victoria Villavicencio"></div><div><label for="nU">Usuario para entrar</label><input id="nU" required autocapitalize="none" placeholder="Ej.: caja1.unda  o un correo"></div>
     <div><label for="nC2">Clave inicial (mínimo 6)</label><input id="nC2" type="text" required minlength="6" autocomplete="new-password"></div><div><label for="nR">Tipo</label><select id="nR">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
     <div><label for="nCa">Caja (solo cajeros)</label><select id="nCa"><option value="">—</option>${cajasOpts('')}</select></div></div>
     <label style="margin-top:8px">Tiendas que ve (supervisoras y analistas)</label>${tiendasChk([], 'n')}
     <button class="btn" type="submit" style="margin-top:12px">Crear usuario</button><p class="nota">Tú inventas la clave y se la entregas a la persona en privado. Nunca la mandes por un grupo.</p></form>`;
};
async function crearUsuario() {
  const n = $('#nN').value.trim(), email = aEmail($('#nU').value), clave = $('#nC2').value, rol = $('#nR').value, caja = $('#nCa').value, tiendas = $$('input[name=nT]:checked').map((x) => x.value);
  if (rol === 'cajero' && !caja) return toast('Elige la caja del cajero.');
  if (rol !== 'cajero' && rol !== 'admin' && !tiendas.length) return toast('Elige las tiendas que verá.');
  if ((ST.cfg.usuarios || {})[email]) return toast('Ese usuario ya existe.');
  try {
    if (!app2) app2 = firebase.initializeApp(FB_CONFIG, 'crear');
    await app2.auth().createUserWithEmailAndPassword(email, clave).catch((x) => { if (x.code !== 'auth/email-already-in-use') throw x; });
    await app2.auth().signOut();
    const u = { n, rol, act: true, tiendas: rol === 'cajero' ? [tiendaDe(caja).id] : rol === 'admin' ? ['todas'] : tiendas, ...(rol === 'cajero' ? { caja } : {}) };
    await db.collection('config').doc('usuarios').set({ usuarios: { [email]: u } }, { merge: true });
    ST.cfg.usuarios[email] = u; pintar(); toast(`Usuario creado: ${email.replace(DOMINIO, '')}. Entrégale su clave en privado.`, 6000);
  } catch (x) { toast('No se pudo crear: ' + (x.code === 'auth/weak-password' ? 'la clave debe tener al menos 6 caracteres.' : x.code === 'auth/invalid-email' ? 'el usuario tiene caracteres no válidos.' : x.message), 7000); }
}
async function guardarEd() {
  const e = ST.uEd, u = { ...ST.cfg.usuarios[e], n: $('#eN').value.trim(), rol: $('#eR').value, act: $('#eA').checked }, caja = $('#eC').value, ts = $$('input[name=eT]:checked').map((x) => x.value);
  if (u.rol === 'cajero') { if (!caja) return toast('Elige la caja.'); u.caja = caja; u.tiendas = [tiendaDe(caja).id]; } else { delete u.caja; u.tiendas = u.rol === 'admin' ? ['todas'] : ts; }
  const usuarios = { ...ST.cfg.usuarios, [e]: u }; await db.collection('config').doc('usuarios').set({ usuarios }); ST.cfg.usuarios = usuarios; ST.uEd = null; pintar(); toast('Usuario guardado.');
}
VISTAS.cajas = () => `<div class="aviso in">Aquí decides qué tiendas están en el piloto y qué puntos tiene cada caja. El nombre de la caja debe ser igual al usuario de caja en PLADE.</div>
  ${ST.cat.tiendas.map((t, i) => `<div class="card"><h3>${esc(t.nom)} <small><label style="display:inline;font-weight:normal"><input type="checkbox" data-tact="${i}" ${t.act ? 'checked' : ''} style="width:auto"> Activa en el piloto</label></small></h3>
   <label>Cuentas de la tienda (una por línea, como aparecen en PLADE)</label><textarea rows="3" data-tcta="${i}">${esc(t.cuentas.join('\n'))}</textarea>
   <div class="tw" style="margin-top:10px"><table><thead><tr><th>Caja en PLADE</th><th>Nombre que se ve</th><th>Puntos (cuentas separadas por coma)</th></tr></thead><tbody>${t.cajas.map((c, j) => `<tr><td><b>${esc(c.id)}</b></td><td><input data-cnom="${i}|${j}" value="${esc(c.nom)}"></td><td><input data-cpto="${i}|${j}" value="${esc(c.puntos.join(', '))}"></td></tr>`).join('')}</tbody></table></div>
   <div class="g2" style="margin-top:8px"><input id="nCaja${i}" placeholder="Agregar caja: nombre exacto en PLADE"><button class="btn sec ch" data-a="addCaja" data-i="${i}">+ Agregar caja</button></div></div>`).join('')}
  <button class="btn full" data-a="guardarCat">Guardar cajas y puntos</button>`;
VISTAS.archivo = () => `<div class="card"><h3>Archivo mensual de fotos</h3><p>Cuando cierres un mes, descarga sus fotos en un ZIP (con una copia de todos los cierres) y libéralas de la nube. Los montos se quedan en el sistema.</p>
  <div class="filtros"><div><label for="aMes">Mes</label><input type="month" id="aMes" value="${hoyISO().slice(0, 7)}"></div><div><label for="aTi">Tienda</label><select id="aTi">${ST.cat.tiendas.map((t) => `<option value="${t.id}">${esc(t.nom)}</option>`).join('')}</select></div><div><button class="btn" data-a="archivar">Descargar y archivar</button></div></div></div>`;
async function archivar() {
  const mes = $('#aMes').value, ti = $('#aTi').value; if (!mes) return;
  await cargarScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
  toast('Buscando fotos…', 60000);
  const fs = await db.collection('fotos').where('mes', '==', mes).where('tienda', '==', ti).get(), cs = await db.collection('cierres').where('mes', '==', mes).where('tienda', '==', ti).get();
  if (fs.empty) return toast('No hay fotos de ese mes en esa tienda.');
  const base = nomTienda(ti).replace(/[^\p{L}\p{N} ._-]/gu, '') + ' ' + mes, zip = new JSZip(), car = zip.folder(base), cier = []; cs.forEach((d) => cier.push(d.data()));
  const nombre = {}; cier.forEach((c) => { (c.puntos || []).forEach((p) => (p.fotos || []).forEach((f, k) => nombre[f] = `${c.fecha} ${nomCaja(c.caja)} punto ${p.cta} ${k + 1}`)); (c.fotosCas || []).forEach((f, k) => nombre[f] = `${c.fecha} ${nomCaja(c.caja)} cashea ${k + 1}`); (c.fotosMan || []).forEach((f, k) => nombre[f] = `${c.fecha} ${nomCaja(c.caja)} factura manual ${k + 1}`); });
  fs.forEach((d) => { const x = d.data(); car.file(((nombre[d.id] || x.fecha + ' ' + d.id).replace(/[^\p{L}\p{N} ._-]/gu, '')) + '.jpg', x.img.split(',')[1], { base64: true }); });
  car.file('cierres del mes.json', JSON.stringify(cier, null, 1));
  const blob = await zip.generateAsync({ type: 'blob' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = base + '.zip'; document.body.appendChild(a); a.click(); a.remove();
  toast(`Se descargó ${base}.zip (${(blob.size / 1048576).toFixed(1)} MB).`, 5000);
  modal('Liberar espacio', `<p>Abre el ZIP y revisa que las fotos se ven. Guárdalo en tu computadora o en Drive.</p><p>Al confirmar se borran de la nube las <b>${fs.size}</b> fotos de ${esc(nomTienda(ti))} de ${mes}. Esto no se puede deshacer.</p>`, `<button class="btn rojo" data-a="borrarFotos" data-mes="${mes}" data-ti="${ti}">Ya lo guardé: borrar las fotos</button>`);
}

VISTAS.ayuda = () => `<div class="card"><h3>Cómo funciona</h3>
  <p><b>Cajero:</b> al cerrar la caja, abre esta página en el teléfono, cuenta los billetes, escribe los lotes de cada punto con su foto, Zelle, Binance y Cashea, y envía. No ve lo que vendió PLADE (cierre ciego) y después de enviar ya no puede cambiar nada.</p>
  <p><b>Supervisora:</b> carga el reporte de PLADE del día (hasta que el robot lo haga solo) y revisa el semáforo: verde cuadra, amarillo por revisar, rojo diferencia o caja sin cierre. Abre cada caja, ve las fotos, corrige con un motivo y marca como revisado.</p>
  <p><b>Tolerancia:</b> Bs ${nf(TOL_BS, 0)} en bolívares; dólares, Zelle, Binance y Cashea exactos.</p>
  <p><b>Fórmula del efectivo:</b> lo contado − el fondo con que abrió + los pagos hechos desde la caja + lo enviado a administración = lo que debió cobrar.</p>
  <p class="nota">Versión ${VERSION}. Las claves las crea la administradora y nunca se mandan por grupos.</p></div>`;

/* ───────── eventos ───────── */
document.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.target.id === 'fLogin') { const err = $('#lerr'); err.textContent = ''; try { await auth.signInWithEmailAndPassword(aEmail($('#lu').value), $('#lc').value); } catch (x) { err.textContent = /wrong-password|invalid-credential|user-not-found|invalid-login/.test(x.code || '') ? 'Usuario o clave incorrectos.' : x.code === 'auth/too-many-requests' ? 'Demasiados intentos. Espere unos minutos.' : 'No se pudo entrar: ' + (x.message || x); } }
  if (e.target.id === 'fNuevo') crearUsuario();
  if (e.target.id === 'fEd') guardarEd();
});
document.addEventListener('click', async (e) => {
  const v = e.target.closest('[data-v]'); if (v) { cerrarModal(); ST.vista = v.dataset.v; await cargarVista(); window.scrollTo(0, 0); return; }
  const det = e.target.closest('[data-det]'); if (det) return abrirDetalle(det.dataset.det);
  const co = e.target.closest('[data-corr]'); if (co) return corregir(co.dataset.corr, co.dataset.lab, num(co.dataset.val));
  const ue = e.target.closest('[data-ued]'); if (ue) { ST.uEd = ue.dataset.ued; pintar(); setTimeout(() => $('#uEd') && $('#uEd').scrollIntoView({ behavior: 'smooth' }), 50); return; }
  const im = e.target.closest('.dlg img[data-foto-id], [data-verlocal]'); if (im && im.src) { const w = window.open(''); if (w) w.document.write(`<img src="${im.src}" style="width:100%">`); return; }
  const a = e.target.closest('[data-a]'); if (!a) return;
  const b = ST.borr, re = () => { guardarBorrador(); const y = scrollY; pintar(); scrollTo(0, y); };
  switch (a.dataset.a) {
    case 'salir': if (confirm('¿Salir del sistema?')) { await auth.signOut(); } break;
    case 'cerrar': cerrarModal(); break;
    case 'addPago': b.pagos.push({ d: '', mon: 'bs', v: '' }); re(); break;
    case 'delPago': b.pagos.splice(+a.dataset.i, 1); re(); break;
    case 'addLote': b.puntos[+a.dataset.i].lotes.push({ l: '', m: '' }); re(); break;
    case 'delLote': { const p = b.puntos[+a.dataset.i]; p.lotes.splice(+a.dataset.j, 1); if (!p.lotes.length) p.lotes.push({ l: '', m: '' }); re(); break; }
    case 'addPto': b.puntos.push({ cta: $('#nuevoPto').value, lotes: [{ l: '', m: '' }], fotos: [] }); re(); break;
    case 'delFoto': { const id = a.dataset.id; b.puntos.forEach((p) => p.fotos = p.fotos.filter((f) => f !== id)); b.fotosCas = b.fotosCas.filter((f) => f !== id); b.fotosMan = b.fotosMan.filter((f) => f !== id); delete ST.fotosMem[id]; re(); break; }
    case 'enviar': if (confirm('¿Enviar tu cierre? Después ya no se puede cambiar.')) enviarCierre(); break;
    case 'guardarPlade': { a.disabled = true; try { for (const [f, D] of Object.entries(ST.pladeNuevo)) await db.collection('plade').doc(f).set({ ...D, por: ST.me ? ST.me.n || ST.user : ST.user, ts: Date.now() }); toast('Reporte guardado.'); ST.fecha = Object.keys(ST.pladeNuevo).sort().pop(); ST.vista = 'semaforo'; await cargarVista(); } catch (x) { a.disabled = false; toast('No se pudo guardar: ' + x.message, 6000); } break; }
    case 'revisado': { const c = ST.cierres.get(a.dataset.id); const rev = { por: ST.me ? ST.me.n || ST.user : ST.user, ts: Date.now() }; await db.collection('cierres').doc(c.id).update({ est: 'revisado', rev }); c.est = 'revisado'; c.rev = rev; cerrarModal(); pintar(); toast('Marcado como revisado.'); break; }
    case 'cancelEd': ST.uEd = null; pintar(); break;
    case 'addCaja': { const i = +a.dataset.i, id = $('#nCaja' + i).value.trim().toUpperCase(); if (!id) return; ST.cat.tiendas[i].cajas.push({ id, nom: id, puntos: [] }); pintar(); break; }
    case 'guardarCat': await db.collection('config').doc('catalogo').set(ST.cat); toast('Cajas y puntos guardados.'); break;
    case 'archivar': try { await archivar(); } catch (x) { toast('No se pudo archivar: ' + x.message, 6000); } break;
    case 'borrarFotos': { const fs = await db.collection('fotos').where('mes', '==', a.dataset.mes).where('tienda', '==', a.dataset.ti).get(); let n = 0; for (const d of fs.docs) { await d.ref.delete(); n++; } cerrarModal(); toast(n + ' fotos borradas de la nube.'); break; }
  }
});
document.addEventListener('input', (e) => {
  const x = e.target, b = ST.borr; if (!b) return;
  if (x.dataset.den) { const [k, d] = x.dataset.den.split('|'); b[k][d] = x.value; guardarBorrador(); const s = x.parentElement.querySelector('span'); if (s) s.textContent = nf(Number(d) * (num(x.value) || 0)); const card = x.closest('.card'), t = card && card.querySelector('.tot span:last-child'); if (t) { const D = declarado(b); t.textContent = k === 'usdB' ? usd(D.contUsd) : bs(D.contBs); } return; }
  if (x.dataset.b) { b[x.dataset.b] = x.value; guardarBorrador(); if (x.dataset.b === 'sueltos') { const t = x.closest('.card').querySelector('.tot span:last-child'); if (t) t.textContent = bs(declarado(b).contBs); } return; }
  if (x.dataset.pg) { const [i, k] = x.dataset.pg.split('|'); b.pagos[+i][k] = x.value; guardarBorrador(); return; }
  if (x.dataset.lt) { const [i, j, k] = x.dataset.lt.split('|'); b.puntos[+i].lotes[+j][k] = x.value; guardarBorrador(); return; }
});
document.addEventListener('change', async (e) => {
  const x = e.target;
  if (x.dataset.foto !== undefined && x.files && x.files[0]) {
    try { toast('Preparando la foto…'); const img = await comprimir(x.files[0]), id = nuevoId(); ST.fotosMem[id] = img; await FotosTel.put(id, img); const [t, i] = x.dataset.foto.split('|');
      if (t === 'pto') ST.borr.puntos[+i].fotos.push(id); else if (t === 'cas') ST.borr.fotosCas.push(id); else ST.borr.fotosMan.push(id);
      guardarBorrador(); const y = scrollY; pintar(); scrollTo(0, y); toast('Foto lista. Se sube al enviar el cierre.'); } catch (z) { toast(z.message); }
    return;
  }
  if (x.dataset.b === 'fecha') { ST.borr.fecha = x.value; guardarBorrador(); return; }
  if (x.dataset.pg) { const [i, k] = x.dataset.pg.split('|'); ST.borr.pagos[+i][k] = x.value; guardarBorrador(); return; }
  if (x.id === 'fPlade' && x.files[0]) return prevPlade(x.files[0]);
  if (x.id === 'sFe') { ST.fecha = x.value; await cargarVista(); return; }
  if (x.id === 'sTi') { ST.tienda = x.value; pintar(); return; }
  if (x.dataset.tact !== undefined) { ST.cat.tiendas[+x.dataset.tact].act = x.checked; return; }
  if (x.dataset.tcta !== undefined) { ST.cat.tiendas[+x.dataset.tcta].cuentas = x.value.split('\n').map((s) => s.trim().toUpperCase()).filter(Boolean); return; }
  if (x.dataset.cnom) { const [i, j] = x.dataset.cnom.split('|'); ST.cat.tiendas[+i].cajas[+j].nom = x.value; return; }
  if (x.dataset.cpto) { const [i, j] = x.dataset.cpto.split('|'); ST.cat.tiendas[+i].cajas[+j].puntos = x.value.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean); return; }
});
