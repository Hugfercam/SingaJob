# T-055 — Rentabilidad por obra

- **Estado:** Terminada en local, pendiente de publicación
- **Prioridad:** Alta
- **Fecha de creación y actualización:** 2026-12-20

## Objetivo y alcance aprobado

Detectar desviaciones en cada obra y comparar el margen provisional con el esperado.
Administración y encargados gestionan los costes en su propia empresa. Sin cambios
en Jornada, documentos ni precios de venta. Sin aplicar migraciones en Neon.

## Contexto e implementación

Jornada permite seleccionar el parte al fichar. La vinculación del parte a obra
determina qué horas se valoran. Se reutilizan las líneas de presupuestos aceptados.
Ver D-032 para el cálculo.

- 14.1. Historial de tarifas en Más → Rentabilidad de obras → Costes por hora.
- 14.2. Gastos por obra en céntimos, identificador estable en reintentos y anulación con actor y fecha.
- 14.3. Previsión con control de versión, comparación por categoría y panel con filtros.
- Archivos en prisma, lib/costs, components/costs, app/(app)/mas/rentabilidad,
  enlaces desde Más y Obras y pruebas en tests/costs*.test.ts y tests/navigation.test.ts.

## Criterios y riesgos

- [x] Filtrar por empresa y exigir rol de oficina en servidor.
- [x] Excluir anulaciones, evitar sumar partes como ventas y detectar datos incompletos.
- [x] Separar turnos sin obra y omitir márgenes cuando faltan tarifas o hay turnos abiertos.
- [ ] Verificación integrada con sesión real tras la publicación.

Los gastos aún sin registrar y los fichajes sin obra pueden sobrestimar el margen.
El panel carga el historial vinculado de la empresa. Falta medir su rendimiento a gran escala.

## Validación local

| Comprobación | Resultado |
| --- | --- |
| Prisma validate, generate y typecheck | Correctos |
| npm test | 422 pruebas en 61 archivos, incluidas migraciones en PGlite en memoria |
| npm run lint y npm run build | Correctos |
| Chrome con componentes aislados y datos ficticios | 320, 390, 768, 1024 y 1280 px en ambas densidades sin desbordamiento horizontal. Alta de gasto simulada |
| Neon, despliegue y dispositivo físico | Sin ejecutar |

## Continuidad

Verificar con `npx prisma migrate status` la base de destino y las migraciones
pendientes de 13.2, 13.4, 13.5 y `20261221001000_project_costs`.
Tras confirmar el destino, aplicar las pendientes previstas antes de publicar.
Probar en una obra de ensayo con presupuesto aceptado, tarifa vigente, turno
cerrado y gasto. Revisar la anulación y el acceso denegado con cuenta técnica.
Se puede retirar el código manteniendo las tablas.
