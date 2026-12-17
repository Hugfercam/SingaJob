# T-030 — Identidad de empresa (fase 8.7)

2026-12-17 · Prioridad alta · Implementada en local

## Objetivo y alcance aprobado

Organizar la ficha empresarial y previsualizar los datos del emisor antes de guardar. La página y la acción de guardado mantienen acceso exclusivo de administración.

## Implementación y criterios

- `app/(app)/mas/empresa/page.tsx` y `components/company/company-form.tsx` muestran identificación mediante iniciales, datos fiscales, dirección y teléfono. Se puede descartar la edición hasta el último guardado.
- `components/company/document-preview.tsx` representa las cabeceras de presupuesto y albarán con ejemplos estáticos. Se omiten las líneas opcionales vacías. `app/globals.css` incorpora el color de la cabecera de albarán.
- El ejemplo HTML es orientativo. Los PDF continúan usando los datos guardados al generarse. Sin cambios de documentos, esquema o permisos. Reversión por archivos.

## Validación y continuidad

- Correctos `npm test` (237 pruebas, incluidas las de `tests/company-identity.test.ts`), `npm run lint`, `npm run build` y `git diff --check`.
- Chrome en modo normal y obra a 320, 390, 1024 y 1280 px. Empresa ficticia con y sin datos opcionales, ambas vistas, textos largos, descarte, error y guardado simulado.
- Fin de la implementación local de la fase 8. Pendiente comprobar la persistencia y generar ambos documentos con una cuenta de prueba. Sin despliegue.
