# T-031 — Experiencia móvil del técnico (fase 9)

2026-12-17 · Prioridad alta · Implementada en local

## Objetivo y alcance aprobado

Facilitar el trabajo con una mano desde Mis partes hasta el cierre. Sin cambios en permisos, API, sincronización ni datos persistentes.

## Implementación y criterios

- En `app/(app)/partes/page.tsx` el técnico puede retomar el primer trabajo en curso de la lista general. Si queda fuera del límite se consulta con el mismo ámbito. Los filtros y la vista de oficina conservan su listado.
- En `app/(app)/partes/[id]/page.tsx` se muestran dirección, estado, accesos a secciones, datos secundarios desplegables y albarán al completar.
- En `components/work-orders/` se adaptaron los campos, materiales, cámara y galería. La firma usa un diálogo a pantalla completa con lienzo 3:1. La barra inferior pide confirmar cierre y cancelación y detecta cambios locales sin guardar. Los contadores de adjuntos reflejan el servidor. Las operaciones en cola tienen aviso propio.
- Reversión por cambios de esta fase, conservando el enlace a obra y controles compartidos de fases previas. Marca blanca anotada en ROADMAP para estudio posterior.

## Validación y continuidad

- `tests/field-work.test.ts` cubre destacado, límite, filtros y oficina. 242 pruebas correctas, lint y compilación correctos.
- Chrome con datos simulados a 320, 390, 1024 y 1280 px, modo normal y obra, tres roles y cuatro estados. Firma con cambio de orientación, galería, avisos de cola para foto, firma, línea y campos, bloqueo ante cambios y confirmación de cierre.
- Pendiente en móvil físico con sesión de prueba comprobar cámara, GPS, firma táctil, reconexión con cola real y albarán. Sin despliegue. Siguiente fase prevista de documentos y acabado.
