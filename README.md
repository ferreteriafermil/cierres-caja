# Cierres de caja · Grupo Fermil

Sistema web para los cierres de caja diarios de las tiendas: el cajero hace su cierre ciego desde el teléfono, las supervisoras lo cuadran contra el reporte de PLADE y la administradora maneja usuarios, cajas y el archivo mensual de fotos.

- Página: https://ferreteriafermil.github.io/cierres-caja/
- Base de datos: Firebase, proyecto `cierres-fermil` (Firestore `(default)`, acceso con usuario y clave).
- Piloto: Inversiones Fermil Centro, Inversiones Fermil y La Esquina del Constructor. Biscucuy e Ingco se activan en "Cajas y puntos".

## Quién hace qué
- **Cajero**: cuenta billetes ($ y Bs), anota fondo, pagos desde la caja y envío a administración, los lotes de cada punto con su foto, Zelle, Binance, Cashea (con foto), fotos de facturas manuales y observaciones. No ve PLADE y, una vez enviado, no puede cambiarlo.
- **Supervisora / analista**: carga el reporte de PLADE (Métodos de contado) mientras no esté el robot, revisa el semáforo, ve las fotos, corrige con motivo y marca como revisado. Solo ve sus tiendas.
- **Administradora**: crea usuarios y claves, decide tiendas activas, cajas y puntos, y archiva las fotos de cada mes en un ZIP.

## Reglas del cuadre
- Efectivo: lo contado − fondo inicial + pagos desde la caja + enviado a administración = lo que debió cobrar según PLADE.
- Tolerancia: Bs 1.000 en bolívares; dólares, Zelle, Binance y Cashea exactos.
- Pagos móviles: no los anota el cajero; se confirman con el estado de cuenta.

## Archivos
- `index.html`, `estilo.css`, `app.js`: la aplicación.
- `firestore.rules`: reglas de seguridad. Se pegan en Firebase → Firestore Database → Reglas → Publicar.
