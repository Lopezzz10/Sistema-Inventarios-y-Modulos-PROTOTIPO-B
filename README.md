# EQSOFT · Prototipo

Prototipo de sistema de facturación, inventario y administración para comercios. Es una simulación en el navegador: no se conecta al SRI ni a servicios externos.

## Módulos

- **Inicio:** panel general.
- **Ventas:** facturación simulada con IVA 15%, resumen de ventas, caja, proformas, notas de entrega y adicionales.
- **Compras:** facturas de compra, gastos, categorías de gastos y proveedores.
- **Servicio Técnicos:** registro de equipos para reparación o mantenimiento.
- **Tesorería:** cuentas por cobrar y por pagar.
- **Productos y Almacén:** inventario, precios, kardex, devoluciones, series y transportistas. Incluye ajuste masivo de precios.
- **Menú Digital:** configuración y generador de códigos QR de demostración.
- **Auditorías:** registro de revisiones internas.
- **Contabilidad y Producción:** asientos, plan de cuentas, fórmulas y órdenes.
- **Recursos Humanos:** empleados, asistencia, permisos, anticipos y bonos.
- **Reporte ATS:** resumen simulado del anexo transaccional. No se envía al SRI.
- **Reportes Inteligentes:** top de clientes y productos, utilidades estimadas y más.
- **Respaldo:** descarga de datos en JSON.
- **Herramientas, Configuración y Extras:** utilitarios, parámetros, banner y solicitudes de asistencia.

Los módulos que todavía no están habilitados muestran un aviso de próxima fase.

## Requisitos

- [Bun](https://bun.sh) (recomendado) o Node.js 18 o superior.

## Instalación y uso

```bash
bun install
bun run dev        # servidor de desarrollo
bun run build      # compilación de producción
bun run test       # pruebas
bun run lint       # revisión de código
```

## Datos

Los datos se guardan en el `localStorage` del navegador. Cada persona ve sus propios datos y no se comparten entre equipos. Para volver a los datos de demostración, usa **Herramientas › Utilitarios › Restaurar datos**.

## Limitaciones

- No hay facturación electrónica real, firma ni envío al SRI.
- No hay conexión a equipos en Asistencia remota.
- Los módulos no están conectados entre sí. Por ejemplo, una factura no descuenta stock en Almacén ni genera un asiento contable.

## Estructura

- `src/features/eqsoft/`: pantallas, navegación y lógica del prototipo.
- `src/routes/`: rutas de la aplicación.
- `src/hooks/`: hooks compartidos, como el de almacenamiento local.
- `AGENTS.md`: reglas del proyecto para el desarrollo.
