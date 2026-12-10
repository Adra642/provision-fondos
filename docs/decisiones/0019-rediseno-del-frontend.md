# 0019. Rediseño del frontend

## Contexto

Con la funcionalidad terminada, la interfaz resultaba demasiado simple y las esperas al servidor (el plan gratuito de Render duerme la API) se percibían como lentitud.

## Decisión

- La lógica de componentes y el enrutamiento siguen siendo nativos. Se añaden solo librerías de apoyo: `lucide` (iconos), `motion` (animaciones) y `chart.js` (gráficos). Las dos últimas se descargan aparte, cuando se usan.
- Colores definidos como variables semánticas en `styles.css`, con valores para tema claro y oscuro.
- Navegación en una barra lateral, plegable en pantallas pequeñas.
- El cuadro de mando de la decisión 0016 pasa de Consultas a Inicio, junto con lo pendiente de cada persona. Consultas conserva las tablas y el filtro de fechas.
- Gráficos solo para quien supervisa a otros (Responsable, Control de Gestión, Pagaduría y Administrador), cada uno con su tabla equivalente para lectores de pantalla.
- Los iconos son decorativos: todo control conserva su texto.
- Autorizar, entregar, rechazar, anular y eliminar o rechazar documentos piden confirmación (`<dialog>` nativo).
- Tema oscuro conmutable; por defecto sigue al sistema.

## Consecuencias

- El cuadro de mando de Inicio ya no se filtra por fechas; el filtro sigue aplicándose a las tablas de Consultas.
- No cambian reglas de negocio, API ni permisos.
