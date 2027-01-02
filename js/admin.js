'use strict';
/* ───────── Robot PLADE ───────── */
VISTAS.robot = () => {
  const L = ST.pladeMes.slice().reverse();
  const n = new Date(), ult = L[0];
  return tit('Robot PLADE', 'El robot entra a PLADE 30 minutos después del cierre (lunes a viernes 7:30 p. m., sábado 6:30 p. m., domingo 1:30 p. m.) y repasa el día anterior a las 6:30 a. m., lee lo cobrado por cada caja y lo sube aquí. También puedes subir el Excel a mano.') +
  `<div class="kpis">${kpi('Último día leído', ult ? fechaVE(ult.fecha) : '—', ult ? 'por ' + esc(ult.por || '—') : 'aún no hay lecturas', true)}${kpi('Días de ' + nomMes(ST.mes), L.length, 'con reporte')}${kpi('Hora de la última lectura', ult && ult.ts ? new Date(ult.ts).toLocaleString('es-VE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—', '')}${kpi('Hoy', L.some((p) => p.fecha === hoyISO()) ? 'Leído' : 'Pendiente', n.getHours() < 19 ? 'se lee 30 minutos después del cierre' : '')}</div>
  <div class="card"><h3>Lecturas del mes</h3><div class="tw"><table class="ord"><thead><tr><th>Día</th><th class="r">Cajas</th><th class="r">Divisas $</th><th class="r">Bolívares</th><th class="r">Puntos Bs</th><th class="r">Pago móvil Bs</th><th>Subido por</th><th>Hora</th></tr></thead><tbody>${L.map((p) => { const C = Object.values(p.cajas || {}); return `<tr><td>${fechaVE(p.fecha)}</td><td class="r">${C.length}</td><td class="r">${nf(suma(C, (c) => num(c.usd)))}</td><td class="r">${nf(suma(C, (c) => num(c.bs)))}</td><td class="r">${nf(suma(C, (c) => suma(Object.values(c.pto || {}))))}</td><td class="r">${nf(suma(C, (c) => suma(Object.values(c.pm || {}))))}</td><td>${esc(p.por || '—')}</td><td class="nota">${p.ts ? new Date(p.ts).toLocaleString('es-VE') : ''}</td></tr>`; }).join('') || '<tr><td colspan="8" class="nota">Todavía no hay lecturas este mes.</td></tr>'}</tbody></table></div></div>
  ${edita('robot') ? `<div class="card"><h3>Subir el reporte a mano <small>por si el robot falla</small></h3><p>En PLADE: Reportes → Reporte de ventas → "Pagos y abonos" (o "Métodos de contado") → descargar en Excel. Puede traer varios días.</p><input type="file" id="fPlade" accept=".xlsx,.xls,.csv"><div id="pPrev" style="margin-top:12px"></div></div>` : ''}`;
};
async function prevPlade(file) {
  const box = $('#pPrev'); box.innerHTML = '<p class="nota">Leyendo…</p>';
  try {
    const dias = await leerPlade(file), ids = ST.cat.tiendas.flatMap((t) => t.cajas.map((k) => k.id));
    Object.values(dias).forEach((D) => { const n = {}; Object.entries(D.cajas).forEach(([k, v]) => { const id = ids.find((x) => x.toUpperCase() === k.trim().toUpperCase()) || k.trim().toUpperCase(); n[id] = v; }); D.cajas = n; });
    ST.pladeNuevo = dias; const fs = Object.keys(dias).sort();
    if (!fs.length) { box.innerHTML = '<div class="aviso pv">No encontré cobros con fecha en el archivo.</div>'; return; }
    box.innerHTML = fs.map((f) => `<h4 class="sub">${fechaVE(f)} · ${Object.keys(dias[f].cajas).length} cajas</h4><div class="tw"><table><thead><tr><th>Caja</th><th class="r">Divisas $</th><th class="r">Bolívares</th><th class="r">Puntos Bs</th><th class="r">Pago móvil Bs</th><th class="r">Zelle</th><th class="r">Binance</th><th class="r">Cashea</th></tr></thead><tbody>${Object.entries(dias[f].cajas).sort().map(([c, C]) => `<tr><td>${esc(nomCaja(c))}${cajaDe(c) ? '' : ' <span class="pill pv">no está en Bancos y cajas</span>'}</td><td class="r">${nf(C.usd)}</td><td class="r">${nf(C.bs)}</td><td class="r">${nf(suma(Object.values(C.pto)))}</td><td class="r">${nf(suma(Object.values(C.pm)))}</td><td class="r">${nf(C.zelle)}</td><td class="r">${nf(C.usdt)}</td><td class="r">${nf(C.cashea)}</td></tr>`).join('')}</tbody></table></div>`).join('') + `<button class="btn" style="margin-top:12px" data-a="guardarPlade">Guardar ${fs.length === 1 ? 'el día ' + fechaVE(fs[0]) : fs.length + ' días'}</button>`;
  } catch (x) { box.innerHTML = `<div class="aviso er">${esc(x.message)}</div>`; }
}
async function guardarPlade() {
  for (const [f, D] of Object.entries(ST.pladeNuevo || {})) {
    const ex = await db.collection('plade').doc(f).get(); const prev = ex.exists ? ex.data().cajas || {} : {};
    await db.collection('plade').doc(f).set({ fecha: f, cajas: { ...prev, ...D.cajas }, por: quien(), ts: Date.now() });
  }
  toast('Reporte guardado.'); ST.pladeNuevo = null; await ir('robot');
}

/* ───────── Bancos y cajas ───────── */
VISTAS.config = () => {
  const C = ST.cat, us = Object.entries(ST.cfg.usuarios || {});
  const cajeroDe = (id) => us.filter(([, u]) => u.rol === 'cajero' && u.caja === id && u.act);
  const ctaOps = (ti, sel, k, i, j) => { sel = sel || []; const L = C.cuentas.filter((c) => c.act && (c.ti === ti || sel.includes(c.p))), otras = C.cuentas.filter((c) => c.act && c.ti !== ti && !sel.includes(c.p));
    return `<div class="chips">${L.map((c) => `<label><input type="checkbox" data-ccta="${i}|${j}|${k}" value="${esc(c.p)}" ${sel.includes(c.p) ? 'checked' : ''} ${ro('config')}> ${esc(c.b)} · ${esc(c.p)}${c.ti !== ti ? ` <span class="nota">(${esc(nomTienda(c.ti))})</span>` : ''}</label>`).join('') || '<span class="nota">Sin cuentas en esta tienda</span>'}</div>${otras.length && edita('config') ? `<select class="cin" data-cotra="${i}|${j}|${k}" style="margin-top:4px;max-width:260px"><option value="">+ Cuenta de otra tienda…</option>${otras.map((c) => `<option value="${esc(c.p)}">${esc(nomTienda(c.ti))} · ${esc(c.p)}</option>`).join('')}</select>` : ''}`; };
  return tit('Bancos y cajas', 'Aquí se configura todo: las cuentas bancarias, qué cuenta usa cada caja para el punto y el pago móvil, qué cajero tiene cada caja, y el socio y la franquicia de cada tienda. Lo que cambies se usa de inmediato en los cierres y el estado financiero.') +
  `<div class="card"><h3>1. Cuentas bancarias <small>${C.cuentas.filter((c) => c.act).length} activas</small></h3><div class="tw"><table class="ord"><thead><tr><th>Tienda</th><th>Nombre en PLADE</th><th>Banco</th><th>Titular</th><th>Tipo</th><th>N.º de cuenta (opcional)</th><th class="c">Activa</th><th></th></tr></thead><tbody>${C.cuentas.map((c, i) => `<tr class="${c.act ? '' : 'apag'}"><td><select class="cin" data-cfg="${i}|ti" ${ro('config')}>${C.tiendas.map((t) => `<option value="${t.id}" ${t.id === c.ti ? 'selected' : ''}>${esc(t.nom)}</option>`).join('')}</select></td><td><input class="cin" data-cfg="${i}|p" value="${esc(c.p)}" ${ro('config')}></td><td><select class="cin" data-cfg="${i}|b" ${ro('config')}>${BANCOS.map((b) => `<option ${b === c.b ? 'selected' : ''}>${b}</option>`).join('')}</select></td><td><input class="cin" data-cfg="${i}|tit" value="${esc(c.tit)}" ${ro('config')}></td><td><select class="cin" data-cfg="${i}|e" ${ro('config')}>${['Jurídica', 'Personal (notas)'].map((e) => `<option ${e === c.e || (e.startsWith('Personal') && c.e === 'Personal') ? 'selected' : ''}>${e}</option>`).join('')}</select></td><td><input class="cin" data-cfg="${i}|num" value="${esc(c.num || '')}" placeholder="0134-…" inputmode="numeric" ${ro('config')}></td><td class="c"><input type="checkbox" data-cfga="${i}" ${c.act ? 'checked' : ''} ${ro('config')} aria-label="Cuenta activa"></td><td>${edita('config') ? `<button class="btn rojo ch" data-a="delCta" data-i="${i}">Quitar</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
   ${edita('config') ? `<form class="form" id="fCta" style="margin-top:12px"><div class="fsec">Agregar una cuenta</div><div class="f a3"><label for="nTi">Tienda</label><select id="nTi">${C.tiendas.map((t) => `<option value="${t.id}">${esc(t.nom)}</option>`).join('')}</select></div><div class="f a3"><label for="nP">Nombre en PLADE</label><input id="nP" placeholder="Ej.: BANESCO BISCUCUY" required></div><div class="f a2"><label for="nB">Banco</label><select id="nB">${BANCOS.map((b) => `<option>${b}</option>`).join('')}</select></div><div class="f a2"><label for="nT">Titular</label><input id="nT"></div><div class="f a2"><label for="nE">Tipo</label><select id="nE"><option>Jurídica</option><option>Personal (notas)</option></select></div><div class="f a12"><button class="btn" type="submit">Agregar cuenta</button></div></form>` : ''}
   <p class="mini">"Se cierra junto con": cuando un mismo cajero maneja dos usuarios de PLADE en la misma gaveta (por ejemplo Caja 1 y Caja fiscal 1), elige aquí la caja principal. El cajero hace un solo cierre y se cuadra contra la suma de los dos.</p><p class="mini">El nombre debe ser igual al que aparece en PLADE como "Cuenta". Una cuenta desactivada deja de aparecer en los cierres, pero su historial se conserva. El número de cuenta es opcional: solo lo ven quienes entran a esta pantalla.</p></div>
  ${C.tiendas.map((t, i) => `<div class="card"><h3>2. ${esc(t.nom)} <small><label class="chkl"><input type="checkbox" data-tact="${i}" ${t.act ? 'checked' : ''} ${ro('config')}> Activa</label></small></h3>
   <div class="form"><div class="f a4"><label>Nombre de la tienda</label><input class="cin" data-tnom="${i}" value="${esc(t.nom)}" ${ro('config')}></div><div class="f a4"><label>% de la utilidad para el socio</label><input class="cin num" data-tsoc="${i}" value="${esc(t.socio ?? 0)}" ${ro('config')}></div><div class="f a4"><label>% de franquicia sobre traslados</label><input class="cin num" data-tfr="${i}" value="${esc(t.fr ?? 0)}" ${ro('config')}></div></div>
   <div class="tw" style="margin-top:10px"><table><thead><tr><th>Usuario de caja en PLADE</th><th>Nombre que se ve</th><th>Punto de venta cae en</th><th>Pago móvil cae en</th><th>Se cierra junto con</th><th>Cajero asignado</th><th></th></tr></thead><tbody>${t.cajas.map((k, j) => `<tr><td><b>${esc(k.id)}</b></td><td><input class="cin" data-cnom="${i}|${j}" value="${esc(k.nom)}" ${ro('config')}></td><td>${ctaOps(t.id, k.pto, 'pto', i, j)}</td><td>${ctaOps(t.id, k.pm, 'pm', i, j)}</td><td><select class="cin" data-ccon="${i}|${j}" ${ro('config')}><option value="">— Cierre propio —</option>${t.cajas.filter((x) => x.id !== k.id && !x.con).map((x) => `<option value="${esc(x.id)}" ${k.con === x.id ? 'selected' : ''}>${esc(x.nom)}</option>`).join('')}</select>${k.con ? '<div class="nota">No necesita cajero: lo cierra el de la otra caja</div>' : ''}</td><td>${k.con ? '<span class="nota">—</span>' : (cajeroDe(k.id).map(([e, u]) => `<div>${esc(u.n)} <span class="nota">${esc(e.replace(DOMINIO, ''))}</span></div>`).join('') || '<span class="pill pv">Sin cajero</span>') + (edita('usuarios') ? `<div><button class="btn sec ch" data-a="nuevoCajero" data-caja="${esc(k.id)}">+ Crear cajero</button></div>` : '')}</td><td>${edita('config') ? `<button class="btn rojo ch" data-a="delCaja" data-i="${i}" data-j="${j}">Quitar</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
   ${edita('config') ? `<div class="form" style="margin-top:8px"><div class="f a4"><input id="nCaja${i}" placeholder="Usuario de la caja en PLADE, ej.: CAJA UNDA 3"></div><div class="f a4"><input id="nCajaN${i}" placeholder="Nombre que se ve, ej.: Caja 3 · Unda"></div><div class="f a4"><button class="btn sec" data-a="addCaja" data-i="${i}">+ Agregar caja</button></div></div>` : ''}</div>`).join('')}
  ${edita('config') ? '<div class="certbar"><div><b>Guardar los cambios</b><span>Los cambios de esta pantalla no se guardan hasta que presiones el botón.</span></div><button class="btn" data-a="guardarCat">Guardar bancos y cajas</button></div>' : ''}`;
};

/* ───────── Usuarios y permisos ───────── */
VISTAS.usuarios = () => {
  const U = Object.entries(ST.cfg.usuarios || {}).sort((a, b) => ((a[1].rol || '') + a[1].n).localeCompare((b[1].rol || '') + b[1].n));
  const tab = ST.tabUs, T = (k, l) => `<button class="${tab === k ? 'on' : ''}" data-tus="${k}">${l}</button>`;
  const cajasOps = (sel) => ST.cat.tiendas.flatMap((t) => t.cajas.map((c) => `<option value="${esc(c.id)}" ${c.id === sel ? 'selected' : ''}>${esc(t.nom)} · ${esc(c.nom)}</option>`)).join('');
  const tChk = (sel, pre) => `<div class="chips">${[['todas', 'Todas'], ...ST.cat.tiendas.map((t) => [t.id, t.nom])].map(([id, n]) => `<label><input type="checkbox" name="${pre}T" value="${id}" ${(sel || []).includes(id) ? 'checked' : ''}> ${esc(n)}</label>`).join('')}</div>`;
  const rolOps = (sel) => Object.entries(ROL_INFO).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(v[0])}</option>`).join('');
  let body = '';
  if (tab === 'lista') {
    const ed = ST.uEd ? ST.cfg.usuarios[ST.uEd] : null;
    body = `<div class="card"><div class="tw"><table class="ord"><thead><tr><th>Nombre</th><th>Usuario</th><th>Tipo</th><th>Tiendas</th><th>Caja</th><th class="r">Módulos</th><th>Estado</th><th></th></tr></thead><tbody>${U.map(([e, u]) => `<tr class="${u.act ? '' : 'apag'}"><td><b>${esc(u.n)}</b></td><td class="nota">${esc(e.replace(DOMINIO, ''))}</td><td><span class="pill ${u.rol === 'admin' ? 'esp' : 'ord'}">${esc((ROL_INFO[u.rol] || [u.rol])[0])}</span></td><td>${(u.tiendas || []).map((t) => t === 'todas' ? 'Todas' : esc(nomTienda(t))).join(', ')}</td><td>${u.caja ? esc(nomCaja(u.caja)) : '—'}</td><td class="r">${Object.keys(u.p || {}).length}</td><td>${u.act ? '<span class="pill ok">Activo</span>' : '<span class="pill" style="background:#eceeec;color:#555">Sin acceso</span>'}</td><td><button class="btn sec ch" data-ued="${esc(e)}">Editar</button></td></tr>`).join('')}</tbody></table></div></div>
    ${ed ? `<div class="card" id="uEd"><h3>Editar a ${esc(ed.n)} <small>${esc(ST.uEd.replace(DOMINIO, ''))}</small></h3><form id="fEd"><div class="form"><div class="f a4"><label for="eN">Nombre</label><input id="eN" value="${esc(ed.n)}"></div><div class="f a4"><label for="eR">Tipo (plantilla)</label><select id="eR">${rolOps(ed.rol)}</select></div><div class="f a4"><label for="eC">Caja (solo cajeros)</label><select id="eC"><option value="">—</option>${cajasOps(ed.caja)}</select></div></div>
      <label class="chkl" style="margin-top:8px"><input type="checkbox" id="eA" ${ed.act ? 'checked' : ''}> Puede entrar al sistema</label>
      <h4 class="sub">Tiendas que ve</h4>${tChk(ed.tiendas, 'e')}
      <h4 class="sub">Permisos por módulo <button type="button" class="btn sec ch" data-a="aplicarPlant">Volver a la plantilla del tipo</button></h4>
      <div class="tw"><table><thead><tr><th>Módulo</th><th class="c">Sin acceso</th><th class="c">Solo ver</th><th class="c">Ver y modificar</th></tr></thead><tbody>${MODS.map(([k, l]) => `<tr><td>${esc(l)}</td>${[['', 'Sin acceso'], ['v', 'Solo ver'], ['e', 'Ver y modificar']].map(([v, t]) => `<td class="c"><input type="radio" name="pm-${k}" value="${v}" ${((ed.p || {})[k] || '') === v ? 'checked' : ''} aria-label="${esc(l)}: ${t}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div style="display:flex;gap:8px;margin-top:12px"><button class="btn" type="submit">Guardar</button><button class="btn sec" type="button" data-a="cancelEd">Cancelar</button></div>
      <p class="mini">Para cambiarle la clave: Firebase → Authentication → Usuarios → los tres puntos del usuario → Restablecer contraseña. O quítale el acceso y créale un usuario nuevo.</p></form></div>` : ''}`;
  } else if (tab === 'nuevo') {
    body = `<form class="card" id="fNuevo"><h3>Crear usuario</h3><div class="form"><div class="f a6"><label for="nN">Nombre</label><input id="nN" required placeholder="Ej.: Victoria Villavicencio, o Caja 1 · Unda" value="${esc(ST.nuevoN || '')}"></div><div class="f a6"><label for="nU">Usuario para entrar</label><input id="nU" required autocapitalize="none" placeholder="Ej.: caja1.unda  o un correo" value="${esc(ST.nuevoU || '')}"></div>
      <div class="f a4"><label for="nC2">Clave inicial (mínimo 6)</label><input id="nC2" type="text" required minlength="6" autocomplete="new-password"></div><div class="f a4"><label for="nR">Tipo</label><select id="nR">${rolOps(ST.nuevoR || 'cajero')}</select></div><div class="f a4"><label for="nCa">Caja (solo cajeros)</label><select id="nCa"><option value="">—</option>${cajasOps(ST.nuevoC || '')}</select></div></div>
      <h4 class="sub">Tiendas que ve (no hace falta para cajeros)</h4>${tChk([], 'n')}
      <button class="btn" type="submit" style="margin-top:12px">Crear usuario</button><p class="mini">Tú inventas la clave y se la entregas a la persona en privado. Nunca se comparte por chat ni por un grupo. Los permisos salen de la plantilla del tipo y después los puedes ajustar en Editar.</p></form>`;
  } else {
    body = `<div class="card"><h3>Plantillas <small>punto de partida al crear un usuario · V = ver · E = ver y modificar</small></h3><div class="tw"><table><thead><tr><th>Módulo</th>${Object.keys(PLANT).map((r) => `<th class="c">${esc(ROL_INFO[r][0])}</th>`).join('')}</tr></thead><tbody>${MODS.map(([k, l]) => `<tr><td>${esc(l)}</td>${Object.keys(PLANT).map((r) => { const v = permDe(r)[k]; return `<td class="c">${v === 'e' ? '<span class="pill ok">E</span>' : v === 'v' ? '<span class="pill ord">V</span>' : '<span class="nota">—</span>'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  }
  return tit('Usuarios y permisos', 'Quién entra, qué tiendas ve y qué puede hacer en cada módulo.') + `<div class="tabs">${T('lista', 'Usuarios')}${T('nuevo', 'Crear usuario')}${T('plant', 'Plantillas por tipo')}</div>` + body;
};
async function crearUsuario() {
  const n = $('#nN').value.trim(), email = aEmail($('#nU').value), clave = $('#nC2').value, rol = $('#nR').value, caja = $('#nCa').value, tiendas = $$('input[name=nT]:checked').map((x) => x.value);
  if (rol === 'cajero' && !caja) return toast('Elige la caja del cajero.');
  if (rol !== 'cajero' && rol !== 'admin' && !tiendas.length) return toast('Elige las tiendas que verá.');
  if ((ST.cfg.usuarios || {})[email]) return toast('Ese usuario ya existe.');
  const bt = $('#fNuevo button[type=submit]'); bt.disabled = true;
  try {
    if (!app2) app2 = firebase.initializeApp(FB_CONFIG, 'crear');
    await app2.auth().createUserWithEmailAndPassword(email, clave).catch((x) => { if (x.code !== 'auth/email-already-in-use') throw x; });
    await app2.auth().signOut();
    const u = { n, rol, act: true, p: permDe(rol), tiendas: rol === 'cajero' ? [tiendaDe(caja).id] : rol === 'admin' ? ['todas'] : tiendas, ...(rol === 'cajero' ? { caja } : {}) };
    await db.collection('config').doc('usuarios').set({ usuarios: { [email]: u } }, { merge: true });
    ST.cfg.usuarios[email] = u; ST.nuevoN = ST.nuevoU = ST.nuevoC = ST.nuevoR = ''; ST.tabUs = 'lista'; pintar(); toast(`Usuario creado: ${email.replace(DOMINIO, '')}. Entrégale su clave en privado.`, 6000);
  } catch (x) { bt.disabled = false; toast('No se pudo crear: ' + (x.code === 'auth/weak-password' ? 'la clave debe tener al menos 6 caracteres.' : x.code === 'auth/invalid-email' ? 'el usuario tiene caracteres no válidos (usa letras, números y puntos).' : x.message), 7000); }
}
async function guardarEd() {
  const e = ST.uEd, u = { ...ST.cfg.usuarios[e], n: $('#eN').value.trim(), rol: $('#eR').value, act: $('#eA').checked }, caja = $('#eC').value, ts = $$('input[name=eT]:checked').map((x) => x.value);
  const p = {}; MODS.forEach(([k]) => { const r = $(`input[name="pm-${k}"]:checked`); if (r && r.value) p[k] = r.value; }); u.p = p;
  if (u.rol === 'cajero') { if (!caja) return toast('Elige la caja.'); u.caja = caja; u.tiendas = [tiendaDe(caja).id]; } else { delete u.caja; u.tiendas = u.rol === 'admin' ? ['todas'] : ts; if (!u.tiendas.length) return toast('Elige las tiendas que verá.'); }
  const usuarios = { ...ST.cfg.usuarios, [e]: u }; await db.collection('config').doc('usuarios').set({ usuarios }); ST.cfg.usuarios = usuarios; ST.uEd = null; pintar(); toast('Usuario guardado.');
}

/* ───────── Cómo funciona ───────── */
VISTAS.manual = () => tit('Cómo funciona', 'Quién hace qué, cada día y cada mes.') +
  `<div class="g2"><div class="card"><h3>Cada día</h3>
   <p><b>1. El cajero</b> abre el sistema en su teléfono al cerrar la caja. Su caja inicial viene sola del cierre de ayer. Cuenta los billetes, anota los pagos hechos desde la caja, los billetes que envía a administración, los lotes de cada punto con su foto, Zelle, Binance y Cashea (con foto), y envía. Es un cierre ciego: no ve lo que registró PLADE y después de enviar no puede cambiar nada.</p>
   <p><b>2. El robot</b> lee PLADE 30 minutos después del cierre (lunes a viernes 7:30 p. m., sábado 6:30 p. m., domingo 1:30 p. m.) y sube lo cobrado por cada caja. Repasa el día anterior a las 6:30 a. m.</p>
   <p><b>3. La supervisora</b> abre el Semáforo: verde cuadra, amarillo diferencia menor a Bs ${nf(TOL_BS, 0)}, rojo hay que revisar. Abre la caja, ve las fotos, corrige con un motivo y la marca como revisada.</p>
   <p><b>4. La analista</b> revisa las fotos (puntos, Cashea, facturas manuales) en Fotos por revisar.</p>
   <p><b>5. Divisas:</b> quien recibe los dólares los certifica en Divisas a administración.</p></div>
  <div class="card"><h3>Cada mes</h3>
   <p><b>Tasa especial:</b> se carga la del mes (y la de los días que cambie).</p>
   <p><b>Gastos:</b> Tesorería carga los gastos y la nómina de cada tienda.</p>
   <p><b>Relación de compras:</b> se cargan los traslados y se marca cuáles entran este mes y cuáles pasan al siguiente. Se suma solo el porcentaje de franquicia de la tienda.</p>
   <p><b>Ventas N/A y prepagados, créditos y Cashea</b> se van llenando durante el mes.</p>
   <p><b>Estado financiero:</b> se arma solo: entradas (de PLADE, con la tasa especial) − compras − gastos = resultado. Muestra el resultado ajustado y el reparto al socio. Se imprime o se guarda en PDF.</p>
   <p><b>Utilidad real:</b> se escribe la venta y el costo del reporte de utilidad de PLADE para comparar.</p>
   <p><b>Fotos:</b> se guardan en la nube y se pueden archivar cada mes (próxima entrega).</p></div></div>
  <div class="card"><h3>Reglas</h3><p>Tolerancia de Bs ${nf(TOL_BS, 0)} en bolívares. Divisas, Zelle, Binance y Cashea deben cuadrar exactos. Cada corrección queda guardada con quién la hizo y por qué. Las claves las crea la administradora y se entregan en privado.</p></div>`;
