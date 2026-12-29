# T-058 — Contacto de la beta e inventario de seguridad

29 de diciembre de 2026 · Prioridad alta · Revisión local

## Contacto

La cabecera y el pie de la portada llevan a un bloque de contacto en
`app/page.tsx`. La dirección pública confirmada se puede copiar. El botón
abre el gestor de correo con el asunto de la beta. El visitante debe enviar
el mensaje. SignaJob no recibe formularios ni guarda consultas.

Chrome local, anchos de 320, 390, 768, 1024 y 1440 px. Se comprobó el salto
desde la cabecera, la visibilidad del botón, el destinatario, el asunto y
la ausencia de desbordamiento horizontal. No se abrió el gestor de correo
ni se comprobó la recepción. No requiere migración.

Compilación correcta y 432 pruebas superadas en 63 archivos. ESLint señaló
tres scripts temporales de las capturas del README. Se conservaron como
texto en la carpeta local ignorada y la segunda ejecución terminó sin errores.

## Fase 15.1 · Inventario defensivo

Revisión de la implementación local y de pruebas existentes. Como referencia
para ordenar las comprobaciones posteriores se usa [OWASP ASVS](https://asvs.owasp.org/).
Quedan fuera de esta entrega la validación del entorno desplegado y la
certificación de controles. No se han modificado permisos, datos ni servicios.

### Áreas y evidencias

Se han contado 23 módulos de rutas de API. Partes reúne 10, avisos 3,
obras 2, presupuestos 2 y tareas programadas 2. Adjuntos, empresa, jornada
y salud del servicio tienen uno cada uno. También hay acciones de servidor
y páginas privadas que deben entrar en las revisiones por perfil.

| Área | Evidencia local | Próxima comprobación |
| --- | --- | --- |
| Acceso | `lib/auth` usa scrypt con sal, sesiones con caducidad absoluta e inactividad y comprobación de cuenta activa. La cookie usa HttpOnly, SameSite Lax y Secure en producción. Hay pruebas de contraseña, recuperación y límites locales. | Validar revocación al cambiar de rol, contraseña o estado y coherencia de límites entre instancias. |
| Empresa y roles | `lib/auth/guards.ts` y `lib/domain/tenant.ts` centralizan comprobaciones. Hay pruebas de aislamiento en costes, ubicación y CRM. | Contrastar lectura, escritura y descarga por perfil con dos empresas de prueba. Los ensayos de funciones auxiliares por sí solos no cubren todas las rutas. |
| Archivos y documentos | `lib/attachments/service.ts` controla tipos declarados, tamaño y acceso al parte. Las pruebas de PDF y correo usan datos simulados. | Revisar validación del contenido, integridad al cerrar, precios calculados y acceso a firmas y descargas. |
| PWA y dispositivos | `lib/offline` separa operaciones por cuenta. Las pruebas cubren cambios de sesión, reintentos y caducidad. | Probar cierre de sesión, cambio de usuario sin red, pérdida de dispositivo, cachés y notificaciones. |
| Ubicación | Se separan referencia, propuesta, resultado de comprobación y fichaje. Hay pruebas de control de acceso y conservación en memoria. | Revisar por separado los plazos, propuestas pendientes, acceso de oficina y datos de Jornada. |
| Integraciones | PostgreSQL, correo, push, mapas y tareas programadas. El único fichero .env registrado en el índice actual es la plantilla. | Revisar historial de secretos por procedimiento privado, configuración desplegada, HTTPS, cabeceras, CORS, CSRF, entradas, dependencias, registros y depuración. |
| Continuidad | No se ha operado sobre Neon ni Vercel. | Validar copias con una restauración aislada, responsables de incidentes y procedimiento de baja. |

### Prioridad para 15.2

El límite de intentos en `lib/auth/rate-limit.ts` está en la memoria de cada
proceso. Lo usan acceso, recuperación y códigos de beta. Los ensayos comprueban
el límite dentro de un proceso. Para varias instancias conviene compartir el
contador y probar concurrencia, expiración y recuperación del acceso legítimo.
Es una limitación del diseño documentada en el código. No se ha observado
tráfico de producción ni comprobado si hay otras protecciones en el proveedor.
La implementación requiere aprobación previa por afectar a autenticación.
