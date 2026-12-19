# T-050 — Panel comercial · Fase 13.1

## Objetivo y alcance
Reunir los seguimientos y el importe pendiente de respuesta en Clientes →
Panel comercial para administración y encargados. Implementado en local.
Acciones de llamada, programación y apertura de fichas y presupuestos.
Las oportunidades económicas se estiman con los presupuestos enviados
vigentes con IVA. No representan facturación ni cobros.

## Implementación
La página /clientes/comercial usa la empresa de la sesión, la consulta de
presupuestos enviados y el resumen económico de Presupuestos. Se separan
los envíos que ya han vencido y los potenciales sin fecha de seguimiento.
La cartera y el panel cuentan los seguimientos por día de Madrid. Las fechas
guardadas no se modifican. Sin cambios de permisos, datos ni dependencias.

## Validación y publicación
- 384 pruebas en 53 archivos, lint y compilación correctos. Pruebas con
  consultas y sesión simuladas, cambios de hora, IVA, cartera vacía y enlaces.
- Vista aislada en Chrome con datos ficticios a 1160, 390 y 320 px, este
  último en modo obra. Pendiente verificar con sesión real y móvil instalado.
- Despliegue recomendado desde 12.7 sin migración. Comprobar el total frente
  a Presupuestos → Enviado y programar un seguimiento de prueba en una cuenta
  de ensayo. Reversión por archivos. Siguiente propuesta, embudo de ventas.
