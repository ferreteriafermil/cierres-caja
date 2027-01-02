'use strict';
/* ───────── Cierre del cajero (ciego) ───────── */
const FotosTel = {
  db: null,
  abrir() { return this.db ? Promise.resolve(this.db) : new Promise((ok) => { try { const r = indexedDB.open('fermil-cierres', 1); r.onupgradeneeded = () => r.result.createObjectStore('fotos'); r.onsuccess = () => ok(this.db = r.result); r.onerror = () => ok(null); } catch { ok(null); } }); },
  async put(id, img) { const d = await this.abrir(); if (!d) return; await new Promise((ok) => { const t = d.transaction('fotos', 'readwrite'); t.objectStore('fotos').put(img, id); t.oncomplete = ok; t.onerror = ok; }); },
  async get(id) { const d = await this.abrir(); if (!d) return null; return new Promise((ok) => { const r = d.transaction('fotos').objectStore('fotos').get(id); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); }); },
  async limpiar() { const d = await this.abrir(); if (!d) return; await new Promise((ok) => { const t = d.transaction('fotos', 'readwrite'); t.objectStore('fotos').clear(); t.oncomplete = ok; t.onerror = ok; }); }
};
const claveBorr = () => 'fermil.cierre2.' + ST.user;
const borrVacio = (caja, fecha = hoyISO()) => { const k = { pto: [...new Set(grupoDe(caja).flatMap((id) => (cajaDe(id) || {}).pto || []))] };
  return { fecha, caja, ini: { usd: {}, bs: {} }, iniAuto: false, fis: { usd: {}, bs: {} }, adm: { usd: {}, bs: {} }, pagos: [], puntos: (k.pto || []).map((c) => ({ cta: c, lotes: [{ l: '', m: '' }], fotos: [] })), zelle: '', usdt: '', cashea: '', fotos: { cas: [], man: [] }, obs: '' }; };
function guardarBorrador() { try { localStorage.setItem(claveBorr(), JSON.stringify(ST.borr)); } catch { /* sin espacio */ } }
async function prepararCierre() {
  const caja = ST.me.caja; if (!cajaDe(caja)) { ST.borr = null; return; }
  let b = null; try { b = JSON.parse(localStorage.getItem(claveBorr()) || 'null'); } catch { b = null; }
  ST.borr = b && b.caja === caja && b.ini ? b : borrVacio(caja);
  for (const id of [...ST.borr.puntos.flatMap((p) => p.fotos), ...ST.borr.fotos.cas, ...ST.borr.fotos.man]) { const img = await FotosTel.get(id); if (img) ST.fotosMem[id] = img; }
  await buscarCajaInicial();
}
async function buscarCajaInicial() {
  const b = ST.borr; if (!b || (b.iniHecho === b.fecha)) return;
  for (let i = 1; i <= 10; i++) {
    const f = masDias(b.fecha, -i);
    try { const d = await db.collection('cierres').doc(f + '_' + b.caja).get(); if (d.exists) { const c = d.data(); b.ini = { usd: sigDe(c, 'usd'), bs: sigDe(c, 'bs') }; b.iniAuto = f; b.iniHecho = b.fecha; guardarBorrador(); return; } } catch { /* sin permiso: sigue */ }
  }
  b.iniAuto = false; b.iniHecho = b.fecha; guardarBorrador();
}
const sigDe = (c, m) => { const o = {}; DEN[m].forEach((d) => { const q = (num((c.fis || {})[m]?.[d]) || 0) - (num((c.adm || {})[m]?.[d]) || 0); if (q) o[d] = q; }); return o; };
async function cargarMisCierres() { ST.mis = []; const snap = await db.collection('cierres').where('caja', '==', ST.me.caja).where('mes', '==', hoyISO().slice(0, 7)).get(); snap.forEach((d) => ST.mis.push({ ...d.data(), id: d.id })); ST.mis.sort((a, b) => b.fecha.localeCompare(a.fecha)); }

/* Lo que declaró el cajero, con las correcciones de la supervisora */
function declarado(c) {
  const corr = {}; (c.corr || []).forEach((k) => corr[k.campo] = k.nuevo);
  const pag = (m) => suma((c.pagos || []).filter((p) => p.mon === m), (p) => num(p.v));
  const o = { fisUsd: sumDen((c.fis || {}).usd), fisBs: sumDen((c.fis || {}).bs), iniUsd: sumDen((c.ini || {}).usd), iniBs: sumDen((c.ini || {}).bs), admUsd: sumDen((c.adm || {}).usd), admBs: sumDen((c.adm || {}).bs), pagUsd: pag('$'), pagBs: pag('Bs') };
  o.usd = o.fisUsd - o.iniUsd + o.pagUsd; o.bs = o.fisBs - o.iniBs + o.pagBs;
  o.puntos = {}; (c.puntos || []).forEach((p) => { o.puntos[p.cta] = (o.puntos[p.cta] || 0) + suma(p.lotes || [], (l) => num(l.m)); });
  o.zelle = num(c.zelle); o.usdt = num(c.usdt); o.cashea = num(c.cashea);
  Object.entries(corr).forEach(([k, v]) => { if (k.startsWith('pto:')) o.puntos[k.slice(4)] = v; else o[k] = v; });
  return o;
}
/* Cuadre método por método contra PLADE */
function cuadre(c, P) {
  const D = declarado(c), L = [];
  const add = (lab, campo, dec, pl, mon) => { const dif = pl == null ? null : dec - pl, tol = mon === 'Bs' ? TOL_BS : TOL_USD;
    L.push({ lab, campo, dec, pl, mon, dif, est: pl == null ? 'sp' : Math.abs(dif) <= TOL_USD ? 'ok' : Math.abs(dif) <= tol ? 'pv' : 'er' }); };
  add('Divisas en efectivo', 'usd', D.usd, P ? num(P.usd) : null, '$');
  add('Bolívares en efectivo', 'bs', D.bs, P ? num(P.bs) : null, 'Bs');
  const ctas = new Set([...Object.keys(D.puntos), ...Object.keys((P && P.pto) || {})]);
  ctas.forEach((k) => add('Punto · ' + k, 'pto:' + k, D.puntos[k] || 0, P ? num((P.pto || {})[k]) : null, 'Bs'));
  add('Zelle', 'zelle', D.zelle, P ? num(P.zelle) : null, '$');
  add('Binance', 'usdt', D.usdt, P ? num(P.usdt) : null, '$');
  add('Cashea', 'cashea', D.cashea, P ? num(P.cashea) : null, '$');
  return L.filter((x) => x.dec || x.pl);
}
const peor = (L) => !L ? 'na' : L.some((x) => x.est === 'er') ? 'er' : L.some((x) => x.est === 'sp') ? 'sp' : L.some((x) => x.est === 'pv') ? 'pv' : 'ok';
const valCaja = (Pk, campo) => !Pk ? 0 : campo.startsWith('pto:') ? num((Pk.pto || {})[campo.slice(4)]) : num(Pk[campo]);
/* Líneas del cuadre que le tocan a un usuario de caja: el efectivo, Zelle, Binance y Cashea van en la caja principal; cada punto va en la caja cuya cuenta lo registró */
function lineasDe(cajaId, L) {
  const pr = principalDe(cajaId), G = grupoDe(pr), PL = ST.dia.plade;
  return L.filter((l) => { if (!l.campo.startsWith('pto:')) return cajaId === pr;
    const dueno = G.find((k) => valCaja(PL && PL.cajas[k], l.campo)) || G.find((k) => ((cajaDe(k) || {}).pto || []).includes(l.campo.slice(4))) || pr; return dueno === cajaId; });
}
function estadoCaja(cajaId, detalle) {
  const pr = principalDe(cajaId), c = ST.dia.cierres.get(ST.dia.fecha + '_' + pr), P = pladeGrupo(ST.dia.plade, pr);
  if (!c) return detalle ? { e: P ? 'na' : null, mal: [] } : (P ? 'na' : null);
  if (c.rev) return detalle ? { e: 'rv', mal: [] } : 'rv';
  const L = cuadre(c, P), mios = grupoDe(pr).length > 1 ? lineasDe(cajaId, L) : L, e = mios.length ? peor(mios) : 'ok';
  return detalle ? { e, mal: mios.filter((l) => l.est === 'er' || l.est === 'pv') } : (cajaId === pr ? peor(L) : e);
}
const fmt = (mon, v) => mon === '$' ? usd(v) : bs(v);
function tablaCuadre(L, G = [], PL = null) {
  const multi = G.length > 1, cs = edita('semaforo');
  return `<div class="tw"><table><thead><tr><th>Método</th>${multi ? G.map((k) => `<th class="r">PLADE · ${esc(nomCaja(k))}</th>`).join('') : ''}<th class="r">${multi ? 'Total PLADE' : 'Según PLADE'}</th><th class="r">Declarado</th><th class="r">Diferencia</th><th>Estado</th>${cs ? '<th class="noimp"></th>' : ''}</tr></thead><tbody>${L.map((l) => `<tr><td><b>${esc(l.lab)}</b>${multi && l.campo.startsWith('pto:') ? `<div class="nota">usuario: ${esc(nomCaja(G.find((k) => lineasDe(k, [l]).length) || G[0]))}</div>` : ''}</td>${multi ? G.map((k) => { const v = valCaja(PL && PL.cajas[k], l.campo); return `<td class="r">${v ? fmt(l.mon, v) : '<span class="nota">—</span>'}</td>`; }).join('') : ''}<td class="r"><b>${l.pl == null ? '—' : fmt(l.mon, l.pl)}</b></td><td class="r">${fmt(l.mon, l.dec)}</td><td class="r" style="color:${l.dif < -0.009 ? 'var(--erl)' : l.dif > 0.009 ? 'var(--pvl)' : 'var(--okl)'}">${l.dif == null ? '' : (l.dif > 0 ? '+' : '') + fmt(l.mon, l.dif)}</td><td>${PILL[l.est]}</td>${cs ? `<td class="noimp"><button class="btn sec ch" data-corr="${esc(l.campo)}" data-lab="${esc(l.lab)}" data-val="${l.dec}">Corregir</button></td>` : ''}</tr>`).join('')}</tbody></table></div>`;
}

/* ---------- Formulario del cajero ---------- */
function tablaBill(grp, m, edit) {
  const b = ST.borr, o = b[grp][m] || {}, sim = m === 'usd' ? '$' : 'Bs';
  return `<div class="tw"><table class="bill"><thead><tr><th>Billete</th><th class="c">Cantidad</th><th class="r">Total</th></tr></thead><tbody>${DEN[m].map((d) => `<tr><td><b>${sim} ${d}</b></td><td class="c">${edit ? `<input type="number" min="0" inputmode="numeric" data-bill="${grp}|${m}|${d}" value="${o[d] || ''}" placeholder="0" aria-label="Billetes de ${sim} ${d}">` : (o[d] || '—')}</td><td class="r">${o[d] ? nf(d * o[d]) : ''}</td></tr>`).join('')}<tr class="tot"><td colspan="2">Total ${m === 'usd' ? 'divisas' : 'bolívares'}</td><td class="r">${sim} ${nf(sumDen(o))}</td></tr></tbody></table></div>`;
}
function tablaSig() {
  const b = ST.borr;
  return ['usd', 'bs'].map((m) => { const sim = m === 'usd' ? '$' : 'Bs', s = sigDe(b, m);
    return `<div><h4 class="sub">${m === 'usd' ? 'Divisas' : 'Bolívares'}</h4><div class="tw"><table class="bill"><thead><tr><th>Billete</th><th class="c">Cantidad</th><th class="r">Total</th></tr></thead><tbody>${Object.entries(s).map(([d, q]) => `<tr><td><b>${sim} ${d}</b></td><td class="c" style="${q < 0 ? 'color:var(--erl)' : ''}">${q}</td><td class="r">${nf(q * d)}</td></tr>`).join('') || '<tr><td colspan="3" class="nota">Sin billetes</td></tr>'}<tr class="tot"><td colspan="2">Queda para mañana</td><td class="r">${sim} ${nf(sumDen(s))}</td></tr></tbody></table></div></div>`; }).join('');
}
const fotoMini = (ids) => ids.map((id) => ST.fotosMem[id] ? `<span class="fmini"><img src="${ST.fotosMem[id]}" alt="Foto"><button type="button" class="x" data-a="delFoto" data-id="${id}" aria-label="Quitar foto">✕</button></span>` : '<span class="pill pv">Foto perdida: tómala otra vez</span>').join('');
VISTAS.cierre = () => {
  if (!esCajero()) return cierreVistaSup();
  const b = ST.borr; if (!b) return `<div class="aviso er">Su usuario no tiene una caja asignada. Avise a la administradora.</div>`;
  const caja = b.caja, t = tiendaDe(caja), hoy = ST.mis && ST.mis.find((c) => c.fecha === b.fecha);
  const paso = (n, tt, p) => `<div class="paso"><span>${n}</span><div><b>${tt}</b>${p ? `<small>${p}</small>` : ''}</div></div>`;
  const ctas = ST.cat.cuentas.filter((c) => c.act && c.ti === t.id && !b.puntos.some((p) => p.cta === c.p));
  const G = grupoDe(caja), head = tit(`Cierre de caja · ${esc(nomCaja(caja))}`, `${esc(t.nom)}${G.length > 1 ? ' · Incluye ' + G.slice(1).map((x) => esc(nomCaja(x))).join(' y ') + ': cuenta todo el dinero de la gaveta junto' : ''} · No verás lo que registró PLADE: es un cierre ciego.`);
  if (hoy) return head + `<div class="aviso ok"><b>Ya enviaste el cierre del ${fechaVE(b.fecha)}.</b> Si hay un error, avísale a la supervisora: solo ella puede corregir.</div>` + misCierres() + `<div class="card form"><div class="f a6"><label for="cFe">Hacer el cierre de otro día</label><input type="date" id="cFe" value="${b.fecha}" max="${hoyISO()}"></div></div>`;
  return head + `<div class="card form"><div class="f a4"><label for="cFe">Día del cierre</label><input type="date" id="cFe" value="${b.fecha}" max="${hoyISO()}"></div><div class="f a8"><div class="aviso in" style="margin:18px 0 0">Lo que escribas se guarda en el teléfono hasta que lo envíes.</div></div></div>
   <form id="fCierre">
   <div class="card">${paso(1, 'Caja inicial', b.iniAuto ? `Viene sola del cierre del ${fechaVE(b.iniAuto)}. No se puede cambiar.` : 'No encontré tu cierre anterior: escribe con cuántos billetes abriste.')}<div class="g2b"><div><h4 class="sub">Divisas</h4>${tablaBill('ini', 'usd', !b.iniAuto)}</div><div><h4 class="sub">Bolívares</h4>${tablaBill('ini', 'bs', !b.iniAuto)}</div></div></div>
   <div class="card">${paso(2, 'Cuenta el dinero que tienes ahora', 'Escribe cuántos billetes hay de cada uno. El total se calcula solo.')}<div class="g2b"><div><h4 class="sub">Divisas</h4>${tablaBill('fis', 'usd', true)}</div><div><h4 class="sub">Bolívares</h4>${tablaBill('fis', 'bs', true)}</div></div></div>
   <div class="card">${paso(3, 'Lo que salió de la caja', 'Cada pago hecho con dinero de la caja en su propia línea. Y los billetes que envías a administración.')}
    <h4 class="sub">Pagos y gastos hechos desde la caja</h4><div class="tw"><table><thead><tr><th>Concepto</th><th>Moneda</th><th class="r">Monto</th><th></th></tr></thead><tbody>${b.pagos.map((p, i) => `<tr><td><input data-pg="${i}|c" value="${esc(p.c)}" placeholder="Ej.: pago de caleteros" aria-label="Concepto"></td><td><select data-pg="${i}|mon" aria-label="Moneda"><option ${p.mon === '$' ? 'selected' : ''}>$</option><option ${p.mon === 'Bs' ? 'selected' : ''}>Bs</option></select></td><td class="r"><input class="num" inputmode="decimal" data-pg="${i}|v" value="${esc(p.v)}" placeholder="0,00" aria-label="Monto"></td><td><button type="button" class="btn rojo ch" data-a="delPago" data-i="${i}">Quitar</button></td></tr>`).join('') || '<tr><td colspan="4" class="nota">Sin pagos desde caja</td></tr>'}</tbody></table></div><button type="button" class="btn sec ch" data-a="addPago" style="margin-top:8px">+ Agregar un pago</button>
    <div class="g2b" style="margin-top:14px"><div><h4 class="sub">Enviar a administración · divisas</h4>${tablaBill('adm', 'usd', true)}</div><div><h4 class="sub">Enviar a administración · bolívares</h4>${tablaBill('adm', 'bs', true)}</div></div></div>
   <div class="card">${paso(4, 'Caja para mañana', 'Lo contado menos lo enviado a administración. Será tu caja inicial de mañana.')}<div class="g2b">${tablaSig()}</div></div>
   <div class="card">${paso(5, 'Cierre de los puntos', 'Un recuadro por cada punto. Escribe cada lote del recibo y toma su foto.')}
    <div class="g2b">${b.puntos.map((p, i) => `<div class="blq"><h4>Punto · ${esc(p.cta)}</h4><table><tr class="h"><th>Número de lote</th><th class="r">Monto Bs</th><th></th></tr>${p.lotes.map((l, j) => `<tr><td><input inputmode="numeric" data-lt="${i}|${j}|l" value="${esc(l.l)}" placeholder="Ej.: 000369" aria-label="Lote"></td><td class="r"><input class="num" inputmode="decimal" data-lt="${i}|${j}|m" value="${esc(l.m)}" placeholder="0,00" aria-label="Monto del lote"></td><td>${p.lotes.length > 1 ? `<button type="button" class="btn rojo ch" data-a="delLote" data-i="${i}" data-j="${j}">Quitar</button>` : ''}</td></tr>`).join('')}
     <tr class="t"><td>Total del punto</td><td class="r">${nf(suma(p.lotes, (l) => num(l.m)))}</td><td></td></tr></table>
     <div style="padding:8px 10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="btn sec ch" data-a="addLote" data-i="${i}">+ Otro lote</button><label class="btn sec ch" style="cursor:pointer">📷 Foto del cierre<input type="file" accept="image/*" capture="environment" data-foto="pto|${i}" style="display:none"></label>${fotoMini(p.fotos)}</div></div>`).join('') || '<div class="aviso in" style="margin:0">Esta caja no tiene punto asignado.</div>'}</div>
    ${ctas.length ? `<div class="form" style="margin-top:10px"><div class="f a6"><label for="nuevoPto">¿Usaste otro punto hoy?</label><select id="nuevoPto">${ctas.map((c) => `<option value="${esc(c.p)}">${esc(c.b)} · ${esc(c.p)}</option>`).join('')}</select></div><div class="f a3"><label>&nbsp;</label><button type="button" class="btn sec" data-a="addPto">+ Tengo otro punto</button></div></div>` : ''}</div>
   <div class="card">${paso(6, 'Otros cobros', 'Los pagos móviles no se anotan: el sistema los toma de PLADE y los confirma con el banco.')}
    <div class="form"><div class="f a4"><label for="cZel">Zelle ($)</label><input class="num" id="cZel" inputmode="decimal" data-b="zelle" value="${esc(b.zelle)}" placeholder="0,00"></div><div class="f a4"><label for="cUsdt">Binance / USDT ($)</label><input class="num" id="cUsdt" inputmode="decimal" data-b="usdt" value="${esc(b.usdt)}" placeholder="0,00"></div><div class="f a4"><label for="cCas">Cashea financiado ($)</label><input class="num" id="cCas" inputmode="decimal" data-b="cashea" value="${esc(b.cashea)}" placeholder="0,00"></div></div>
    <div class="slots" style="margin-top:10px"><div class="slot"><b>Cierre de Cashea</b>${fotoMini(b.fotos.cas)}<label class="btn sec ch" style="cursor:pointer">📷 Tomar o subir foto<input type="file" accept="image/*" capture="environment" data-foto="cas" style="display:none"></label></div>
     <div class="slot"><b>Facturas manuales (si hubo)</b>${fotoMini(b.fotos.man)}<label class="btn sec ch" style="cursor:pointer">📷 Tomar o subir foto<input type="file" accept="image/*" capture="environment" data-foto="man" style="display:none"></label></div></div></div>
   <div class="card">${paso(7, 'Observaciones', 'Cuéntale a la supervisora lo que pasó: un método mal registrado, un vuelto, un cliente que pagó después…')}<textarea data-b="obs" rows="3" placeholder="Ej.: la factura 130222 la cobré por pago móvil pero la registré como efectivo" style="width:100%">${esc(b.obs)}</textarea></div>
   <button class="btn ama" style="width:100%;padding:14px;font-size:16px;margin-bottom:20px" type="submit">Enviar mi cierre (ya no se podrá cambiar)</button></form>` + misCierres();
};
const misCierres = () => `<div class="card"><h3>Mis cierres de este mes</h3>${(ST.mis || []).map((c) => { const D = declarado(c); return `<div class="caja"><span class="sem ${c.rev ? 'ok' : 'pv'}"></span><div><b>${fechaVE(c.fecha)}</b><span class="nota">${c.rev ? 'Revisado por la supervisora' : 'Enviado, por revisar'}</span></div><div class="der"><b>${usd(D.usd)}</b><span class="nota">${bs(D.bs)}</span></div></div>`; }).join('') || '<p class="nota">Todavía no has enviado cierres este mes.</p>'}</div>`;
async function enviarCierre() {
  const b = ST.borr, caja = b.caja, t = tiendaDe(caja), id = b.fecha + '_' + caja;
  if (!sumDen(b.fis.usd) && !sumDen(b.fis.bs)) return toast('Falta contar el dinero (paso 2).');
  if (b.puntos.some((p) => p.lotes.some((l) => num(l.m) > 0) && !p.fotos.length)) return toast('Falta la foto del cierre de algún punto.');
  if (num(b.cashea) > 0 && !b.fotos.cas.length) return toast('Falta la foto del cierre de Cashea.');
  const neg = ['usd', 'bs'].some((m) => Object.values(sigDe(b, m)).some((q) => q < 0)); if (neg) return toast('Estás enviando a administración más billetes de los que contaste. Revisa el paso 3.', 6000);
  const ids = [...b.puntos.flatMap((p) => p.fotos.map((f) => [f, 'pto', p.cta])), ...b.fotos.cas.map((f) => [f, 'cas', '']), ...b.fotos.man.map((f) => [f, 'man', ''])];
  if (ids.some(([x]) => !ST.fotosMem[x])) return toast('Una foto se perdió al recargar la página. Tómala otra vez.', 5000);
  if (!confirm(`¿Enviar el cierre del ${fechaVE(b.fecha)}? Después ya no se puede cambiar.`)) return;
  const bt = $('#fCierre button[type=submit]'); bt.disabled = true;
  try {
    const ex = await db.collection('cierres').doc(id).get().catch(() => null);
    if (ex && ex.exists) { bt.disabled = false; return toast('Ya enviaste el cierre de ese día. Si hay un error, avísale a la supervisora.', 6000); }
    let n = 0; for (const [fid, tp, sub] of ids) { bt.textContent = `Subiendo fotos… ${++n} de ${ids.length}`; await db.collection('fotos').doc(fid).set({ img: ST.fotosMem[fid], caja, tienda: t.id, fecha: b.fecha, mes: b.fecha.slice(0, 7), t: tp, sub, por: ST.user, ts: Date.now() }); }
    bt.textContent = 'Enviando cierre…';
    const doc = { ...JSON.parse(JSON.stringify(b)), listaFotos: ids.map(([f, tp, sub]) => ({ id: f, t: tp, sub })), id, caja, tienda: t.id, mes: b.fecha.slice(0, 7), por: ST.user, nom: quien(), ts: Date.now(), corr: [], rev: null };
    delete doc.iniHecho; await db.collection('cierres').doc(id).set(doc);
    localStorage.removeItem(claveBorr()); ST.fotosMem = {}; FotosTel.limpiar(); ST.borr = borrVacio(caja); ST.borr.iniHecho = null; await buscarCajaInicial();
    toast('✓ Cierre enviado. La supervisora lo revisará contra PLADE.', 6000); await ir('cierre');
  } catch (x) { bt.disabled = false; bt.textContent = 'Enviar mi cierre (ya no se podrá cambiar)'; toast('No se pudo enviar: ' + (/permission/i.test(x.code || '') ? 'su usuario no tiene permiso para esta caja.' : (x.message || 'revise el internet')) + ' Lo escrito sigue guardado.', 7000); }
}

/* Vista del cierre para la supervisora: ver cualquier caja */
function cierreVistaSup() {
  const t = tiendaAct();
  return tit('Cierre del cajero', 'Los cajeros hacen su cierre desde el teléfono con su propio usuario. Aquí ves lo que envió cada caja de la tienda.') +
  `<div class="card"><h3>${esc(t.nom)} · ${fechaVE(ST.fecha)}</h3>${t.cajas.map((k) => { const c = ST.dia.cierres.get(ST.fecha + '_' + k.id); return `<div class="caja ${c ? 'clic' : ''}" ${c ? `data-det="${esc(c.id)}"` : ''}><span class="sem ${c ? (c.rev ? 'ok' : 'pv') : 'gr'}"></span><div><b>${esc(k.nom)}</b><span class="nota">${c ? 'Enviado por ' + esc(c.nom || c.por) + ' · ' + new Date(c.ts).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' }) : 'Sin cierre'}</span></div><div class="der">${c ? `<b>${usd(declarado(c).usd)}</b><span class="nota">${bs(declarado(c).bs)}</span>` : ''}</div></div>`; }).join('')}</div>`;
}

/* ---------- Panel del día ---------- */
VISTAS.inicio = () => {
  const P = ST.dia.plade, ts = tiendasMias().map((id) => ST.cat.tiendas.find((t) => t.id === id)).filter((t) => t.act);
  const tz = tasaDia(ST.fecha);
  const totT = (t) => suma(t.cajas, (k) => { const p = P && P.cajas[k.id]; if (!p) return 0; const b = num(p.bs) + suma(Object.values(p.pto || {})) + suma(Object.values(p.pm || {})); return num(p.usd) + num(p.zelle) + num(p.usdt) + num(p.cashea) + (tz ? b / tz : 0); });
  const est = ts.flatMap((t) => t.cajas.map((k) => estadoCaja(k.id))).filter(Boolean);
  const cnt = (e) => est.filter((x) => x === e).length;
  const sinCierre = [...new Set(ts.flatMap((t) => t.cajas.filter((k) => P && P.cajas[k.id] && !ST.dia.cierres.get(ST.fecha + '_' + principalDe(k.id))).map((k) => principalDe(k.id))))].map((id) => ({ id }));
  const tot = suma(ts, totT);
  const al = [];
  if (!P) al.push(['media', 'Falta el reporte de PLADE de este día', 'El robot lo sube solo 30 minutos después del cierre (7:30 p. m.; sábado 6:30 p. m.; domingo 1:30 p. m.). También puedes cargarlo a mano en Robot PLADE.', 'robot']);
  if (!tz) al.push(['media', 'Falta la tasa especial del día', 'Sin tasa, los bolívares no se pueden pasar a dólares en el panel ni en el estado financiero.', 'tasa']);
  sinCierre.forEach((k) => al.push(['alta', `${nomCaja(k.id)}: vendió en PLADE y no envió su cierre`, 'Avisar al cajero para que lo envíe desde su teléfono.', 'semaforo']));
  ST.dia.cierres.forEach((c) => { if (c.obs) al.push(['info', `${nomCaja(c.caja)} dejó una observación`, c.obs, 'semaforo']); });
  const rows = ts.map((t) => { const e = t.cajas.map((k) => estadoCaja(k.id)).filter(Boolean); const s = e.includes('er') ? 'er' : e.includes('na') ? 'na' : e.includes('sp') ? 'sp' : e.includes('pv') ? 'pv' : e.length ? 'ok' : 'na';
    return `<tr class="clic" data-v="semaforo"><td><b>${esc(t.nom)}</b><div class="nota">${t.cajas.length} cajas · ${t.cajas.filter((k) => ST.dia.cierres.get(ST.fecha + '_' + k.id)).length} cierres enviados</div></td><td class="r">${P ? usd(totT(t)) : '—'}</td><td class="r">${tot ? nf(totT(t) / tot * 100, 1) + ' %' : '—'}</td><td>${PILL[s]}</td></tr>`; }).join('');
  return tit(`Panel del día · ${fechaVE(ST.fecha)}`, 'Lo cobrado en cada tienda según PLADE y el estado de los cierres de caja.') +
  `<div class="kpis">${kpi('Cobrado en el grupo', P ? usd(tot) : 'Falta PLADE', tz ? 'Bolívares a tasa especial Bs ' + nf(tz) : 'Bolívares sin convertir: falta la tasa', true)}${kpi('Cierres enviados', ST.dia.cierres.size, 'de ' + suma(ts, (t) => t.cajas.length) + ' cajas')}${kpi('Cajas que cuadraron', cnt('ok') + cnt('rv'), cnt('pv') + ' con diferencia menor')}${kpi('Cajas por revisar', cnt('er') + cnt('na'), cnt('na') + ' sin cierre')}</div>
  <div class="g2"><div class="card"><h3>Cobrado por tienda <small>clic para ver sus cajas</small></h3><div class="tw"><table><thead><tr><th>Tienda</th><th class="r">Cobrado</th><th class="r">Peso</th><th>Estado</th></tr></thead><tbody>${rows}<tr class="tot"><td>Total</td><td class="r">${P ? usd(tot) : '—'}</td><td class="r">100 %</td><td></td></tr></tbody></table></div></div>
  <div class="card"><h3>Lo que hay que atender</h3>${al.map((a) => `<div class="al ${a[0]}" data-v="${a[3]}"><div><span class="em">${a[0] === 'alta' ? 'Importante' : a[0] === 'media' ? 'Revisar' : 'Aviso'}</span><b>${esc(a[1])}</b><span>${esc(a[2])}</span></div></div>`).join('') || '<div class="aviso ok" style="margin:0">Todo en orden por ahora.</div>'}</div></div>`;
};

/* ---------- Semáforo ---------- */
const METS = [['usd', 'Divisas $'], ['bs', 'Bolívares'], ['pto', 'Puntos Bs'], ['pm', 'Pago móvil Bs'], ['zelle', 'Zelle $'], ['usdt', 'Binance $'], ['cashea', 'Cashea $']];
VISTAS.semaforo = () => {
  const P = ST.dia.plade;
  let h = tit(`Semáforo de cajas · ${fechaVE(ST.fecha)}`, `Verde: cuadró · amarillo: diferencia dentro de la tolerancia (Bs ${nf(TOL_BS, 0)}) · rojo: revisar. Divisas, Zelle, Binance y Cashea deben ser exactos.`);
  h += P ? `<div class="aviso ok">Reporte de PLADE de este día cargado por ${esc(P.por || '—')}${P.ts ? ' · ' + new Date(P.ts).toLocaleString('es-VE') : ''}</div>` : `<div class="aviso pv">Todavía no está el reporte de PLADE de este día. El robot lo sube 30 minutos después del cierre de la tienda. ${edita('robot') ? '<button class="btn sec ch" data-v="robot">Cargarlo a mano</button>' : ''}</div>`;
  tiendasMias().map((id) => ST.cat.tiendas.find((t) => t.id === id)).filter((t) => t.act || t.cajas.some((k) => ST.dia.cierres.get(ST.fecha + '_' + k.id))).forEach((t) => {
    h += `<div class="card"><h3>${esc(t.nom)}</h3><div class="tw"><table class="ord"><thead><tr><th>Caja</th><th>Estado</th><th>Cajero</th>${METS.map(([, l]) => `<th class="r">${l}</th>`).join('')}</tr></thead><tbody>${t.cajas.map((k) => {
      const sec = principalDe(k.id) !== k.id, c = ST.dia.cierres.get(ST.fecha + '_' + principalDe(k.id)), p = P && P.cajas[k.id], ED = estadoCaja(k.id, true), e = ED.e;
      const v = (m) => !p ? '' : m === 'pto' || m === 'pm' ? nf(suma(Object.values(p[m] || {}))) : m === 'bs' ? nf(p.bs) : nf(p[m]);
      return `<tr class="${c ? 'clic' : ''}" ${c ? `data-det="${esc(c.id)}"` : ''}><td><b>${esc(k.nom)}</b><div class="nota">${esc(k.id)}${sec ? ' · se cierra con ' + esc(nomCaja(principalDe(k.id))) : ''}</div></td><td>${e ? PILL[e] : '<span class="nota">Sin movimiento</span>'}${c && c.obs && !sec ? ' 💬' : ''}${ED.mal.length ? `<div class="nota" style="color:var(--erl)">${ED.mal.map((l) => esc(l.lab) + ' ' + (l.dif > 0 ? '+' : '') + fmt(l.mon, l.dif)).join('<br>')}</div>` : ''}</td><td>${c ? esc(c.nom || c.por) : '<span class="nota">—</span>'}</td>${METS.map(([m]) => `<td class="r">${v(m)}</td>`).join('')}</tr>`; }).join('')}${P ? `<tr class="tot"><td colspan="3">Total de la tienda</td>${METS.map(([m]) => `<td class="r">${nf(suma(t.cajas, (k) => { const p = P.cajas[k.id]; return !p ? 0 : m === 'pto' || m === 'pm' ? suma(Object.values(p[m] || {})) : num(p[m]); }))}</td>`).join('')}</tr>` : ''}</tbody></table></div></div>`;
  });
  return h + '<p class="mini">Las cifras son las de PLADE. Clic en una caja con cierre para ver su cuadre, las fotos y corregir.</p>';
};
async function abrirDetalle(id) {
  const c = ST.dia.cierres.get(id); if (!c) return; ST.det = id;
  const P = pladeGrupo(ST.dia.plade, c.caja), L = cuadre(c, P), D = declarado(c), G = grupoDe(c.caja);
  const fotos = c.listaFotos || [];
  const html = (G.length > 1 ? `<div class="aviso in">Esta caja se cierra junto con ${G.slice(1).map((x) => '<b>' + esc(nomCaja(x)) + '</b>').join(', ')}: lo de PLADE es la suma de ${G.length} usuarios de caja.</div>` : '') + `<div class="aviso ${c.rev ? 'ok' : 'in'}">${c.rev ? `Revisado por ${esc(c.rev.por)}.` : 'Enviado por el cajero, por revisar.'} Enviado por ${esc(c.nom || c.por)} el ${new Date(c.ts).toLocaleString('es-VE')}</div>
   ${c.obs ? `<div class="aviso pv"><b>Observación del cajero:</b> ${esc(c.obs)}</div>` : ''}
   ${tablaCuadre(L, G, ST.dia.plade)}
   <h4 class="sub">Cómo se calculó el efectivo</h4><div class="nota">Divisas: contó ${usd(D.fisUsd)} − caja inicial ${usd(D.iniUsd)} + pagos desde caja ${usd(D.pagUsd)} = <b>${usd(D.usd)}</b>. Envió a administración ${usd(D.admUsd)}.<br>Bolívares: contó ${bs(D.fisBs)} − caja inicial ${bs(D.iniBs)} + pagos ${bs(D.pagBs)} = <b>${bs(D.bs)}</b>. Envió a administración ${bs(D.admBs)}.${c.iniAuto ? '' : '<br><b>La caja inicial la escribió el cajero</b> (no había cierre anterior).'}</div>
   ${(c.pagos || []).length ? `<div class="nota" style="margin-top:6px">Pagos: ${c.pagos.map((p) => esc(p.c) + ' ' + (p.mon === '$' ? usd(num(p.v)) : bs(num(p.v)))).join(' · ')}</div>` : ''}
   ${(c.puntos || []).map((p) => `<div class="nota">Punto ${esc(p.cta)}: ${p.lotes.filter((l) => l.m).map((l) => 'lote ' + esc(l.l || '¿?') + ' ' + bs(num(l.m))).join(' · ') || 'sin lotes'}</div>`).join('')}
   ${P && Object.keys(P.pm || {}).length ? `<div class="nota">Pago móvil según PLADE: ${Object.entries(P.pm).map(([k, v]) => esc(k) + ' ' + bs(v)).join(' · ')} (se confirma con el banco).</div>` : ''}
   ${(c.corr || []).length ? `<h4 class="sub">Correcciones</h4>${c.corr.map((k) => `<div class="nota">• ${esc(k.lab)}: ${nf(k.antes)} → <b>${nf(k.nuevo)}</b> · ${esc(k.motivo)} · ${esc(k.por)}</div>`).join('')}` : ''}
   <h4 class="sub">Fotos (${fotos.length})</h4><div class="fotos">${fotos.map((f) => `<div style="text-align:center"><img alt="${esc(FT_TIPO[f.t])}" data-foto-id="${f.id}" style="background:#eee;max-width:160px;cursor:zoom-in"><div class="nota">${esc(FT_TIPO[f.t])}${f.sub ? ' · ' + esc(f.sub) : ''}</div></div>`).join('') || '<span class="nota">Sin fotos.</span>'}</div>`;
  modal(nomCaja(c.caja) + ' · ' + fechaVE(c.fecha), html, edita('semaforo') ? (c.rev ? `<button class="btn sec" data-a="desrevisar" data-id="${esc(id)}">Quitar revisado</button>` : `<button class="btn" data-a="revisado" data-id="${esc(id)}">Marcar como revisado</button>`) : '');
  for (const f of fotos) { try { const d = await db.collection('fotos').doc(f.id).get(); const el = $(`img[data-foto-id="${f.id}"]`); if (el) { if (d.exists) el.src = d.data().img; else el.alt = 'Foto archivada'; } } catch { /* sin permiso */ } }
}
async function corregir(campo, lab, val) {
  const nuevo = prompt(`${lab}\nEl cajero declaró ${nf(val)}.\n¿Cuál es el monto correcto?`); if (nuevo === null) return;
  const motivo = prompt('¿Por qué se corrige? (queda registrado)'); if (!motivo) return toast('La corrección necesita un motivo.');
  const c = ST.dia.cierres.get(ST.det), corr = [...(c.corr || []).filter((k) => k.campo !== campo), { campo, lab, antes: val, nuevo: num(nuevo), motivo, por: quien(), ts: Date.now() }];
  await db.collection('cierres').doc(c.id).update({ corr }); c.corr = corr; toast('Corrección guardada.'); pintar(); abrirDetalle(c.id);
}

/* ---------- Fotos por revisar ---------- */
const FT_TIPO = { pto: 'Cierre del punto', cas: 'Cierre de Cashea', man: 'Factura manual' };
VISTAS.fotos = () => {
  const t = tiendaAct(), L = [];
  ST.dia.cierres.forEach((c) => { if (c.tienda !== t.id) return; (c.listaFotos || []).forEach((f) => L.push({ ...f, c, est: ((c.carga || {})[f.id] || {}).est || 'pend', d: ((c.carga || {})[f.id] || {}).d || {} })); });
  const V = L.filter((x) => ST.ftF === 'todas' || (ST.ftF === 'pend' ? x.est === 'pend' : x.est !== 'pend'));
  const f = V.find((x) => x.id === ST.ftSel) || V[0];
  let form = '';
  if (f) {
    const ro = f.est !== 'pend' || !edita('fotos') ? 'readonly' : '';
    if (f.t === 'pto') { const p = (f.c.puntos || []).find((x) => x.cta === f.sub) || { lotes: [] }; form = `<p class="mini">Cuenta: <b>${esc(f.sub)}</b>. Estos son los lotes que escribió el cajero: compáralos con la foto. Si algo no coincide, corrige el monto del punto desde el semáforo.</p><div class="tw"><table><thead><tr><th>N.º de lote</th><th class="r">Monto Bs</th></tr></thead><tbody>${p.lotes.map((l) => `<tr><td>${esc(l.l || '—')}</td><td class="r">${nf(num(l.m))}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td class="r">${nf(suma(p.lotes, (l) => num(l.m)))}</td></tr></tbody></table></div>`; }
    if (f.t === 'cas') form = `<p class="mini">El cajero declaró ${usd(num(f.c.cashea))} financiado por Cashea.</p><div class="form"><div class="f a6"><label for="fdFin">Financiado según la foto ($)</label><input id="fdFin" class="num" data-fd="fin" value="${esc(f.d.fin ?? '')}" ${ro}></div><div class="f a6"><label for="fdOrd">N.º de órdenes</label><input id="fdOrd" class="num" data-fd="ord" value="${esc(f.d.ord ?? '')}" ${ro}></div></div>`;
    if (f.t === 'man') form = `<div class="form"><div class="f a6"><label for="fdNf">N.º de factura manual</label><input id="fdNf" data-fd="nf" value="${esc(f.d.nf ?? '')}" ${ro}></div><div class="f a6"><label for="fdCli">Cliente o RIF</label><input id="fdCli" data-fd="cli" value="${esc(f.d.cli ?? '')}" ${ro}></div><div class="f a6"><label for="fdTot">Total $</label><input id="fdTot" class="num" data-fd="tot" value="${esc(f.d.tot ?? '')}" ${ro}></div><div class="f a6"><label for="fdPl">¿Ya se pasó a PLADE?</label><select id="fdPl" data-fd="pl" ${ro ? 'disabled' : ''}><option value="">No</option><option value="si" ${f.d.pl === 'si' ? 'selected' : ''}>Sí</option></select></div></div>`;
  }
  return tit('Fotos por revisar', 'Las fotos que subieron los cajeros en su cierre (puntos, Cashea y facturas manuales), con los datos al lado. Ya no llegan por WhatsApp.') +
  `<div class="kpis">${kpi('Por revisar', L.filter((x) => x.est === 'pend').length, 'fotos de ' + fechaVE(ST.fecha), true)}${kpi('Revisadas', L.filter((x) => x.est === 'ok').length, '')}${kpi('Pedir otra foto', L.filter((x) => x.est === 'mala').length, 'no se leían')}${kpi('Cajas sin cierre', t.cajas.filter((k) => !ST.dia.cierres.get(ST.fecha + '_' + k.id)).length, 'de ' + t.cajas.length)}</div>
  <div class="tabs">${[['pend', 'Por revisar'], ['ok', 'Revisadas'], ['todas', 'Todas']].map(([k, l]) => `<button class="${ST.ftF === k ? 'on' : ''}" data-ftf="${k}">${l}</button>`).join('')}</div>
  <div class="ftlay"><div class="card ftlist">${V.map((x) => `<button class="${f && x.id === f.id ? 'on' : ''}" data-ftsel="${x.id}"><b>${FT_TIPO[x.t]}</b><span>${esc(nomCaja(x.c.caja))}${x.sub ? ' · ' + esc(x.sub) : ''}</span><span class="pill ${x.est === 'ok' ? 'ok' : x.est === 'mala' ? 'er' : 'pv'}">${x.est === 'ok' ? 'Revisada' : x.est === 'mala' ? 'No se lee' : 'Por revisar'}</span></button>`).join('') || '<div class="vacio">No hay fotos aquí.</div>'}</div>
   ${f ? `<div class="card"><h3>${FT_TIPO[f.t]} · ${esc(nomCaja(f.c.caja))} · ${fechaVE(f.c.fecha)}</h3><div class="lect"><div class="img"><img id="ftImg" alt="Foto subida por el cajero" style="max-width:100%;background:#eee;min-height:200px"></div>
    <div>${form}<div class="f a12" style="margin-top:10px"><label for="faObs">Observación</label><input id="faObs" data-fd="obs" value="${esc(f.d.obs || '')}" ${f.est !== 'pend' ? 'readonly' : ''}></div>
    ${edita('fotos') ? `<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">${f.est !== 'pend' ? `<span class="pill ${f.est === 'ok' ? 'ok' : 'er'}">${f.est === 'ok' ? 'Revisada' : 'Se pidió otra foto'}</span><button class="btn sec ch" data-a="ftReabrir" data-id="${f.id}">Corregir</button>` : `<button class="btn" data-a="ftGuardar" data-id="${f.id}">Guardar y pasar a la siguiente</button><button class="btn rojo ch" data-a="ftMala" data-id="${f.id}">No se lee: pedir otra foto</button>`}</div>` : ''}</div></div></div>` : ''}</div>`;
};
async function cargarFotoSel() { const im = $('#ftImg'); if (!im) return; const id = ST.ftSel || ($('[data-ftsel]') || {}).dataset?.ftsel; if (!id) return; try { const d = await db.collection('fotos').doc(id).get(); if (d.exists) im.src = d.data().img; else im.alt = 'Foto archivada'; } catch { im.alt = 'Sin permiso para ver la foto'; } }
async function guardarCarga(id, est) {
  let c = null; ST.dia.cierres.forEach((x) => { if ((x.listaFotos || []).some((f) => f.id === id)) c = x; }); if (!c) return;
  const d = {}; $$('[data-fd]').forEach((x) => d[x.dataset.fd] = x.value);
  const carga = { ...(c.carga || {}), [id]: { est, d, por: quien(), ts: Date.now() } };
  await db.collection('cierres').doc(c.id).update({ carga }); c.carga = carga;
  const sig = [...$$('[data-ftsel]')].map((x) => x.dataset.ftsel).find((x) => x !== id && !((c.carga || {})[x]));
  ST.ftSel = sig || null; pintar(); cargarFotoSel(); toast(est === 'ok' ? 'Guardado.' : 'Marcada para pedir otra foto.');
}
