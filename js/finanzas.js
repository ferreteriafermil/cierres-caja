'use strict';
/* ───────── Tesorería, datos del mes y resultados ───────── */
const filas = (campo) => (ST.mesD[campo] = ST.mesD[campo] || []);
const ro = (k) => edita(k) ? '' : 'disabled';
const celda = (campo, i, k, v, tipo = 'text', extra = '') => `<input class="cin${tipo === 'num' ? ' num' : ''}" ${tipo === 'num' ? 'inputmode="decimal"' : `type="${tipo}"`} data-row="${campo}|${i}|${k}" value="${esc(v ?? '')}" ${extra}>`;
const selCelda = (campo, i, k, v, ops, extra = '') => `<select class="cin" data-row="${campo}|${i}|${k}" ${extra}>${ops.map(([a, b]) => `<option value="${a}" ${a === v ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
const cajasDeT = (ti) => (ST.cat.tiendas.find((t) => t.id === ti) || { cajas: [] }).cajas.map((k) => k.id);
const enRango = (f) => (!ST.desde || f >= ST.desde) && (!ST.hasta || f <= ST.hasta);
const barraFechas = () => `<div class="card form noimp" style="padding:10px 14px"><div class="f a3"><label for="fDes">Desde</label><input type="date" id="fDes" value="${ST.desde || ST.mes + '-01'}"></div><div class="f a3"><label for="fHas">Hasta</label><input type="date" id="fHas" value="${ST.hasta || finMes(ST.mes)}"></div><div class="f a6"><label>&nbsp;</label><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sec ch" data-rango="mes">Todo el mes</button><button class="btn sec ch" data-rango="sem">Esta semana</button><button class="btn sec ch" data-rango="hoy">Hoy</button></div></div></div>`;
const btnPrint = '<button class="btn sec" data-a="imprimir">Imprimir o guardar PDF</button>';

/* ---------- Bolívares en bancos (consulta) ---------- */
VISTAS.tesoreria = () => {
  const t = tiendaAct(), cajas = cajasDeT(t.id), R = [];
  ST.pladeMes.filter((p) => enRango(p.fecha)).forEach((p) => cajas.forEach((k) => { const c = p.cajas[k]; if (!c) return; ['pto', 'pm'].forEach((tp) => Object.entries(c[tp] || {}).forEach(([cta, m]) => R.push({ f: p.fecha, caja: k, cta, tp, m: num(m) }))); }));
  const ctas = [...new Set(R.map((x) => x.cta))].sort(), tot = suma(R, (x) => x.m), pto = suma(R.filter((x) => x.tp === 'pto'), (x) => x.m);
  const info = (p) => ST.cat.cuentas.find((c) => c.p === p) || { b: '—', tit: '—', e: '' };
  const lotes = ST.cierresMes.filter((c) => c.tienda === t.id && enRango(c.fecha)).flatMap((c) => (c.puntos || []).flatMap((p) => p.lotes.filter((l) => num(l.m)).map((l) => ({ f: c.fecha, caja: c.caja, cta: p.cta, l: l.l, m: num(l.m) }))));
  return tit(`Bolívares en bancos · ${esc(t.nom)}`, 'Cuánto debe haber en cada cuenta por puntos y pagos móviles, según PLADE. Es solo para consultar: la conciliación se hace con el estado de cuenta.', btnPrint) + barraFechas() +
  (R.length ? `<div class="kpis">${kpi('Bolívares en los bancos', bs(tot), 'según PLADE', true)}${kpi('Por puntos de venta', bs(pto), tot ? nf(pto / tot * 100, 1) + ' %' : '')}${kpi('Por pagos móviles', bs(tot - pto), tot ? nf((tot - pto) / tot * 100, 1) + ' %' : '')}${kpi('Cuentas con dinero', ctas.length, '')}</div>
  <div class="card"><h3>Por cuenta bancaria <small>lo que debe aparecer en cada estado de cuenta</small></h3><div class="tw"><table class="ord"><thead><tr><th>Cuenta en PLADE</th><th>Banco</th><th>Titular</th><th class="r">Puntos</th><th class="r">Pagos móviles</th><th class="r">Total Bs</th></tr></thead><tbody>${ctas.map((c) => { const a = suma(R.filter((x) => x.cta === c && x.tp === 'pto'), (x) => x.m), b = suma(R.filter((x) => x.cta === c && x.tp === 'pm'), (x) => x.m), I = info(c); return `<tr><td><b>${esc(c)}</b></td><td>${esc(I.b)}${I.num ? ' · …' + esc(String(I.num).slice(-4)) : ''}</td><td>${esc(I.tit)} <span class="nota">${esc((I.e || '').toLowerCase())}</span></td><td class="r">${a ? nf(a) : '—'}</td><td class="r">${b ? nf(b) : '—'}</td><td class="r"><b>${nf(a + b)}</b></td></tr>`; }).join('')}<tr class="tot"><td colspan="5">Total</td><td class="r">${nf(tot)}</td></tr></tbody></table></div></div>
  <div class="card"><h3>Por día</h3><div class="tw"><table class="ord"><thead><tr><th>Día</th>${ctas.map((c) => `<th class="r">${esc(c)}</th>`).join('')}<th class="r">Total</th></tr></thead><tbody>${[...new Set(R.map((x) => x.f))].map((f) => `<tr><td>${fechaVE(f)}</td>${ctas.map((c) => `<td class="r">${nf(suma(R.filter((x) => x.f === f && x.cta === c), (x) => x.m))}</td>`).join('')}<td class="r"><b>${nf(suma(R.filter((x) => x.f === f), (x) => x.m))}</b></td></tr>`).join('')}</tbody></table></div></div>
  <div class="card"><h3>Lotes de los puntos <small>los que escribió cada cajero</small></h3><div class="tw"><table class="ord"><thead><tr><th>Día</th><th>Caja</th><th>Cuenta</th><th>Lote</th><th class="r">Monto Bs</th></tr></thead><tbody>${lotes.map((x) => `<tr><td>${fechaVE(x.f)}</td><td>${esc(nomCaja(x.caja))}</td><td>${esc(x.cta)}</td><td><b>${esc(x.l || '—')}</b></td><td class="r">${nf(x.m)}</td></tr>`).join('') || '<tr><td colspan="5" class="nota">Sin lotes en esas fechas.</td></tr>'}</tbody></table></div></div>` : vacio('Todavía no hay datos de PLADE en esas fechas', 'Se llenan solos cuando el robot sube el reporte de cada día.'));
};

/* ---------- Divisas a administración ---------- */
VISTAS.divisas = () => {
  const t = tiendaAct(), D = ST.mesD.div || {};
  const L = ST.cierresMes.filter((c) => c.tienda === t.id && enRango(c.fecha)).map((c) => { const d = declarado(c), k = c.fecha + '|' + c.caja, r = D[k] || {}; return { c, k, env: d.admUsd, envBs: d.admBs, r, rec: r.rec === '' || r.rec == null ? null : num(r.rec) }; }).sort((a, b) => b.c.fecha.localeCompare(a.c.fecha));
  const env = suma(L, (x) => x.env), rec = suma(L.filter((x) => x.r.ok), (x) => x.rec ?? x.env), pend = L.filter((x) => !x.r.ok && x.env);
  return tit(`Divisas a administración · ${esc(t.nom)}`, 'Lo que cada cajero dice que envió a administración. Quien recibe lo cuenta y lo certifica: si llegó distinto, escribe cuánto llegó.', btnPrint) + barraFechas() +
  `<div class="kpis">${kpi('Enviado por las cajas', usd(env), L.length + ' cierres', true)}${kpi('Recibido y certificado', usd(rec), L.filter((x) => x.r.ok).length + ' certificados')}${kpi('Por recibir', usd(suma(pend, (x) => x.env)), pend.length + ' envíos')}${kpi('Diferencias', L.filter((x) => x.r.ok && x.rec != null && Math.abs(x.rec - x.env) > 0.009).length, 'recibido distinto a lo enviado')}</div>
  <div class="card"><div class="tw"><table class="ord"><thead><tr><th>Día</th><th>Caja</th><th>Cajero</th><th class="r">Enviado $</th><th class="r">Enviado Bs</th><th class="r">Recibido $</th><th>Nota</th><th>Estado</th></tr></thead><tbody>${L.map((x) => `<tr><td>${fechaVE(x.c.fecha)}</td><td><b>${esc(nomCaja(x.c.caja))}</b></td><td>${esc(x.c.nom || x.c.por)}</td><td class="r">${nf(x.env)}</td><td class="r">${x.envBs ? nf(x.envBs) : '—'}</td>
    <td class="r">${x.r.ok ? (x.rec == null ? nf(x.env) : nf(x.rec)) : `<input class="cin num" style="width:100px" data-div="${esc(x.k)}|rec" value="${esc(x.r.rec ?? '')}" placeholder="${nf(x.env)}" ${ro('divisas')}>`}</td>
    <td>${x.r.ok ? esc(x.r.nota || '') : `<input class="cin" data-div="${esc(x.k)}|nota" value="${esc(x.r.nota || '')}" placeholder="Opcional" ${ro('divisas')}>`}</td>
    <td>${x.r.ok ? `<span class="pill ok">✓ ${esc(x.r.por)}</span> ${edita('divisas') ? `<button class="btn sec ch" data-a="divDes" data-k="${esc(x.k)}">Deshacer</button>` : ''}` : edita('divisas') ? `<button class="btn ch" data-a="divOk" data-k="${esc(x.k)}">Recibido</button>` : '<span class="pill pv">Por recibir</span>'}</td></tr>`).join('') || '<tr><td colspan="8"><div class="vacio">No hay cierres en esas fechas.</div></td></tr>'}
   <tr class="tot"><td colspan="3">Total</td><td class="r">${nf(env)}</td><td class="r">${nf(suma(L, (x) => x.envBs))}</td><td class="r">${nf(rec)}</td><td colspan="2"></td></tr></tbody></table></div>
   <p class="mini">Para hacer un corte de conciliación, elige las fechas arriba e imprime: el reporte sale con lo recibido y lo pendiente de ese período.</p></div>`;
};

/* ---------- Tasa especial ---------- */
VISTAS.tasaV = () => {
  const dias = []; for (let f = ST.mes + '-01'; f <= finMes(ST.mes) && f <= hoyISO(); f = masDias(f, 1)) dias.push(f);
  const T = ST.tasas.dias || {};
  return tit(`Tasa especial · ${nomMes(ST.mes)}`, 'La tasa con que se pasan los bolívares a dólares en el estado financiero. Pon la del mes y, si un día fue distinta, escríbela en ese día.') +
  `<div class="card form"><div class="f a4"><label for="tDef">Tasa especial del mes (Bs por $)</label><input id="tDef" class="num" inputmode="decimal" data-tasa="def" value="${esc(ST.tasas.def || '')}" ${ro('tasa')}></div><div class="f a8"><div class="aviso in" style="margin:18px 0 0">Los días sin tasa propia usan la del mes.</div></div></div>
  <div class="card"><h3>Por día</h3><div class="tw"><table><thead><tr><th>Día</th><th class="r">Tasa del día</th><th class="r">Se usa</th></tr></thead><tbody>${dias.map((f) => `<tr><td>${fechaVE(f)}</td><td class="r"><input class="cin num" style="width:120px" data-tasa="${f}" value="${esc(T[f] || '')}" placeholder="${esc(ST.tasas.def || '')}" ${ro('tasa')}></td><td class="r">${tasaDia(f) ? nf(tasaDia(f)) : '<span class="pill pv">Falta</span>'}</td></tr>`).join('')}</tbody></table></div></div>`;
};
VISTAS.tasa = VISTAS.tasaV;

/* ---------- Gastos por tienda ---------- */
const CAT_GASTO = ['Nómina', 'Impuestos y retenciones', 'Servicios públicos y privados', 'Alquiler', 'Honorarios profesionales', 'Fletes y transporte', 'Combustible', 'Mantenimiento', 'Papelería y oficina', 'Seguridad y vigilancia', 'Insumos', 'Viáticos y peajes', 'Bienestar del personal', 'Comisiones bancarias', 'Otros'];
const gastoUsd = (g) => g.mon === '$' ? num(g.m) : (num(g.tasa) || tasaDia(g.f)) ? num(g.m) / (num(g.tasa) || tasaDia(g.f)) : 0;
VISTAS.gastos = () => {
  const t = tiendaAct(), G = filas('gastos'), tot = suma(G, gastoUsd), sinT = G.filter((g) => g.mon === 'Bs' && !gastoUsd(g) && num(g.m));
  const porCat = CAT_GASTO.map((c) => [c, G.filter((g) => g.cat === c)]).filter(([, l]) => l.length);
  return tit(`Gastos · ${esc(t.nom)} · ${nomMes(ST.mes)}`, 'Los gastos de la tienda pagados desde Guanare o desde la tienda. Los que son en bolívares se pasan a dólares con la tasa especial del día.', btnPrint) +
  `<div class="kpis">${kpi('Gastos del mes', usd(tot), G.length + ' gastos', true)}${kpi('Nómina', usd(suma(G.filter((g) => g.cat === 'Nómina'), gastoUsd)), '')}${kpi('Impuestos', usd(suma(G.filter((g) => g.cat === 'Impuestos y retenciones'), gastoUsd)), '')}${kpi('Sin tasa', sinT.length, sinT.length ? 'cargar la tasa especial' : 'todo convertido')}</div>
  <div class="card"><h3>Gastos</h3><div class="tw"><table class="ord"><thead><tr><th>Fecha</th><th>Categoría</th><th>Descripción</th><th>Moneda</th><th class="r">Monto</th><th class="r">Tasa</th><th class="r">En $</th><th></th></tr></thead><tbody>${G.map((g, i) => `<tr><td>${celda('gastos', i, 'f', g.f, 'date', ro('gastos'))}</td><td>${selCelda('gastos', i, 'cat', g.cat, CAT_GASTO.map((c) => [c, c]), ro('gastos'))}</td><td>${celda('gastos', i, 'd', g.d, 'text', ro('gastos'))}</td><td>${selCelda('gastos', i, 'mon', g.mon, [['$', '$'], ['Bs', 'Bs']], ro('gastos'))}</td><td class="r">${celda('gastos', i, 'm', g.m, 'num', ro('gastos'))}</td><td class="r">${g.mon === 'Bs' ? celda('gastos', i, 'tasa', g.tasa, 'num', `placeholder="${tasaDia(g.f) ? nf(tasaDia(g.f)) : 'falta'}" style="width:90px" ` + ro('gastos')) : '—'}</td><td class="r"><b>${nf(gastoUsd(g))}</b></td><td>${edita('gastos') ? `<button class="btn rojo ch" data-del="gastos|${i}">Quitar</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="8" class="nota">Sin gastos cargados este mes.</td></tr>'}<tr class="tot"><td colspan="6">Total</td><td class="r">${nf(tot)}</td><td></td></tr></tbody></table></div>
   ${edita('gastos') ? `<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn sec" data-add="gastos">+ Agregar gasto</button><label class="btn sec" style="cursor:pointer">Importar de Excel<input type="file" accept=".xlsx,.xls,.csv" data-imp="gastos" style="display:none"></label></div><p class="mini">El Excel debe tener columnas de fecha, descripción o concepto y monto (y, si quieres, categoría y moneda).</p>` : ''}</div>
  ${porCat.length ? `<div class="card"><h3>Resumen por categoría</h3><div class="tw"><table class="ord"><thead><tr><th>Categoría</th><th class="r">Cantidad</th><th class="r">Total $</th></tr></thead><tbody>${porCat.map(([c, l]) => `<tr><td>${esc(c)}</td><td class="r">${l.length}</td><td class="r">${nf(suma(l, gastoUsd))}</td></tr>`).join('')}<tr class="tot"><td colspan="2">Total</td><td class="r">${nf(tot)}</td></tr></tbody></table></div></div>` : ''}`;
};

/* ---------- Relación de compras (traslados) ---------- */
const EST_COMPRA = [['mes', 'Entra este mes'], ['pasa', 'Pasa al mes siguiente'], ['dev', 'Devolución (resta)'], ['err', 'Error / anulado']];
function totCompras(d = ST.mesD, ti = ST.tienda) {
  const T = (ST.cat.tiendas.find((t) => t.id === ti) || {}), fr = num(T.fr) / 100, C = d.compras || [];
  const base = suma(C.filter((c) => c.st === 'mes'), (c) => num(c.usd)), dev = suma(C.filter((c) => c.st === 'dev'), (c) => num(c.usd));
  const pend = d.pendAnt != null && d.pendAnt !== '' ? num(d.pendAnt) : num(d._pendAuto);
  return { base, fr: base * fr, pend, pendFr: pend * fr, dev, pasa: suma(C.filter((c) => c.st === 'pasa'), (c) => num(c.usd)), total: base * (1 + fr) + pend * (1 + fr) - dev, pct: num(T.fr) };
}
VISTAS.compras = () => {
  const t = tiendaAct(), C = filas('compras'), T = totCompras();
  return tit(`Relación de compras · ${esc(t.nom)} · ${nomMes(ST.mes)}`, `Los traslados que recibió la tienda. Marca cuáles entran este mes y cuáles pasan al siguiente. ${T.pct ? `Se les suma el ${nf(T.pct, 1)} % de franquicia.` : 'Esta tienda no paga franquicia.'}`, btnPrint) +
  `<div class="kpis">${kpi('Entra este mes', usd(T.base), C.filter((c) => c.st === 'mes').length + ' traslados', true)}${kpi('Franquicia ' + nf(T.pct, 1) + ' %', usd(T.fr + T.pendFr), '')}${kpi('Pendientes del mes anterior', usd(T.pend), ST.mesD.pendAnt != null && ST.mesD.pendAnt !== '' ? 'escrito a mano' : 'vienen solos')}${kpi('Pasa al mes siguiente', usd(T.pasa), C.filter((c) => c.st === 'pasa').length + ' traslados')}</div>
  <div class="card"><h3>Traslados y compras <small>${C.length}</small></h3><div class="tw"><table class="ord"><thead><tr><th>Fecha</th><th>Código</th><th>Origen</th><th>Nota</th><th class="r">Costo $</th><th>Qué hacer</th><th></th></tr></thead><tbody>${C.map((c, i) => `<tr class="${c.st === 'err' ? 'apag' : ''}"><td>${celda('compras', i, 'f', c.f, 'date', ro('compras'))}</td><td>${celda('compras', i, 'cod', c.cod, 'text', 'style="width:150px" ' + ro('compras'))}</td><td>${celda('compras', i, 'o', c.o, 'text', ro('compras'))}</td><td>${celda('compras', i, 'nota', c.nota, 'text', ro('compras'))}</td><td class="r">${celda('compras', i, 'usd', c.usd, 'num', 'style="width:100px" ' + ro('compras'))}</td><td>${selCelda('compras', i, 'st', c.st || 'mes', EST_COMPRA, ro('compras'))}</td><td>${edita('compras') ? `<button class="btn rojo ch" data-del="compras|${i}">Quitar</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="nota">Sin traslados cargados este mes.</td></tr>'}
   <tr class="tot"><td colspan="4">Entra este mes</td><td class="r">${nf(T.base)}</td><td colspan="2"></td></tr></tbody></table></div>
   ${edita('compras') ? `<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn sec" data-add="compras">+ Agregar traslado</button><label class="btn sec" style="cursor:pointer">Importar traslados de PLADE (Excel)<input type="file" accept=".xlsx,.xls,.csv" data-imp="compras" style="display:none"></label></div>` : ''}</div>
  <div class="card form"><div class="f a4"><label for="pAnt">Pendientes del mes anterior ($)</label><input id="pAnt" class="num" data-mes="pendAnt" value="${esc(ST.mesD.pendAnt ?? '')}" placeholder="${nf(ST.mesD._pendAuto || 0)}" ${ro('compras')}></div><div class="f a8"><div class="aviso in" style="margin:18px 0 0">Se llena solo con lo que el mes anterior marcó "Pasa al mes siguiente" (${usd(ST.mesD._pendAuto || 0)}). Escribe otro monto solo si hace falta.</div></div></div>`;
};

/* ---------- Ventas N/A y prepagados ---------- */
const NA_TIPO = [['pre', 'Prepagado'], ['dep', 'Mercancía en depósito'], ['flete', 'Flete']];
const NA_EST = [['rev', 'Por revisar'], ['ped', 'Por pedir'], ['pedido', 'Pedido'], ['llego', 'Llegó'], ['ent', 'Entregado']];
const naCosto = (d = ST.mesD) => suma((d.na || []).filter((x) => x.tipo === 'pre' && x.est !== 'ent'), (x) => num(x.cu) ? num(x.cu) * num(x.q) : num(x.q) * num(x.p) * 0.8);
VISTAS.ajustes = () => {
  const t = tiendaAct(), N = filas('na'), tol = num(ST.mesD.naTol ?? 1);
  const R = N.map((x, i) => { const dif = num(x.pp) ? (num(x.p) / num(x.pp) - 1) * 100 : null; return { x, i, dif, al: dif != null && dif < -tol && x.tipo !== 'flete', tot: num(x.q) * num(x.p) }; });
  const pend = R.filter((r) => r.x.tipo === 'pre' && r.x.est !== 'ent'), al = R.filter((r) => r.al);
  return tit(`Ventas N/A y prepagados · ${esc(t.nom)}`, 'Lo vendido sin existencia: prepagados que hay que entregar, mercancía en depósito y fletes. El sistema avisa si se vendió por debajo del precio de PLADE.', btnPrint) +
  `<div class="kpis">${kpi('Vendido sin existencia', usd(suma(R, (r) => r.tot)), R.length + ' productos')}${kpi('Prepagados por entregar', usd(suma(pend, (r) => r.tot)), pend.length + ' · costo aprox. ' + usd(naCosto()), true)}${kpi('Por debajo del precio PLADE', al.length, al.length ? 'se dejó de cobrar ' + usd(suma(al, (r) => (num(r.x.pp) - num(r.x.p)) * num(r.x.q))) : 'sin alertas')}${kpi('Por revisar', R.filter((r) => r.x.est === 'rev').length, '')}</div>
  ${al.length ? `<div class="al alta"><div><b>${al.length} productos se vendieron por debajo del precio de PLADE</b><span>Se compara el precio de venta con el precio de PLADE. Revisa si fue un precio viejo o un descuento no autorizado.</span></div></div>` : ''}
  <div class="card"><h3>Productos <small>tolerancia <input class="cin num" style="width:60px" data-mes="naTol" value="${esc(ST.mesD.naTol ?? 1)}" ${ro('ajustes')}> %</small></h3><div class="tw"><table class="ord natab"><thead><tr><th>Fecha</th><th>Factura</th><th>Cliente</th><th>Código</th><th>Producto</th><th>Tipo</th><th class="r">Cant.</th><th class="r">Vendido a $</th><th class="r">Precio PLADE $</th><th class="r">Costo $</th><th class="r">Dif.</th><th>Estado</th><th>N.º ajuste</th><th>Observación</th><th></th></tr></thead><tbody>${R.map(({ x, i, dif, al: a }) => `<tr class="${a ? 'alerta' : ''}"><td>${celda('na', i, 'f', x.f, 'date', ro('ajustes'))}</td><td>${celda('na', i, 'fac', x.fac, 'text', 'style="width:95px" ' + ro('ajustes'))}</td><td>${celda('na', i, 'cli', x.cli, 'text', ro('ajustes'))}</td><td>${celda('na', i, 'cod', x.cod, 'text', 'style="width:90px" ' + ro('ajustes'))}</td><td>${celda('na', i, 'd', x.d, 'text', ro('ajustes'))}</td><td>${selCelda('na', i, 'tipo', x.tipo, NA_TIPO, ro('ajustes'))}</td><td class="r">${celda('na', i, 'q', x.q, 'num', 'style="width:60px" ' + ro('ajustes'))}</td><td class="r">${celda('na', i, 'p', x.p, 'num', 'style="width:80px" ' + ro('ajustes'))}</td><td class="r">${celda('na', i, 'pp', x.pp, 'num', 'style="width:80px" ' + ro('ajustes'))}</td><td class="r">${celda('na', i, 'cu', x.cu, 'num', 'style="width:80px" ' + ro('ajustes'))}</td><td class="r">${dif == null ? '—' : `<span class="pill ${a ? 'er' : 'ok'}">${nf(dif, 1)} %</span>`}</td><td>${selCelda('na', i, 'est', x.est || 'rev', NA_EST, ro('ajustes'))}</td><td>${celda('na', i, 'aj', x.aj, 'text', 'style="width:90px" ' + ro('ajustes'))}</td><td>${celda('na', i, 'obs', x.obs, 'text', ro('ajustes'))}</td><td>${edita('ajustes') ? `<button class="btn rojo ch" data-del="na|${i}">Quitar</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="15" class="nota">Sin ventas N/A este mes.</td></tr>'}</tbody></table></div>
   ${edita('ajustes') ? `<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn sec" data-add="na">+ Agregar producto</button><label class="btn sec" style="cursor:pointer">Importar de Excel<input type="file" accept=".xlsx,.xls,.csv" data-imp="na" style="display:none"></label><button class="btn" data-a="naPasar">Pasar los no entregados al mes siguiente</button></div>` : ''}</div>`;
};

/* ---------- Créditos ---------- */
const CRED_TIPO = [['clientes', 'Clientes'], ['personal', 'Personal / socios'], ['constr', 'Construcción'], ['trueque', 'Trueque']];
VISTAS.creditos = () => {
  const t = tiendaAct(), C = filas('creditos'), abiertos = C.filter((c) => !c.cancel);
  const porCli = {}; abiertos.forEach((c) => { const k = (c.cli || 'Sin nombre').trim().toUpperCase(); porCli[k] = (porCli[k] || 0) + num(c.m); });
  return tit(`Créditos · ${esc(t.nom)} · ${nomMes(ST.mes)}`, 'Lo que se dio a crédito. Es informativo: no se resta del estado financiero, pero se muestra en el resultado ajustado. Marca "Cancelado" cuando lo paguen.', btnPrint) +
  `<div class="kpis">${kpi('Por cobrar', usd(suma(abiertos, (c) => num(c.m))), abiertos.length + ' créditos', true)}${CRED_TIPO.map(([k, l]) => kpi(l, usd(suma(abiertos.filter((c) => c.tipo === k), (c) => num(c.m))), '')).join('')}</div>
  <div class="card"><h3>Créditos del mes</h3><div class="tw"><table class="ord"><thead><tr><th>Fecha</th><th>Cliente</th><th>Tipo</th><th class="r">Monto $</th><th>Nota</th><th class="c">Cancelado</th><th></th></tr></thead><tbody>${C.map((c, i) => `<tr class="${c.cancel ? 'apag' : ''}"><td>${celda('creditos', i, 'f', c.f, 'date', ro('creditos'))}</td><td>${celda('creditos', i, 'cli', c.cli, 'text', ro('creditos'))}</td><td>${selCelda('creditos', i, 'tipo', c.tipo || 'clientes', CRED_TIPO, ro('creditos'))}</td><td class="r">${celda('creditos', i, 'm', c.m, 'num', 'style="width:100px" ' + ro('creditos'))}</td><td>${celda('creditos', i, 'nota', c.nota, 'text', ro('creditos'))}</td><td class="c"><input type="checkbox" data-rowchk="creditos|${i}|cancel" ${c.cancel ? 'checked' : ''} ${ro('creditos')} aria-label="Cancelado"></td><td>${edita('creditos') ? `<button class="btn rojo ch" data-del="creditos|${i}">Quitar</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="nota">Sin créditos este mes.</td></tr>'}</tbody></table></div>
   ${edita('creditos') ? `<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn sec" data-add="creditos">+ Agregar crédito</button><label class="btn sec" style="cursor:pointer">Importar de Excel<input type="file" accept=".xlsx,.xls,.csv" data-imp="creditos" style="display:none"></label></div>` : ''}</div>
  ${Object.keys(porCli).length ? `<div class="card"><h3>Total por cliente <small>solo lo no cancelado</small></h3><div class="tw"><table class="ord"><thead><tr><th>Cliente</th><th class="r">Debe $</th></tr></thead><tbody>${Object.entries(porCli).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r">${nf(v)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}`;
};

/* ---------- Cashea ---------- */
VISTAS.cashea = () => {
  const t = tiendaAct(), C = filas('cashea'), cajas = cajasDeT(t.id);
  const pl = (d, h) => suma(ST.pladeMes.filter((p) => p.fecha >= d && p.fecha <= h), (p) => suma(cajas, (k) => num((p.cajas[k] || {}).cashea)));
  return tit(`Cashea · ${esc(t.nom)} · ${nomMes(ST.mes)}`, 'Por cada liquidación: desde, hasta, lo financiado, lo que Cashea pagó y lo que quedó debiendo.', btnPrint) +
  `<div class="kpis">${kpi('Financiado', usd(suma(C, (r) => num(r.f))), C.length + ' liquidaciones')}${kpi('Pagado por Cashea', usd(suma(C, (r) => num(r.p))), '')}${kpi('Quedó debiendo', usd(suma(C, (r) => num(r.q))), 'pasa al siguiente período', true)}${kpi('Financiado según PLADE', usd(pl(ST.mes + '-01', finMes(ST.mes))), 'todo el mes')}</div>
  <div class="card"><div class="tw"><table class="ord"><thead><tr><th>Desde</th><th>Hasta</th><th class="r">Financiado $</th><th class="r">Según PLADE $</th><th class="r">Pagado $</th><th class="r">Quedó debiendo $</th><th></th></tr></thead><tbody>${C.map((r, i) => { const p = r.d && r.h ? pl(r.d, r.h) : 0; return `<tr><td>${celda('cashea', i, 'd', r.d, 'date', ro('cashea'))}</td><td>${celda('cashea', i, 'h', r.h, 'date', ro('cashea'))}</td><td class="r">${celda('cashea', i, 'f', r.f, 'num', `placeholder="${nf(p)}" style="width:100px" ` + ro('cashea'))}</td><td class="r">${nf(p)}${num(r.f) && Math.abs(num(r.f) - p) > 0.01 ? ' <span class="pill pv">distinto</span>' : ''}</td><td class="r">${celda('cashea', i, 'p', r.p, 'num', 'style="width:100px" ' + ro('cashea'))}</td><td class="r">${celda('cashea', i, 'q', r.q, 'num', 'style="width:100px" ' + ro('cashea'))}</td><td>${edita('cashea') ? `<button class="btn rojo ch" data-del="cashea|${i}">Quitar</button>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="7" class="nota">Sin liquidaciones este mes.</td></tr>'}
   <tr class="tot"><td colspan="2">Total</td><td class="r">${nf(suma(C, (r) => num(r.f)))}</td><td></td><td class="r">${nf(suma(C, (r) => num(r.p)))}</td><td class="r">${nf(suma(C, (r) => num(r.q)))}</td><td></td></tr></tbody></table></div>
   ${edita('cashea') ? '<div style="margin-top:10px"><button class="btn sec" data-add="cashea">+ Otra liquidación</button></div>' : ''}<p class="mini">El cajero sube cada día la foto del cierre de Cashea en su cierre; la ves en Fotos por revisar.</p></div>`;
};

/* ---------- Estado financiero ---------- */
function calcEF(ti = ST.tienda, d = ST.mesD) {
  const T = ST.cat.tiendas.find((t) => t.id === ti), cajas = cajasDeT(ti), ef = d.ef || {};
  const E = { pto: 0, pm: 0, ptoBs: 0, pmBs: 0, usd: 0, bs: 0, bsBs: 0, zelle: 0, usdt: 0, cashea: 0 }, sinTasa = new Set(); let dias = 0;
  ST.pladeMes.forEach((p) => { const tz = tasaDia(p.fecha); let hay = false; cajas.forEach((k) => { const c = p.cajas[k]; if (!c) return; hay = true;
    const pt = suma(Object.values(c.pto || {})), pm = suma(Object.values(c.pm || {})); E.ptoBs += pt; E.pmBs += pm; E.bsBs += num(c.bs);
    if (tz) { E.pto += pt / tz; E.pm += pm / tz; E.bs += num(c.bs) / tz; } else if (pt || pm || num(c.bs)) sinTasa.add(p.fecha);
    E.usd += num(c.usd); E.zelle += num(c.zelle); E.usdt += num(c.usdt); E.cashea += num(c.cashea); }); if (hay) dias++; });
  const cs = ST.cierresMes.filter((c) => c.tienda === ti);
  const pagUsd = suma(cs, (c) => declarado(c).pagUsd), pagBs = suma(cs, (c) => { const tz = tasaDia(c.fecha); return tz ? declarado(c).pagBs / tz : 0; });
  const comZ = num(ef.comZelle);
  const entradas = [['Punto de venta', E.pto, 'Bs ' + nf(E.ptoBs)], ['Pago móvil', E.pm, 'Bs ' + nf(E.pmBs)], ['Divisas en efectivo', E.usd - pagUsd, pagUsd ? `Neto de ${usd(pagUsd)} pagados desde caja` : ''], ['Zelle', E.zelle - comZ, comZ ? `Menos comisión ${usd(comZ)}` : ''], ['Cashea', E.cashea, 'Financiado'], ['Binance', E.usdt, ''], ['Bolívares en efectivo', E.bs - pagBs, 'Bs ' + nf(E.bsBs)]];
  const Tc = totCompras(d, ti);
  const compras = [[`Traslados del mes${Tc.pct ? ' (costo + ' + nf(Tc.pct, 1) + ' %)' : ''}`, Tc.base + Tc.fr], [`Pendientes del mes anterior${Tc.pct ? ' (+ ' + nf(Tc.pct, 1) + ' %)' : ''}`, Tc.pend + Tc.pendFr], ['Devoluciones (solo costo)', -Tc.dev]];
  const G = d.gastos || [], gNom = suma(G.filter((g) => g.cat === 'Nómina'), gastoUsd);
  const gastos = [['Gastos de la tienda', suma(G, gastoUsd) - gNom], ['Nómina del mes', gNom]];
  const sE = suma(entradas, (x) => x[1]), sC = suma(compras, (x) => x[1]), sG = suma(gastos, (x) => x[1]), res = sE - sC - sG;
  const cred = suma((d.creditos || []).filter((c) => !c.cancel), (c) => num(c.m)), pre = naCosto(d);
  const socio = num(T.socio), desc = (ef.desc || []).filter((x) => x.c || num(x.m));
  return { T, entradas, compras, gastos, sE, sC, sG, res, cred, pre, ajustado: res + cred - pre, socio, parte: res * socio / 100, desc, pagar: res * socio / 100 + suma(desc, (x) => num(x.m)), sinTasa: [...sinTasa], dias, ef, Tc };
}
VISTAS.ef = () => {
  const t = tiendaAct(), N = calcEF(), ef = N.ef;
  const fila = (x) => `<tr><td>${esc(x[0])}${x[2] ? `<div class="nota">${esc(x[2])}</div>` : ''}</td><td class="r">${usd(x[1])}</td><td class="r nota">${N.sE ? nf(x[1] / N.sE * 100, 1) + ' %' : ''}</td></tr>`;
  const bloque = (h, L, tl, tv) => `<div class="card"><h3>${h}</h3><div class="tw"><table><tbody>${L.map(fila).join('')}<tr class="tot"><td>${tl}</td><td class="r">${usd(tv)}</td><td class="r">${N.sE ? nf(tv / N.sE * 100, 1) + ' %' : ''}</td></tr></tbody></table></div></div>`;
  const inp = (k, lab, ph = '') => `<div class="f a3"><label for="ef-${k}">${lab}</label><input id="ef-${k}" class="num" data-ef="${k}" value="${esc(ef[k] ?? '')}" placeholder="${ph}" ${ro('ef')}></div>`;
  const casc = [['Entradas de dinero', N.sE, 'ent'], ['Compras de mercancía', -N.sC, 'neg'], ['Gastos y nómina', -N.sG, 'neg'], ['Resultado del mes', N.res, 'res']];
  const max = Math.max(1, ...casc.map((c) => Math.abs(c[1])));
  return tit(`Estado financiero · ${esc(t.nom)} · ${nomMes(ST.mes)}`, `Todo lo que entró a la tienda menos lo que se debe a Guanare por mercancía y gastos. ${N.dias} días con datos de PLADE.`, btnPrint) +
  (N.sinTasa.length ? `<div class="aviso pv noimp">Faltan ${N.sinTasa.length} días sin tasa especial (${N.sinTasa.slice(0, 6).map(fechaVE).join(', ')}${N.sinTasa.length > 6 ? '…' : ''}): sus bolívares no se están contando. ${puede('tasa') ? '<button class="btn sec ch" data-v="tasa">Cargar la tasa</button>' : ''}</div>` : '') +
  (!N.dias ? '<div class="aviso in noimp">Todavía no hay reportes de PLADE en este mes para esta tienda. Las entradas se llenan solas con el robot.</div>' : '') +
  `<div class="kpis">${kpi('Entradas de dinero', usd(N.sE), 'todos los métodos', true)}${kpi('Compras de mercancía', usd(N.sC), 'traslados ' + (N.Tc.pct ? '+ ' + nf(N.Tc.pct, 1) + ' %' : ''))}${kpi('Gastos y nómina', usd(N.sG), '')}${kpi('Resultado del mes', usd(N.res), N.sE ? nf(N.res / N.sE * 100, 1) + ' % de lo cobrado' : '', N.res >= 0)}</div>
  <div class="card"><h3>Cómo se llega al resultado</h3><div class="casc">${casc.map(([l, v, c]) => `<div class="cr"><span>${l}</span><div class="ct"><i class="${c}" style="width:${Math.abs(v) / max * 100}%"></i></div><b>${usd(v)}</b></div>`).join('')}</div></div>
  <div class="g2">${bloque('Entradas de dinero', N.entradas, 'Total entradas', N.sE)}<div>${bloque('Compras de mercancía', N.compras, 'Total compras', N.sC)}${bloque('Gastos', N.gastos, 'Total gastos', N.sG)}</div></div>
  <div class="g2"><div class="card"><h3>Resultado ajustado <small>informativo</small></h3><div class="tw"><table><tbody><tr><td>Resultado del mes</td><td class="r">${usd(N.res)}</td></tr><tr><td>+ Créditos por cobrar</td><td class="r">${usd(N.cred)}</td></tr><tr><td>− Costo de prepagados por entregar</td><td class="r">${usd(-N.pre)}</td></tr><tr class="tot"><td>Resultado ajustado</td><td class="r">${usd(N.ajustado)}</td></tr></tbody></table></div><p class="mini">Útil cuando el resultado sale negativo: muestra lo que la tienda tiene por cobrar y lo que debe entregar.</p></div>
   <div class="card"><h3>Reparto de la utilidad</h3>${N.socio ? `<div class="tw"><table><tbody><tr><td>${nf(N.socio, 0)} % para el socio</td><td class="r">${usd(N.parte)}</td></tr>${(ef.desc || []).map((x, i) => `<tr><td><input class="cin" data-efd="${i}|c" value="${esc(x.c)}" placeholder="Concepto: ½ créditos, préstamo…" ${ro('ef')}></td><td class="r"><input class="cin num" style="width:110px" data-efd="${i}|m" value="${esc(x.m)}" placeholder="-0,00" ${ro('ef')}></td></tr>`).join('')}<tr class="tot"><td>Total a pagar al socio</td><td class="r">${usd(N.pagar)}</td></tr></tbody></table></div>${edita('ef') ? '<button class="btn sec ch noimp" data-a="efDesc" style="margin-top:8px">+ Descuento o abono</button>' : ''}` : '<p class="nota">Esta tienda no tiene socio con porcentaje. Se configura en Bancos y cajas.</p>'}</div></div>
  <div class="card form noimp"><div class="fsec">Datos que se escriben a mano</div>${inp('comZelle', 'Comisión de Zelle ($)')}${inp('invIni', 'Inventario a costo al inicio ($)')}${inp('invFin', 'Inventario a costo al final ($)')}${inp('pers', 'Personas atendidas')}<div class="f a12"><label for="ef-nota">Comentario para los socios</label><textarea id="ef-nota" data-ef="nota" rows="3" style="width:100%" ${ro('ef')}>${esc(ef.nota || '')}</textarea></div></div>
  ${num(ef.invIni) || num(ef.invFin) || num(ef.pers) || ef.nota ? `<div class="card"><h3>Indicadores</h3><div class="kpis">${num(ef.invIni) || num(ef.invFin) ? kpi('Inventario a costo', usd(num(ef.invFin)), 'antes ' + usd(num(ef.invIni)) + ' · ' + (num(ef.invFin) - num(ef.invIni) >= 0 ? '+' : '') + usd(num(ef.invFin) - num(ef.invIni))) : ''}${num(ef.pers) ? kpi('Personas atendidas', nf(ef.pers, 0), N.sE ? 'ticket promedio ' + usd(N.sE / num(ef.pers)) : '') : ''}</div>${ef.nota ? `<p>${esc(ef.nota)}</p>` : ''}</div>` : ''}`;
};

/* ---------- Utilidad real ---------- */
VISTAS.utilidad = () => {
  const t = tiendaAct(), U = ST.mesD.util || {}, N = calcEF();
  const v = num(U.ventas), c = num(U.costo), bruta = v - c, dt = num(U.difTasa), otros = num(U.otros), neta = bruta - dt - otros - N.sG;
  const inv = num((N.ef || {}).invFin) - num((N.ef || {}).invIni);
  const inp = (k, lab) => `<div class="f a3"><label for="u-${k}">${lab}</label><input id="u-${k}" class="num" data-util="${k}" value="${esc(U[k] ?? '')}" ${ro('utilidad')}></div>`;
  return tit(`Utilidad real · ${esc(t.nom)} · ${nomMes(ST.mes)}`, 'Calculada desde lo vendido y su costo (Reporte de utilidad en ventas de PLADE). Se compara con el resultado de caja más el cambio de inventario.', btnPrint) +
  `<div class="card form noimp"><div class="fsec">Del reporte de utilidad en ventas de PLADE</div>${inp('ventas', 'Ventas del mes ($)')}${inp('costo', 'Costo de lo vendido ($)')}${inp('difTasa', 'Pérdida por tasa especial vs BCV ($)')}${inp('otros', 'Otros gastos no incluidos ($)')}</div>
  <div class="kpis">${kpi('Ventas', usd(v), '')}${kpi('Utilidad bruta', usd(bruta), v ? nf(bruta / v * 100, 1) + ' % de margen' : '')}${kpi('Utilidad neta', usd(neta), v ? nf(neta / v * 100, 1) + ' % de las ventas' : '', true)}${kpi('Resultado de caja + inventario', usd(N.res + inv), 'debería parecerse a la utilidad neta')}</div>
  <div class="card"><div class="tw"><table><tbody><tr><td>Ventas</td><td class="r">${usd(v)}</td></tr><tr><td>− Costo de lo vendido</td><td class="r">${usd(-c)}</td></tr><tr class="tot"><td>Utilidad bruta</td><td class="r">${usd(bruta)}</td></tr><tr><td>− Pérdida por tasa</td><td class="r">${usd(-dt)}</td></tr><tr><td>− Gastos y nómina (del estado financiero)</td><td class="r">${usd(-N.sG)}</td></tr><tr><td>− Otros</td><td class="r">${usd(-otros)}</td></tr><tr class="tot"><td>Utilidad neta</td><td class="r">${usd(neta)}</td></tr>
   <tr><td colspan="2" style="height:10px"></td></tr><tr><td>Resultado de caja del mes</td><td class="r">${usd(N.res)}</td></tr><tr><td>+ Cambio del inventario a costo</td><td class="r">${usd(inv)}</td></tr><tr class="tot"><td>Diferencia con la utilidad neta</td><td class="r">${usd(neta - N.res - inv)}</td></tr></tbody></table></div>
   <p class="mini">Si la diferencia es grande, revisa traslados que no entraron, créditos, prepagados o ajustes de inventario.</p></div>`;
};

/* ---------- Franquicia Fermil ---------- */
VISTAS.franquicia = () => {
  const L = (ST.fra || []).map(({ t, d }) => { const T = totCompras(d, t.id); return { t, T }; });
  const tot = suma(L, (x) => x.T.fr + x.T.pendFr);
  return tit(`Franquicia Fermil · ${nomMes(ST.mes)}`, 'El porcentaje que cobra Guanare sobre los traslados de mercancía a cada tienda.', btnPrint) +
  `<div class="kpis">${kpi('Franquicia del mes', usd(tot), L.length + ' tiendas', true)}</div>
  <div class="card"><div class="tw"><table class="ord"><thead><tr><th>Tienda</th><th class="r">%</th><th class="r">Traslados del mes</th><th class="r">Pendientes anteriores</th><th class="r">Franquicia $</th></tr></thead><tbody>${L.map(({ t, T }) => `<tr><td><b>${esc(t.nom)}</b></td><td class="r">${nf(T.pct, 1)} %</td><td class="r">${nf(T.base)}</td><td class="r">${nf(T.pend)}</td><td class="r"><b>${nf(T.fr + T.pendFr)}</b></td></tr>`).join('') || '<tr><td colspan="5" class="nota">Ninguna tienda tiene franquicia configurada.</td></tr>'}<tr class="tot"><td colspan="4">Total</td><td class="r">${nf(tot)}</td></tr></tbody></table></div><p class="mini">El porcentaje de cada tienda se cambia en Bancos y cajas.</p></div>`;
};

/* ---------- Cuadre con el banco (etapa siguiente) ---------- */
VISTAS.banco = () => tit('Cuadre con el banco', 'Cargar el estado de cuenta de cada banco y cruzarlo pago por pago con PLADE.') + vacio('Este módulo se activa en la próxima entrega', 'Mientras tanto, en "Bolívares en bancos" ves cuánto debe haber en cada cuenta según PLADE, por día y por lote.');

/* ---------- Importar de Excel (gastos, compras, N/A, créditos) ---------- */
async function importar(campo, file) {
  const R = await leerExcel(file);
  const hi = R.findIndex((r) => r.filter((x) => String(x).trim()).length >= 3); if (hi < 0) return toast('No encontré datos en el archivo.');
  const H = R[hi].map((x) => String(x).trim().toUpperCase()), col = (...re) => H.findIndex((h) => re.some((r) => r.test(h)));
  const iF = col(/FECHA/), iM = col(/MONTO|TOTAL|COSTO|IMPORTE|USD|\$/), iD = col(/DESCRIP|CONCEPTO|NOTA|OBSERV|DETALLE/), iC = col(/CATEG/), iMon = col(/MONEDA/), iCod = col(/C[ÓO]DIGO|COD\b|DOCUMENTO|REFER/), iO = col(/ORIGEN|ALMAC|DESDE/), iCli = col(/CLIENTE|NOMBRE/), iQ = col(/CANT/), iP = col(/PRECIO/), iFac = col(/FACTURA/);
  const fecha = (v) => { const s = String(v || '').trim(); let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0]; m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/); if (m) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); return ''; };
  const L = filas(campo); let n = 0;
  for (const r of R.slice(hi + 1)) {
    const g = (i) => i >= 0 ? r[i] : ''; if (!r.some((x) => String(x).trim())) continue;
    if (campo === 'gastos') { if (!num(g(iM))) continue; const cat = CAT_GASTO.find((c) => c.toUpperCase() === String(g(iC)).trim().toUpperCase()) || 'Otros'; L.push({ id: nuevoId(), f: fecha(g(iF)) || ST.mes + '-01', cat, d: String(g(iD)), mon: /BS/i.test(g(iMon)) ? 'Bs' : '$', m: num(g(iM)) }); }
    if (campo === 'compras') { if (!num(g(iM))) continue; L.push({ id: nuevoId(), f: fecha(g(iF)) || ST.mes + '-01', cod: String(g(iCod)), o: String(g(iO)), nota: String(g(iD)), usd: num(g(iM)), st: 'mes' }); }
    if (campo === 'na') { if (!String(g(iD)).trim()) continue; L.push({ id: nuevoId(), f: fecha(g(iF)), fac: String(g(iFac)), cli: String(g(iCli)), cod: String(g(iCod)), d: String(g(iD)), tipo: /FLET/i.test(g(iD)) ? 'flete' : /DEPOSITO/i.test(g(iD)) ? 'dep' : 'pre', q: num(g(iQ)) || 1, p: num(g(iP)) || num(g(iM)), est: 'rev' }); }
    if (campo === 'creditos') { if (!num(g(iM))) continue; L.push({ id: nuevoId(), f: fecha(g(iF)), cli: String(g(iCli) || g(iD)), tipo: 'clientes', m: num(g(iM)), nota: '' }); }
    n++;
  }
  if (!n) return toast('No encontré filas con monto. Revisa que el archivo tenga encabezados como Fecha, Descripción y Monto.', 6000);
  await guardarMes(campo, L); pintar(); toast(`Se agregaron ${n} filas. Revísalas.`, 5000);
}
