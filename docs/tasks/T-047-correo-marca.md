# T-047 — Correos corporativos · Fase 12.5

Implementación local terminada. Continuación de T-046.

## Objetivo y alcance
Personalizar los correos de presupuesto y albarán con la marca y el contacto
de la empresa, el agradecimiento y pie guardados en el documento y una nota
opcional por envío. Mantener el remitente y la dirección de respuesta del
servidor, la confirmación del envío y la compatibilidad con solicitudes sin nota.

## Implementación
- lib/email/documents.ts compone HTML y texto. El nombre queda visible aunque
  se bloqueen imágenes. El cliente de Resend combina el PDF con el PNG de marca
  mediante [imagen integrada CID](https://resend.com/docs/dashboard/emails/embed-inline-images).
  No requiere una dirección pública para el logo. Plantillas de cuenta separadas.
- components/ui/document-actions.tsx y las dos rutas de envío admiten hasta
  600 caracteres de texto opcional. Se limpia al cancelar o tras éxito. Sin
  columna de notas ni cambio del PDF. El mensaje queda en el correo enviado.
- Sin cambios de esquema, secretos o dependencias. Reversión por archivos.
  Requiere las migraciones de 12.2 y 12.4 para generar los documentos.

## Validación y pendientes
- npm test correcto con 361 pruebas en 50 archivos. npm run build, npm run lint
  y git diff --check correctos. tests/commercial-email.test.ts comprueba ambas
  rutas con Resend simulado, destinatario, adjuntos, escape, versiones antiguas,
  errores y estado de presupuesto.
- Muestras ficticias en Chrome a 320, 390 y 600 px con sustitución local del
  CID para visualizar el PNG. Diálogo aislado a 320, 390 y 768 px en ambas
  densidades con envío simulado. Sin desbordamiento horizontal.
- Sin despliegue, escritura en Neon ni correo real. Validar en un buzón de
  prueba autorizado la entrega, el logo en Gmail y Outlook y la apertura del PDF.
