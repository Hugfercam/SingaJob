# T-032 — Documentos y acabado profesional (fase 10)

2026-12-17 · Prioridad alta · Implementada en local

## Objetivo y alcance aprobado

Unificar la presentación del presupuesto, el albarán y su entrega al cliente. Se mantienen los cálculos, permisos, API y proveedor de correo. Sin marca blanca, despliegue ni envíos reales.

## Cambios

- `lib/pdf/document-layout.tsx`, `quote.tsx` y `albaran.tsx` comparten cabecera, tabla y paginación. Se agrupan los totales, las filas de fotografías y las firmas. Se renovó `public/albaran-ejemplo.pdf` con los recursos ficticios originales.
- `lib/email/templates.ts` identifica la empresa y resume el adjunto. Los mensajes comerciales omiten referencias a invitaciones y a evidencias opcionales.
- `components/ui/document-actions.tsx` centraliza confirmación del destinatario, espera, errores y estados sin correo para `quote-actions.tsx` y `pdf-actions.tsx`. La descarga sigue disponible con el envío desactivado en presupuestos. Reversión conjunta por archivos respetando los cambios previos.

## Validación

- 249 pruebas correctas, incluidas `tests/document-delivery.test.ts` y `tests/document-pdf.test.ts`. Lint, build y revisión de espacios correctos.
- React PDF, Poppler y pypdf. Muestras de una página, presupuesto de cinco páginas y albarán de seis con 11 fotos y dos firmas. Las 65 líneas aparecen una vez en orden en cada documento largo. Se comprobó la numeración y la agrupación de firmas, fotos y totales. La última generación local tardó 45 y 175 ms para las muestras y 713 y 885 ms para los casos largos, sin red ni consultas. Mediciones orientativas.
- Chrome con datos simulados a 320, 390 y 1280 px. Correo HTML, confirmación por teclado con Escape sin petición, espera, error, reintento y éxito. Sin conexiones al proveedor.

## Pendiente

Validar con autorización el envío en un entorno de prueba, la presentación en clientes de correo y compartir desde móvil físico. La revisión de accesibilidad y rendimiento se limita al flujo de documentos.
