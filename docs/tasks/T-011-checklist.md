# T-011 — Checklist de primera

- **Estado:** Terminada
- **Prioridad:** Media
- **Fecha de creación:** 2026-11-17
- **Última actualización:** 2026-11-17

## 1. Problema y objetivo

El tipo de campo `CHECKLIST` existía desde T-005, pero por dentro no era una
lista de verificación: no se veía el progreso, el PDF lo imprimía como una línea
de texto y nada impedía cerrar el parte con puntos sin marcar.

**Objetivo:** que una checklist sirva para lo que se usa en obra —saber de un
vistazo qué falta y no poder cerrar el trabajo sin marcar lo obligatorio— sin
añadir un módulo nuevo ni duplicar el modelo de datos.

## 2. Alcance

**Incluye:**

- Progreso **en vivo** («2 de 5 marcados») mientras se rellena el parte.
- Casillas ✓ / ○ en el PDF, con los puntos hechos y los que faltan.
- Marca `requireAll` en el campo: no se completa el parte si queda un punto.
- El mensaje al completar dice **qué punto** falta, no solo qué campo.
- Tres plantillas de ejemplo (baño, eléctrica, mantenimiento) para no empezar en
  blanco.

**No incluye:**

- Foto por cada punto del checklist: obliga a enlazar adjuntos con ítems y
  complica la cola sin conexión. Queda para cuando se compruebe que las
  checklists se usan de verdad.

## 3. Registro de implementación

- `lib/work-orders/fields.ts`: `requireAll` en la definición, validado y
  normalizado solo para `CHECKLIST`, y regla que exige todos los puntos al
  completar.
- `lib/work-orders/format.ts`: `checklistProgress` y `checklistItems`.
- `components/work-orders/work-order-fields.tsx`: casillas controladas con
  progreso en vivo y aviso de cuántos faltan.
- `lib/pdf/albaran.tsx` y `lib/pdf/build.ts`: los puntos se pintan con ✓ / ○.
- `components/templates/template-editor.tsx`: casilla «exigir todos los puntos».
- `lib/templates/examples.ts` + acción `createTemplateFromExample`: tres
  plantillas listas desde la pantalla de plantillas.
- `lib/work-orders/service.ts`: el error de completar incluye el detalle de cada
  campo.
- 10 pruebas nuevas.

## 4. Validación (evidencia real)

| Prueba | Resultado | Evidencia |
|---|---|---|
| `lint`, `typecheck`, 122 pruebas, `build` | Correcto | — |
| Guardar valores parciales | Correcto | 200: mientras se rellena no se obliga |
| Completar con dos de tres puntos | **Bloqueado** | 400 «Antes de completar, revisa: Remates → falta un punto…» y el parte **sigue en curso** en la base |
| Completar con los tres puntos | Correcto | 200, el parte pasa a completado |
| Progreso en la pantalla | Correcto | El HTML muestra «2 de 3 marcados» en color de aviso |
| PDF con casillas | Cubierto por pruebas y tipos | Falta verlo impreso a mano |

## 5. Cierre o continuidad

- Resultado: la checklist ya sirve para verificar trabajo, no solo para anotar.
- Siguiente paso si se usa: foto por punto, y checklist incompleta en los avisos
  del panel.
- Riesgo: añadir `requireAll` a una plantilla ya usada hace que los partes
  antiguos no se puedan completar sin marcar todo. Es lo esperado, pero conviene
  avisar al editarlo.
