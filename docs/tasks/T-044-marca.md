# T-044 — Logotipo y colores · Fase 12.2

Preparada en local. Responsable de implementación, Codex.

## Objetivo y alcance
En Más → Identidad corporativa → Marca, administración puede cambiar o quitar
el logo, elegir colores o paletas y restaurar colores sin eliminar la imagen.
El guardado incluye los cambios pendientes en Datos. Descartar restaura ambos.
Las muestras de presupuesto y albarán son ilustrativas. Sin cambios en los
PDF generados, correos, navegación compartida, iconos instalados ni permisos.

## Implementación y riesgos
- prisma/schema.prisma y 20261219001000_company_brand añaden una tabla
  opcional sin transformar empresas existentes. Aplicar primero la migración
  en el entorno de destino tras revisar el estado de Prisma y verificar que
  DATABASE_URL apunta a la base correcta. Revertir el código dejando la tabla.
- lib/company y components/company validan colores y archivos. Entrada PNG,
  JPEG o WebP hasta 750 KiB y 12 megapíxeles. Sharp 0.35.5, ya presente con
  Next y ahora dependencia directa, genera PNG de hasta 640 × 320 y 320 KiB
  sin metadatos de origen. Se conserva solo la imagen procesada.
- npm no pudo regenerar el lock sin conexión por una dependencia opcional
  de Tailwind. Se ajustaron las entradas existentes sin cambiar versiones.
  npm ls sharp confirma la dependencia. Pendiente instalación limpia en CI.

## Validación y continuidad
Prisma validate y generate correctos. PGlite ejecutó las migraciones en memoria
y verificó unicidad, referencia de empresa, color y límite de bytes.
Pruebas de acción con sesión simulada y Sharp real en tests/company-identity.test.ts.
Chrome aislado con componentes, imagen ficticia y guardado simulado a 320,
390, 768, 1024 y 1280 px en ambas densidades. Probados carga, paleta,
albarán, retirada, restauración y descarte. Pendiente validar persistencia
con dos empresas de prueba en un entorno autorizado y comprobar móvil físico.
Sin despliegue ni cambios en bases persistentes.
