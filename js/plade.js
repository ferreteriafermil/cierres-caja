'use strict';
/* ───────── PLADE ───────── */
function catMet(cta, met) {
  const m = String(met).toUpperCase(), c = String(cta).toUpperCase().trim();
  if (c === 'SALDO CLIENTE' || m.includes('SALDO A CLIENTE')) return null;
  if (m.includes('CASHEA')) return 'cashea'; if (m.includes('BINANCE')) return 'usdt'; if (m.includes('DOLLAR BANESCO') || m.includes('ZELLE')) return 'zelle';
  if (c === 'CAJA DOLAR') return 'usd'; if (c === 'CAJA BOLIVAR') return 'bs';
  if (m.includes('PUNTO') || m.includes('PTO')) return 'pto'; if (m.includes('MOV') || m.includes('P.M')) return 'pm'; return 'otro';
}
async function leerPlade(file) {
  const filas0 = await leerExcel(file);
  const filas = filas0;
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
