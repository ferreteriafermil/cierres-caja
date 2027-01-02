'use strict';
/* ───────── eventos ───────── */
const tGuardar = {};
const guardarLuego = (k, fn, ms = 700) => { clearTimeout(tGuardar[k]); tGuardar[k] = setTimeout(async () => { try { await fn(); } catch (x) { toast('No se pudo guardar: ' + (/permission/i.test(x.code || '') ? 'su usuario no tiene permiso.' : x.message), 6000); } }, ms); };
const filaVacia = { gastos: () => ({ f: hoyISO().slice(0, 7) === ST.mes ? hoyISO() : ST.mes + '-01', cat: 'Otros', d: '', mon: '$', m: '' }), compras: () => ({ f: ST.mes + '-01', cod: '', o: '', nota: '', usd: '', st: 'mes' }), na: () => ({ f: '', fac: '', cli: '', cod: '', d: '', tipo: 'pre', q: 1, p: '', pp: '', cu: '', est: 'rev', aj: '', obs: '' }), creditos: () => ({ f: '', cli: '', tipo: 'clientes', m: '', nota: '', cancel: false }), cashea: () => ({ d: '', h: '', f: '', p: '', q: '' }) };

document.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'fLogin') { const err = $('#lerr'); err.textContent = ''; try { await auth.signInWithEmailAndPassword(aEmail($('#lu').value), $('#lc').value); } catch (x) { err.textContent = /wrong-password|invalid-credential|user-not-found|invalid-login/i.test(x.code + x.message) ? 'Usuario o clave incorrectos.' : x.code === 'auth/too-many-requests' ? 'Demasiados intentos. Espere unos minutos.' : 'No se pudo entrar: ' + x.message; } }
  if (f.id === 'fCierre') enviarCierre();
  if (f.id === 'fNuevo') crearUsuario();
  if (f.id === 'fEd') guardarEd();
  if (f.id === 'fCta') { ST.cat.cuentas.push({ ti: $('#nTi').value, p: $('#nP').value.trim().toUpperCase(), b: $('#nB').value, tit: $('#nT').value.trim(), e: $('#nE').value, act: true }); repintar(); toast('Cuenta agregada. Asígnala a una caja y presiona "Guardar bancos y cajas".', 5000); }
});

document.addEventListener('click', async (e) => {
  const t = e.target.closest('button, [data-v], [data-det], tr.clic, .al[data-v], img[data-foto-id]'); if (!t) return;
  if (t.matches('img[data-foto-id]') && t.src) { modal('Foto', `<img src="${t.src}" alt="Foto" style="max-width:100%">`); return; }
  const d = t.dataset;
  if (d.v) { e.preventDefault(); $('#side') && $('#side').classList.remove('ab'); return ir(d.v); }
  if (d.det) return abrirDetalle(d.det);
  if (d.corr) return corregir(d.corr, d.lab, num(d.val));
  if (d.ftf) { ST.ftF = d.ftf; ST.ftSel = null; return repintar(); }
  if (d.ftsel) { ST.ftSel = d.ftsel; return repintar(); }
  if (d.tus) { ST.tabUs = d.tus; ST.uEd = null; return repintar(); }
  if (d.ued) { ST.uEd = d.ued; repintar(); $('#uEd') && $('#uEd').scrollIntoView({ behavior: 'smooth' }); return; }
  if (d.rango) { const h = hoyISO(); if (d.rango === 'mes') { ST.desde = ST.mes + '-01'; ST.hasta = finMes(ST.mes); } if (d.rango === 'hoy') { ST.desde = ST.hasta = h; } if (d.rango === 'sem') { const x = new Date(h + 'T12:00:00'), dw = (x.getDay() + 6) % 7; ST.desde = masDias(h, -dw); ST.hasta = h; } return repintar(); }
  if (d.add) { if (!edita(ST.vista)) return; filas(d.add).push({ id: nuevoId(), ...filaVacia[d.add]() }); repintar(); return guardarLuego(d.add, () => guardarMes(d.add, filas(d.add)), 10); }
  if (d.del) { const [c, i] = d.del.split('|'); if (!confirm('¿Quitar esta fila?')) return; filas(c).splice(+i, 1); repintar(); return guardarLuego(c, () => guardarMes(c, filas(c)), 10); }
  const a = d.a; if (!a) return;
  const b = ST.borr;
  switch (a) {
    case 'salir': localStorage.removeItem('fermil.vista'); await auth.signOut(); break;
    case 'menu': $('#side').classList.toggle('ab'); break;
    case 'imprimir': window.print(); break;
    case 'cerrar': cerrarModal(); break;
    case 'addPago': b.pagos.push({ c: '', mon: '$', v: '' }); guardarBorrador(); repintar(); break;
    case 'delPago': b.pagos.splice(+d.i, 1); guardarBorrador(); repintar(); break;
    case 'addLote': b.puntos[+d.i].lotes.push({ l: '', m: '' }); guardarBorrador(); repintar(); break;
    case 'delLote': b.puntos[+d.i].lotes.splice(+d.j, 1); guardarBorrador(); repintar(); break;
    case 'addPto': { const c = $('#nuevoPto').value; b.puntos.push({ cta: c, lotes: [{ l: '', m: '' }], fotos: [] }); guardarBorrador(); repintar(); break; }
    case 'delFoto': { const id = d.id; b.puntos.forEach((p) => p.fotos = p.fotos.filter((x) => x !== id)); b.fotos.cas = b.fotos.cas.filter((x) => x !== id); b.fotos.man = b.fotos.man.filter((x) => x !== id); delete ST.fotosMem[id]; guardarBorrador(); repintar(); break; }
    case 'revisado': case 'desrevisar': { const c = ST.dia.cierres.get(d.id), rev = a === 'revisado' ? { por: quien(), ts: Date.now() } : null; await db.collection('cierres').doc(d.id).update({ rev }); c.rev = rev; cerrarModal(); repintar(); toast(rev ? 'Marcado como revisado.' : 'Se quitó el revisado.'); break; }
    case 'ftGuardar': guardarCarga(d.id, 'ok'); break;
    case 'ftMala': guardarCarga(d.id, 'mala'); break;
    case 'ftReabrir': { let c = null; ST.dia.cierres.forEach((x) => { if ((x.listaFotos || []).some((f) => f.id === d.id)) c = x; }); const carga = { ...(c.carga || {}) }; delete carga[d.id]; await db.collection('cierres').doc(c.id).update({ carga }); c.carga = carga; ST.ftF = 'pend'; ST.ftSel = d.id; repintar(); break; }
    case 'divOk': case 'divDes': { const D = ST.mesD.div = ST.mesD.div || {}, r = D[d.k] = D[d.k] || {}; if (a === 'divOk') { r.ok = true; r.por = quien(); r.ts = Date.now(); } else { r.ok = false; } await guardarMes('div', D); repintar(); toast(a === 'divOk' ? 'Recibido y certificado.' : 'Se deshizo.'); break; }
    case 'efDesc': { const ef = ST.mesD.ef = ST.mesD.ef || {}; (ef.desc = ef.desc || []).push({ c: '', m: '' }); await guardarMes('ef', ef); repintar(); break; }
    case 'naPasar': {
      const pend = filas('na').filter((x) => x.est !== 'ent'); if (!pend.length) return toast('No hay productos por pasar.');
      const sig = new Date(ST.mes + '-15T12:00:00'); sig.setMonth(sig.getMonth() + 1); const ms = hoyISO(sig).slice(0, 7);
      if (!confirm(`¿Pasar ${pend.length} productos no entregados a ${nomMes(ms)}?`)) return;
      const dest = await cargarMesDe(ST.tienda, ms), ya = new Set((dest.na || []).map((x) => x.id));
      await db.collection('meses').doc(ST.tienda + '_' + ms).set({ tienda: ST.tienda, mes: ms, na: [...(dest.na || []), ...pend.filter((x) => !ya.has(x.id)).map((x) => ({ ...x, obs: (x.obs ? x.obs + ' · ' : '') + 'viene de ' + nomMes(ST.mes) }))], ts: Date.now(), por: quien() }, { merge: true });
      toast(`Listo: ${pend.length} productos pasaron a ${nomMes(ms)}.`, 5000); break; }
    case 'guardarPlade': t.disabled = true; try { await guardarPlade(); } catch (x) { t.disabled = false; toast('No se pudo guardar: ' + x.message, 6000); } break;
    case 'delCta': if (confirm('¿Quitar esta cuenta? Si ya tiene movimientos, mejor desactívala.')) { const p = ST.cat.cuentas[+d.i].p; ST.cat.cuentas.splice(+d.i, 1); ST.cat.tiendas.forEach((x) => x.cajas.forEach((k) => { k.pto = (k.pto || []).filter((c) => c !== p); k.pm = (k.pm || []).filter((c) => c !== p); })); repintar(); } break;
    case 'addCaja': { const id = $('#nCaja' + d.i).value.trim().toUpperCase(), nom = $('#nCajaN' + d.i).value.trim() || id; if (!id) return toast('Escribe el usuario de la caja como aparece en PLADE.'); if (cajaDe(id)) return toast('Esa caja ya existe.'); ST.cat.tiendas[+d.i].cajas.push({ id, nom, pto: [], pm: [] }); repintar(); break; }
    case 'delCaja': if (confirm('¿Quitar esta caja? Sus cierres viejos se conservan.')) { ST.cat.tiendas[+d.i].cajas.splice(+d.j, 1); repintar(); } break;
    case 'guardarCat': t.disabled = true; try { await db.collection('config').doc('catalogo').set(ST.cat); toast('Bancos y cajas guardados.'); } catch (x) { toast('No se pudo guardar: ' + x.message, 6000); } t.disabled = false; break;
    case 'nuevoCajero': { const k = cajaDe(d.caja); ST.nuevoN = k.nom; ST.nuevoU = k.nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, ''); ST.nuevoR = 'cajero'; ST.nuevoC = d.caja; ST.tabUs = 'nuevo'; ir('usuarios'); break; }
    case 'cancelEd': ST.uEd = null; repintar(); break;
    case 'aplicarPlant': { const p = permDe($('#eR').value); MODS.forEach(([k]) => { const r = $(`input[name="pm-${k}"][value="${p[k] || ''}"]`); if (r) r.checked = true; }); toast('Permisos de la plantilla aplicados. Presiona Guardar.'); break; }
  }
});

document.addEventListener('input', (e) => {
  const x = e.target, d = x.dataset, b = ST.borr;
  if (d.bill) { const [g, m, den] = d.bill.split('|'); b[g][m][den] = x.value === '' ? '' : Math.max(0, parseInt(x.value, 10) || 0); guardarBorrador(); return; }
  if (d.pg) { const [i, k] = d.pg.split('|'); b.pagos[+i][k] = x.value; guardarBorrador(); return; }
  if (d.lt) { const [i, j, k] = d.lt.split('|'); b.puntos[+i].lotes[+j][k] = x.value; guardarBorrador(); return; }
  if (d.b) { b[d.b] = x.value; guardarBorrador(); return; }
  if (d.row) { const [c, i, k] = d.row.split('|'); filas(c)[+i][k] = x.value; guardarLuego(c, () => guardarMes(c, filas(c))); return; }
  if (d.mes) { ST.mesD[d.mes] = x.value; guardarLuego(d.mes, () => guardarMes(d.mes, x.value)); return; }
  if (d.ef) { const ef = ST.mesD.ef = ST.mesD.ef || {}; ef[d.ef] = x.value; guardarLuego('ef', () => guardarMes('ef', ef)); return; }
  if (d.efd) { const [i, k] = d.efd.split('|'), ef = ST.mesD.ef; ef.desc[+i][k] = x.value; guardarLuego('ef', () => guardarMes('ef', ef)); return; }
  if (d.util) { const u = ST.mesD.util = ST.mesD.util || {}; u[d.util] = x.value; guardarLuego('util', () => guardarMes('util', u)); return; }
  if (d.div) { const [k, f] = d.div.split('|'), D = ST.mesD.div = ST.mesD.div || {}; (D[k] = D[k] || {})[f] = x.value; guardarLuego('div', () => guardarMes('div', D)); return; }
  if (d.tasa) { if (d.tasa === 'def') ST.tasas.def = x.value; else (ST.tasas.dias = ST.tasas.dias || {})[d.tasa] = x.value; guardarLuego('tasa', () => db.collection('tasas').doc(ST.mes).set({ mes: ST.mes, def: ST.tasas.def || '', dias: ST.tasas.dias || {}, por: quien(), ts: Date.now() })); return; }
  if (d.cfg) { const [i, k] = d.cfg.split('|'); ST.cat.cuentas[+i][k] = k === 'p' ? x.value.toUpperCase() : x.value; return; }
  if (d.tnom) { ST.cat.tiendas[+d.tnom].nom = x.value; return; }
  if (d.tsoc) { ST.cat.tiendas[+d.tsoc].socio = num(x.value); return; }
  if (d.tfr) { ST.cat.tiendas[+d.tfr].fr = num(x.value); return; }
  if (d.cnom) { const [i, j] = d.cnom.split('|'); ST.cat.tiendas[+i].cajas[+j].nom = x.value; return; }
});

document.addEventListener('change', async (e) => {
  const x = e.target, d = x.dataset;
  if (x.id === 'selTi') { ST.tienda = x.value; return ir(ST.vista); }
  if (x.id === 'selFe') { ST.fecha = x.value || hoyISO(); return ir(ST.vista); }
  if (x.id === 'selMes') { ST.mes = x.value || hoyISO().slice(0, 7); ST.desde = ST.hasta = null; return ir(ST.vista); }
  if (x.id === 'fDes') { ST.desde = x.value; return repintar(); }
  if (x.id === 'fHas') { ST.hasta = x.value; return repintar(); }
  if (x.id === 'cFe') { const f = x.value || hoyISO(); const old = ST.borr; ST.borr = { ...borrVacio(old.caja, f), fis: old.fis, adm: old.adm, pagos: old.pagos, puntos: old.puntos, zelle: old.zelle, usdt: old.usdt, cashea: old.cashea, fotos: old.fotos, obs: old.obs }; await buscarCajaInicial(); guardarBorrador(); return repintar(); }
  if (x.id === 'fPlade' && x.files[0]) return prevPlade(x.files[0]);
  if (d.imp && x.files[0]) { try { await importar(d.imp, x.files[0]); } catch (y) { toast('No se pudo leer el archivo: ' + y.message, 6000); } x.value = ''; return; }
  if (d.foto && x.files[0]) {
    try { const img = await comprimir(x.files[0]), id = nuevoId(); ST.fotosMem[id] = img; await FotosTel.put(id, img); const [tp, i] = d.foto.split('|'); if (tp === 'pto') ST.borr.puntos[+i].fotos.push(id); else ST.borr.fotos[tp].push(id); guardarBorrador(); repintar(); toast('Foto lista.'); } catch (y) { toast(y.message); }
    return;
  }
  if (d.rowchk) { const [c, i, k] = d.rowchk.split('|'); filas(c)[+i][k] = x.checked; guardarLuego(c, () => guardarMes(c, filas(c)), 10); return repintar(); }
  if (d.cfga) { ST.cat.cuentas[+d.cfga].act = x.checked; return repintar(); }
  if (d.tact) { ST.cat.tiendas[+d.tact].act = x.checked; return; }
  if (d.cotra && x.value) { const [i, j, k] = d.cotra.split('|'), c = ST.cat.tiendas[+i].cajas[+j]; c[k] = [...new Set([...(c[k] || []), x.value])]; return repintar(); }
  if (d.ccon !== undefined && x.matches('[data-ccon]')) { const [i, j] = d.ccon.split('|'), c = ST.cat.tiendas[+i].cajas[+j]; if (x.value) c.con = x.value; else delete c.con; return repintar(); }
  if (d.ccta) { const [i, j, k] = d.ccta.split('|'), c = ST.cat.tiendas[+i].cajas[+j]; c[k] = $$(`input[data-ccta="${i}|${j}|${k}"]:checked`).map((y) => y.value); return; }
  if (d.bill || d.pg || d.lt || d.b || d.row || d.mes || d.ef || d.efd || d.util || d.tasa) return repintar();
});
