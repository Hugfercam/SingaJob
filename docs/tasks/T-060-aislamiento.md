# T-060 — Fase 15.3 · Permisos por empresa y asignación

Terminada en local el 2026-12-29 · Prioridad alta · Codex

## Objetivo y alcance
Aplicar los mismos permisos en panel, partes, líneas, adjuntos, documentos y
Jornada. Comprobar también CRM, costes y Equipo. Autorizado para cambios de
permisos en local. Sin migraciones, envíos reales ni despliegue.

## Contexto y decisión
El acceso a los datos vinculados dependía de comprobaciones separadas. Se
centraliza el filtro y se comprueba de nuevo al escribir (D-035). Las rutas de
presupuesto comprueban además el perfil antes de generar o enviar documentos.

## Criterios verificados
- [x] Administración y encargados operan en su empresa. La gestión del acceso de usuarios queda reservada a administración.
- [x] Cada técnico trabaja en sus partes asignados y puede fichar sin parte.
- [x] Una reasignación impide nuevas descargas y cambios del técnico anterior. Puede cerrar su jornada y mantiene las horas sin el título del parte.
- [x] Se conservan las firmas y se impide eliminar fotos de partes cerrados.

## Implementación
Filtros en `lib/work-orders/access.ts` y `lib/quotes/scope.ts`, consultas y
servicios en `lib`, ficha de parte y rutas en `app`. Las descargas de adjuntos
indican que no se guarden en caché. Los reintentos de líneas y adjuntos se
comprueban por autor y parte.

## Validación local
- `npm test` correcto, 447 pruebas en 65 archivos. Seis casos en
  `tests/company-access.test.ts` con dos empresas en PGlite, sesiones simuladas
  y envío y renderizado de PDF sustituidos por dobles de prueba. Se ajustaron
  las expectativas de consultas para incluir las relaciones de empresa.
- `npm run typecheck` y `npm run lint` correctos.
- `npm run build` correcto tras permitir a Turbopack crear enlaces en Windows.

## Continuidad
Validar la reasignación con dos sesiones en ensayo y comprobar la migración
de 15.2 antes de publicar. Sin pruebas de carga ni comprobación en producción.
Se puede revertir el código por archivos. Las copias ya descargadas quedan
fuera de la revocación del servidor. Revisar la PWA sin conexión en 15.5.
