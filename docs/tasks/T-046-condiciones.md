# T-046 — Condiciones comerciales · Fase 12.4

Preparada en local. Continúa T-045.

## Alcance e implementación
Administración configura en Empresa → Condiciones el pago y las garantías
(hasta 600 caracteres por campo), la validez opcional (1–365 días),
el agradecimiento (160) y el pie (120). Sin textos contractuales predefinidos.
La fecha propuesta toma el día de apertura en Europe/Madrid y añade días
naturales. Se conserva el mecanismo previo de vencimiento al guardar.
En Nuevo presupuesto, oficina puede editar, borrar o restaurar la propuesta
antes de crear el borrador. El texto conjunto admite hasta 1500 caracteres.
La redirección al nuevo presupuesto se ejecuta fuera del control de errores
de Prisma para evitar informar de fallo después de crear el registro.

lib/company, components/company y la página de Empresa gestionan los valores
por empresa. lib/quotes, lib/work-orders y el alta de presupuesto guardan los
datos del documento. lib/pdf utiliza las copias guardadas, mantiene el pie
técnico y reserva espacio para el personalizado. Sin cambios en los importes,
los permisos o el cuerpo de los correos.

## Despliegue y reversión
Verificar la base de destino en Neon antes de aplicar las migraciones pendientes
en orden, 20261219001000_company_brand y 20261219002000_commercial_defaults.
La segunda añade commercial_defaults y dos columnas opcionales en quotes y
work_orders. No rellena registros anteriores. El código puede revertirse
manteniendo las tablas y columnas. No se han aplicado migraciones persistentes.

## Comprobaciones y continuidad
- Prisma validate y generate correctos. PGlite en memoria conservó condiciones
  antiguas y campos nuevos nulos, y rechazó un plazo de 366 días.
- npm test correcto con 355 pruebas. npm run build, npm run lint y git diff --check correctos.
- Chrome con componentes aislados, guardado simulado y datos ficticios.
  Validación de plazo, cambio de documento, descarte y guardado. Anchos de
  320, 390, 768, 1024 y 1280 px en modo normal y obra.
- Revisión con Poppler y pypdf de presupuesto y albaranes de una y tres
  páginas. Importes, agradecimiento único y pie repetido correctos. Poppler
  avisó sobre Symbol y ArialUnicode sin defectos visibles en las muestras.
- Pendiente sesión en entorno de prueba, persistencia real y dispositivo físico.
  Sin despliegue ni envío de correos.
