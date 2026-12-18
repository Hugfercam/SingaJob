# T-043 — Centro de identidad corporativa · Fase 12.1

Implementación local terminada. Continuación de T-030.

## Objetivo y alcance
Acceder desde Más a Identidad corporativa, identificar los datos pendientes y
comprobar la cabecera de ambos documentos sin perder la edición. Solo el
nombre es obligatorio. El indicador cuenta campos, sin validar datos fiscales.

## Implementación
Cambios en las páginas de Más y Empresa, CompanyForm y DocumentPreview.
Dos paneles en escritorio y selector en móvil. El estado de la edición y la
selección del documento se conservan al alternar. La política de geolocalización
sigue accesible debajo. Sin cambios en permisos, guardado, PDF ni esquema.
Reversible por archivos.

## Evidencia y continuidad
- npm test correcto con 340 pruebas, incluidas las de tests/company-identity.test.ts.
- npm run lint y npm run build correctos.
- Chrome con componentes locales aislados, datos ficticios y guardado simulado.
  Comprobados foco, albarán, edición, descarte y guardado. Sin desbordamiento
  horizontal con textos largos a 320, 390, 768, 1024 y 1280 px en ambas densidades.
- Pendiente sesión real de prueba y dispositivo físico. Sin despliegue.
  Logotipo y colores quedan para la siguiente fase.
