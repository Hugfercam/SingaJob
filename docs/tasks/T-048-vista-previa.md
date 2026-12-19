# T-048 — Vista previa integral · Fase 12.6

Implementación local terminada. El usuario confirma el despliegue anterior y la subida del logotipo.

## Objetivo y alcance
En Más → Identidad corporativa, comprobar el borrador sin guardarlo ni enviar
mensajes. En móvil se accede desde Documentos. Ampliar permite alternar dos
anchos de referencia, 375 y 760 px. La vista del documento es orientativa.
La descarga usa el generador real y sirve para comprobar la paginación.

## Implementación
- components/company/document-preview.tsx y sample-sheet.tsx usan datos de
  lib/company/sample.ts. Los trazos de firma son ficticios y los ejemplos se
  identifican como muestras. La plantilla de lib/email/documents.ts se presenta
  en un iframe aislado con logo local. Envíos normales conservan el CID.
- lib/company/sample-pdf.ts requiere administración. Al descargar, el servidor
  procesa los campos y el logo en memoria, valida y genera solo el ejemplo pedido.
  No se crean clientes, presupuestos ni partes. No hay migración, dependencia
  nueva ni cambio del proceso de guardado. Reversible por archivos.

## Evidencia y continuidad
- npm test correcto con 367 pruebas en 51 archivos. npm run typecheck,
  npm run build, npm run lint y git diff --check correctos.
- Chrome con componentes aislados y acción de descarga simulada. Selección de
  documentos, correo y ampliación en modo normal y obra a 320, 390, 768, 1024
  y 1280 px. Generación real aparte con sesión simulada y logotipo ficticio.
- Poppler y pypdf verificaron importes, textos y firmas en ambas muestras.
  Avisos de fuentes Symbol y ArialUnicode de Poppler sin defectos visibles.
- Pendiente validar descarga de extremo a extremo con sesión real y móvil
  físico. Sin despliegue, envíos ni cambios en Neon.
