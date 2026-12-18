# T-045 — PDF comerciales con marca · Fase 12.3

Implementada en local. Continuación de T-044.

## Objetivo y alcance

Aplicar la marca del emisor a presupuestos y albaranes en descarga y adjuntos.
Se utiliza la marca vigente al generar el PDF, incluso si se vuelve a descargar
un documento anterior. Los archivos ya descargados quedan intactos. Se mantienen
los cálculos, permisos, campos, firmas y plantillas del cuerpo del correo.

## Implementación y despliegue

lib/pdf selecciona la marca de la empresa del documento en las consultas
existentes. El logotipo se incluye desde sus bytes, sin URL ni caché de imagen
compartida. El albarán con marca identifica al emisor en el pie. Si la empresa
no tiene marca, se conserva el diseño de la fase 10. lib/company/brand.ts
comparte colores y contraste con la vista orientativa de components/company.

Comprobar que 20261219001000_company_brand esté aplicada en el entorno de
destino antes de publicar. Sin la tabla fallaría la consulta incluso para
empresas sin marca. Sin nueva migración. Reversión mediante código.

## Validación

- npm test correcto con 348 pruebas. tests/pdf-brand.test.ts cubre contraste,
  marca ausente, selección por empresa y generación concurrente con y sin logo.
- npm run build y npm run lint correctos.
- Generación de presupuesto, albarán y caso de tres páginas con imágenes y
  firmas ficticias. Revisión visual en Poppler y comprobación con pypdf de
  importes y emisor. Poppler advirtió sobre Symbol y ArialUnicode sin defectos
  visibles en las muestras.
- Pendiente validar con sesión y datos de prueba en el entorno de destino.
  Sin envíos reales, despliegue ni operaciones en Neon.
