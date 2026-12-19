# T-049 — Apariencia del equipo · Fase 12.7

## Objetivo y alcance
Administración elige en Más → Identidad corporativa → Marca la apariencia
de la zona privada para el equipo. La muestra cambia antes de guardar.
Los demás miembros reciben el cambio al recargar la aplicación.

## Implementación
- Prisma y SQL añaden useInApp con valor inicial false en company_brands.
- Empresa y updateCompany permiten guardar la preferencia con una marca nueva
  o cambiarla sin reescribir los colores ni el logotipo.
- lib/company/app-brand.ts y appearance.ts resuelven la marca de la sesión,
  la miniatura y el contraste para AppShell y Nav. Si falta logo se usa
  una inicial. Si falla la consulta se conserva SignaJob.

## Validación local
- Prisma validado y generado. Migraciones en PGlite con dos empresas ficticias,
  ambas desactivadas inicialmente. Cambiar una conserva la otra.
- 379 pruebas correctas, lint y compilación de producción correctos.
- Chrome con componentes aislados y datos simulados. Selección, guardado
  simulado y descarte. Cabecera y menú de los tres roles en oficina y obra a
  320, 390, 768, 1024 y 1280 px sin desbordamiento horizontal.

## Publicación y reversión
Aplicar 20261219003000_company_appearance en la base de destino antes del
despliegue. Pendiente verificar con sesiones reales de dos empresas y una
PWA instalada. Para desactivar elegir SignaJob y guardar. Puede revertirse
el código manteniendo la columna. Sin operaciones en Neon ni despliegue.
