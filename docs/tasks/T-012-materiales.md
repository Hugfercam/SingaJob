# T-012 — Materiales e importes en el parte

- **Estado:** Terminada
- **Prioridad:** Alta
- **Fecha de creación:** 2026-11-17
- **Última actualización:** 2026-11-17

## 1. Problema y objetivo

Hasta ahora un parte contaba **qué** se hizo, pero no **cuánto costó**. El
material se apunta en el móvil, en una libreta o en la cabeza del técnico, y así
no hay forma de saber si un trabajo deja dinero ni de preparar un presupuesto o
una factura sin repetir el trabajo.

**Objetivo:** apuntar materiales y mano de obra dentro del parte, con cantidad y
precio, ver el total al instante y que salga en el albarán. Sin conexión, como el
resto del trabajo de campo.

## 2. Alcance

**Incluye:**

- Tabla `work_order_lines`: tipo (material o mano de obra), descripción,
  cantidad con decimales, precio unitario y autor.
- Alta y borrado desde el parte, con la **misma cola sin conexión** y
  `clientOperationId` para no duplicar al reintentar.
- Total de la sección y del parte.
- El albarán en PDF incluye una sección de **materiales y mano de obra** con el
  total.
- Un parte cerrado no admite cambios de importe.

**No incluye:**

- Coste frente a precio de venta (margen real), presupuestos ni facturación.
- Impuestos: el total es lo que se cobra, sin IVA desglosado.
- Catálogo de materiales reutilizable.

## 3. Registro de implementación

- Migración `20261117144000_add_work_order_lines` con enum `LineKind`,
  `clientOperationId` único e índices por parte.
- `lib/work-orders/money.ts`: céntimos como entero, lectura tolerante del
  formato español (`12,50`, `1.234,56`) y formato de salida en euros.
- `lib/work-orders/lines.ts`: listado con total calculado, alta validada,
  borrado y rechazo si el parte está cerrado.
- `POST /api/partes/[id]/lineas` y `DELETE .../lineas/[lineId]`.
- `components/work-orders/work-order-lines.tsx`: lista, total, alta con
  cantidad/precio y borrado, todo con la cola.
- `lib/pdf/build.ts` y `lib/pdf/albaran.tsx`: sección de materiales en el PDF.
- 13 pruebas nuevas sobre dinero y totales.

## 4. Validación (evidencia real)

| Prueba | Resultado | Evidencia |
|---|---|---|
| `lint`, `typecheck`, 135 pruebas, `build` | Correcto | — |
| Alta de material con `189,90` | Correcto | Guardado como **18990** céntimos |
| Mano de obra `2,5 × 35` | Correcto | Total **8750** céntimos |
| Reintento con el mismo `operationId` | Correcto | Devuelve el mismo id y **no duplica** (2 filas) |
| Precio no válido (`abc`) | Correcto | 400 «El precio no es válido. Ejemplo: 12,50» |
| Página del parte | Correcto | Sección visible y total **277,40 €** (189,90 + 87,50) |

**No verificado:** que el PDF con materiales se imprima como se espera (la
sección existe y compila, pero no se ha abierto un albarán con líneas).

## 5. Cierre o continuidad

- Resultado: el parte ya lleva dinero, y el dato sirve de base para presupuestos.
- Decisiones de dinero: **céntimos enteros** (nunca coma flotante) y el precio es
  **lo que se cobra**, no el coste. El margen real necesitaría un campo de coste
  aparte.
- Siguiente paso natural: presupuestos a partir de estas líneas, o exportar a
  CSV para la asesoría.

## 6. Riesgo conocido

Mostrar el importe en el albarán que recibe el cliente puede no ser lo que
quieras en todos los casos: hay empresas que prefieren un albarán sin precios y
facturar aparte. Sería una opción por empresa (mostrar u ocultar importes), no
un cambio de modelo.
