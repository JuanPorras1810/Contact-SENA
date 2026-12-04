# PLAN DE MIGRACIÓN — Contact SENA V6 → Monorepo

> Historial vivo. Actualizar casillas y bitácora al terminar cada archivo/módulo.
> Fuente legada: `E:\3235588\1. PROYECTO FINAL\V6\Contact-SENA`

## 1. Inventario del monorepo destino

- [x] `package.json` raíz con scripts `dev`, `build`, `typecheck`, `packageManager`, `engines`.
- [x] `pnpm-workspace.yaml` con `shared`, `client`, `server` y `allowBuilds` (bcrypt, esbuild).
- [x] `client/`: React 19, Vite 8, TypeScript 7, `react-router-dom` 7 y `shared`.
- [x] `client/index.html`, `client/vite.config.ts` (proxy `/api` → `http://localhost:3001`).
- [x] `server/`: Express 5, MySQL2, JWT, Zod, Helmet, CORS, rate-limit, bcrypt.
- [x] `server/tsconfig.json` (`types: node`, `rootDir: src`, `outDir: dist`, `moduleResolution: bundler`).
- [x] `shared/`: paquete Zod consumido por `client` y `server` vía `workspace:*`.
- [x] Skills instaladas: `nodejs-backend-patterns`, `vercel-react-best-practices`, `web-design-guidelines`.
- [x] `README.md` con instalación, base de datos, scripts y variables de entorno.
- [x] `server/database/contactSena.sql` — esquema y datos de prueba heredados.
- [x] `server/.env.example` — plantilla de variables de entorno del servidor.
- [x] `pnpm typecheck` base sin errores.

## 2. Mapa de equivalencias V6 → destino

### 2.1 Backend

| V6 | Destino server | Destino shared |
|---|---|---|
| `server.js` | `src/app.ts`, `src/server.ts` | — |
| `src/config/database.js` | `src/config/database.ts`, `src/config/env.ts` | — |
| `src/middlewares/auth.js` | `src/middlewares/auth.ts` | `schemas/auth.schema.ts` |
| `src/middlewares/csrf.js` | `src/middlewares/security.ts` | — |
| `src/middlewares/rateLimit.js` | `src/middlewares/rateLimit.ts` | — |
| `src/middlewares/campaignUpload.js` | `src/middlewares/upload.ts` | `schemas/campaign.schema.ts` |
| `src/middlewares/clientCsvUpload.js` | `src/middlewares/upload.ts` | `schemas/client.schema.ts` |
| `src/utils/http.js` | `src/middlewares/error.ts` | — |
| `src/utils/dates.js` | `src/utils/dates.ts` | `schemas/common.schema.ts` |
| `src/controllers/authController.js` + `authRoutes.js` | `src/modules/auth/*` | `schemas/auth.schema.ts` |
| `src/controllers/clientController.js` + `clientRoutes.js` | `src/modules/clients/*` | `schemas/client.schema.ts` |
| `src/controllers/campaignController.js` + `campaignRoutes.js` | `src/modules/campaigns/*` | `schemas/campaign.schema.ts` |
| `src/controllers/advisorController.js` + `agentController.js` | `src/modules/advisors/*` | `schemas/advisor.schema.ts` |
| `src/controllers/assignmentController.js` | `src/modules/assignments/*` | `schemas/assignment.schema.ts` |
| `src/controllers/interactionController.js` + `interactionRoutes.js` | `src/modules/interactions/*` | `schemas/interaction.schema.ts` |
| `src/controllers/historyController.js` + `historyRoutes.js` | `src/modules/history/*` | `schemas/history.schema.ts` |
| `src/controllers/indicatorController.js` + `indicatorRoutes.js` | `src/modules/indicators/*` | `schemas/indicator.schema.ts` |
| `src/controllers/timeController.js` + `timeRoutes.js` | `src/modules/times/*` | `schemas/time.schema.ts` |
| `src/controllers/panelController.js` + `panelRoutes.js` | `src/modules/panel/*` | `schemas/panel.schema.ts` |
| `src/controllers/catalogController.js` + `catalogRoutes.js` | `src/modules/catalogs/*` | `schemas/catalog.schema.ts` |
| `src/controllers/tipificationController.js` + `tipificationRoutes.js` | `src/modules/tipifications/*` | `schemas/tipification.schema.ts` |
| `src/models/*Model.js` | `src/modules/<dominio>/<dominio>.service.ts` | `types/*.ts` |
| `database/contactSena.sql` | `server/database/contactSena.sql` | — |
| `.env.example` | `server/.env.example` | — |

### 2.2 Frontend

| V6 | Destino client |
|---|---|
| `public/Index.html` + `js/modules/index.js` | `pages/LoginPage.tsx` |
| `public/js/app.js` (sesión, sidebar, modales, perfil, pausa) | `context/AuthContext.tsx`, `components/layouts/AppLayout.tsx`, `components/layouts/ProfileModal.tsx` |
| `public/js/validaciones.js` | `lib/validation.ts` + `components/ui/FormField.tsx` |
| `public/js/storage.js` | `context/AuthContext.tsx` (sesión por cookie, sin `localStorage`) |
| `public/modulos/supervisor/panelSupervisor.html` + `js/modules/panel.js` | `pages/supervisor/PanelPage.tsx` |
| `public/modulos/supervisor/asesores.html` + `js/modules/asesores.js` | `pages/supervisor/AdvisorsPage.tsx` |
| `public/modulos/supervisor/clientes.html` + `js/modules/clientes.js` | `pages/supervisor/ClientsPage.tsx` |
| `public/modulos/supervisor/campañas.html` + `js/modules/campanas.js` | `pages/supervisor/CampaignsPage.tsx` |
| `public/modulos/supervisor/tipificaciones.html` + `js/modules/tipificaciones.js` | `pages/supervisor/TipificationsPage.tsx` |
| `public/modulos/supervisor/indicadores.html` + `js/modules/indicadores.js` | `pages/supervisor/IndicatorsPage.tsx` |
| `public/modulos/supervisor/tiempoSupervisor.html` + `js/modules/tiempos.js` | `pages/supervisor/TimesPage.tsx` |
| `public/modulos/supervisor/historialSupervisor.html` + `js/modules/historial.js` | `pages/supervisor/HistoryPage.tsx` |
| `public/modulos/agente/contactos.html` + `js/modules/contactos.js` | `pages/agent/ContactsPage.tsx` |
| `public/modulos/agente/tiempoAgente.html` + `js/modules/tiempos.js` | `pages/agent/TimesPage.tsx` |
| `public/modulos/agente/historialAgente.html` + `js/modules/historial.js` | `pages/agent/HistoryPage.tsx` |
| `public/css/style.css` | `src/styles/*.css` (global, layout, components, pages) |
| `public/templates/clientes/*.csv` | `client/public/templates/clientes/*.csv` |

## 3. Tareas por fases

### Fase 1 — Shared / Zod

- [x] `shared/schemas/common.schema.ts`
- [x] `shared/schemas/auth.schema.ts`
- [x] `shared/schemas/catalog.schema.ts`
- [x] `shared/schemas/client.schema.ts`
- [x] `shared/schemas/campaign.schema.ts`
- [x] `shared/schemas/advisor.schema.ts`
- [x] `shared/schemas/assignment.schema.ts`
- [x] `shared/schemas/interaction.schema.ts`
- [x] `shared/schemas/history.schema.ts`
- [x] `shared/schemas/indicator.schema.ts`
- [x] `shared/schemas/time.schema.ts`
- [x] `shared/schemas/panel.schema.ts`
- [x] `shared/schemas/tipification.schema.ts`
- [x] `shared/types/entities.ts`
- [x] `shared/index.ts` (re-export)
- [x] `pnpm --filter shared typecheck`

### Fase 2 — Server / Express

- [x] `server/src/config/env.ts` — carga y valida `PORT`, `JWT_SECRET`, `DB_*`, `FRONTEND_ORIGIN`.
- [x] `server/src/config/database.ts` — pool MySQL2, helpers tipados de consulta/transacción y `ensureOperationalSchema`.
- [x] `server/src/middlewares/error.ts` — `HttpError`, `asyncHandler`, 404 y manejador central de errores.
- [x] `server/src/middlewares/auth.ts` — JWT en cookie `contact_sena_session` (8 h, HttpOnly, SameSite Lax), roles y limpieza de sesión.
- [x] `server/src/middlewares/security.ts` — cabeceras de seguridad y protección de cambios por origen.
- [x] `server/src/middlewares/rateLimit.ts` — límite específico para el inicio de sesión.
- [x] `server/src/middlewares/upload.ts` — PDF de campañas en disco y CSV de clientes en memoria con filtros.
- [x] `server/src/utils/dates.ts` — fechas, horas y duraciones compatibles con MySQL.
- [x] `server/database/contactSena.sql` — esquema y datos de prueba importables en MySQL.
- [x] `server/.env.example` — plantilla de variables de entorno para desarrollo.
- [x] `server/src/modules/auth/*` — login/logout, sesión, perfil, pausa y hash scrypt con actualización transparente.
- [x] `server/src/modules/catalogs/*` — geografía y catálogos operativos.
- [x] `server/src/modules/clients/*` — CRUD, asignados por agente e importación CSV con validación por fila.
- [x] `server/src/modules/campaigns/*` — CRUD multipart, PDF y tipificaciones por campaña.
- [x] `server/src/modules/advisors/*` — CRUD de agentes con contraseña cifrada y campaña asignada.
- [x] `server/src/modules/assignments/*` — asignación/actualización y reequilibrio de clientes pendientes.
- [x] `server/src/modules/interactions/*` — gestión, casos, seguimiento, catálogos y trazabilidad.
- [x] `server/src/modules/history/*` — historial global/por agente y trazabilidad de casos.
- [x] `server/src/modules/indicators/*` — indicadores por rango con resumen y tipificaciones.
- [x] `server/src/modules/times/*` — tiempos de agentes, propios y del supervisor.
- [x] `server/src/modules/panel/*` — métricas, actividad, casos abiertos y trazabilidad.
- [x] `server/src/modules/tipifications/*` — CRUD de tipificaciones y estados de caso.
- [x] `server/src/app.ts` — montaje de todos los routers (incluye `/api/panel/asignaciones`), estáticos y healthcheck.
- [x] `server/src/server.ts` — verificación de base de datos/esquema y arranque del servidor.
- [x] `pnpm --filter server typecheck` — sin errores.

### Fase 3 — Client / React SPA

- [x] `client/src/vite-env.d.ts` — tipos de Vite.
- [x] `client/src/lib/api.ts` — cliente `fetch` con credenciales, query params y normalización de errores.
- [x] `client/src/lib/validation.ts` — validación con esquemas compartidos y mensajes legibles.
- [x] `client/src/lib/format.ts` — fechas, duraciones, estados e iniciales.
- [x] `client/src/context/AuthContext.tsx` — sesión, perfil, pausa y ruta inicial por rol.
- [x] `client/src/components/ui/*` — Icon, Button, Card, Badge, Modal, DataTable, FormField, Spinner, EmptyState y PageHeader.
- [x] `client/src/components/layouts/AppLayout.tsx` — marco con topbar, pausa, perfil y cierre de sesión.
- [x] `client/src/components/layouts/Sidebar.tsx` — navegación por rol y comportamiento móvil.
- [x] `client/src/components/layouts/ProfileModal.tsx` — consulta y edición del perfil con geografía.
- [x] `client/src/pages/LoginPage.tsx` — selección de rol y credenciales.
- [x] `client/src/pages/supervisor/PanelPage.tsx` — métricas, actividad, casos y trazabilidad.
- [x] `client/src/pages/supervisor/AdvisorsPage.tsx` — CRUD de asesores y asignación de campaña.
- [x] `client/src/pages/supervisor/ClientsPage.tsx` — CRUD de contactos e importación CSV con plantilla.
- [x] `client/src/pages/supervisor/CampaignsPage.tsx` — CRUD, PDF y revisión de tipificaciones.
- [x] `client/src/pages/supervisor/TipificationsPage.tsx` — CRUD y estado asociado.
- [x] `client/src/pages/supervisor/IndicatorsPage.tsx` — rango de fechas, resumen y detalle por agente.
- [x] `client/src/pages/supervisor/TimesPage.tsx` — tiempos de agentes y jornada propia.
- [x] `client/src/pages/supervisor/HistoryPage.tsx` — gestiones, casos y trazabilidad global.
- [x] `client/src/pages/agent/ContactsPage.tsx` — asignados, casos, gestiones del día, seguimiento, trazabilidad, avisos de rellamada, protocolo PDF y simulador de llamada con cronómetro.
- [x] `client/src/pages/agent/TimesPage.tsx` — jornadas propias.
- [x] `client/src/pages/agent/HistoryPage.tsx` — gestiones y casos propios.
- [x] `client/src/App.tsx` — rutas `/supervisor/*` y `/agente/*` protegidas por rol.
- [x] `client/src/main.tsx` — `BrowserRouter`, `AuthProvider` y hojas de estilo unificadas.
- [x] `client/src/styles/*.css` — tokens, layout, componentes y páginas sin estilos en línea ni `!important`.
- [x] `client/public/templates/clientes/*.csv` — plantilla y archivo de prueba.
- [x] `pnpm --filter client typecheck` — sin errores.

### Fase 4 — Verificación

- [x] `pnpm typecheck` (raíz, 3 paquetes) — 0 errores.
- [x] `pnpm build` (raíz, 3 paquetes) — 0 errores; SPA de 164 módulos, CSS de 17.58 kB y JS de 431.41 kB.
- [x] Revisión de accesibilidad/UI con `web-design-guidelines` — etiquetas asociadas, roles/aria en tablas, modales y tabs, foco visible, contraste y diseño adaptable.
- [x] Revisión de performance React con `vercel-react-best-practices` — carga por página, memoización de filtros, polling limpio, componentes reutilizables y sin estado duplicado.
- [x] Revisión backend con `nodejs-backend-patterns` — routers por dominio, servicios separados, validación Zod compartida, errores centralizados, scrypt y cookie HttpOnly.
- [x] Bitácora final y pendientes — ver sección 4.

### Fase 5 — Renombrado integral a español

- [x] Identificadores propios (variables, funciones, estados, props, tipos y esquemas) traducidos al español en `shared`, `server` y `client`.
- [x] Archivos de páginas, componentes, layouts, contexto y utilidades del cliente renombrados al español; `main.tsx` se conserva como entrada.
- [x] Nombres de carpetas, archivos del servidor y de `shared`, rutas HTTP, tablas/columnas SQL, variables de entorno y claves de iconos conservados en inglés.
- [x] Clases CSS, atributos HTML/JSX intrínsecos, `aria-*`, APIs de librerías y palabras reservadas sin alterar.
- [x] Alias SQL y contratos JSON internos unificados en español entre `shared`, `server` y `client`.
- [x] Sin `ñ` ni tildes en identificadores (`campana`, `contrasena`, `tipificacion`); tildes solo en texto visible.
- [x] `pnpm typecheck` (raíz, 3 paquetes) — 0 errores tras el renombrado.
- [x] `pnpm build` (raíz, 3 paquetes) — 0 errores tras el renombrado.

### Fase 6 — Restauración visual del diseño V6

- [x] Paleta original extraída de `public/css/style.css`: azul `#1e69ff`, verde `#00cc66`, fondos `#f3f5f9`, texto `#121c2c` y barra lateral `#050914`.
- [x] Tipografía `Poppins` restaurada con pesos 400, 500, 600, 700 y 800.
- [x] Barra lateral reconstruida con marca, icono con borde azul, título de módulos, enlaces activos azules y bloque de usuario al pie.
- [x] Menús de supervisor y agente reordenados y rotulados como en V6 (`Registro de Tiempos`, `Historial Gestiones`).
- [x] Pausa y cierre de sesión trasladados al bloque inferior de la barra lateral; barra superior reservada para móviles.
- [x] Encabezados de módulo restaurados como banda blanca con borde inferior, título de 26 px y descripción de 14 px.
- [x] Tarjetas, tablas, botones, campos, pestañas, modales y avisos reestilizados con bordes `#e2e8f0`, radios de 12 px y sombras originales.
- [x] Login conservado sin cambios de estructura; solo se aplicó la paleta oscura original (fondo `#0d1424`, panel `#162031`, azul `#1e90ff`, verde `#00cc66`).
- [x] Sin estilos en línea ni `!important`; cada bloque CSS nuevo lleva su comentario de una línea.
- [x] `pnpm build` — 0 errores; CSS final de 26.36 kB y JS de 437.52 kB.
- [x] Menú de usuario como desplegable: la fila del usuario abre un panel con Actualizar Datos, Pausar/Reanudar Sesión y Cerrar Sesión; se cierra con Escape o clic fuera.
- [x] Panel supervisor rediseñado: tarjetas seleccionables (agentes/casos/actividades), una sola tabla visible, botón verde de Descargar Reporte Ejecutivo y sin botón Actualizar.
- [x] Panel supervisor › Control de Agentes: columna única de asesor con avatar/foto, nombre y documento; hora de ingreso con tiempo en turno, estado con punto pulsante, contador en vivo del tiempo en estado y acción de ojo para ver el historial de sesiones del día. Incluye búsqueda por nombre/documento y píldoras de filtro por estado con contadores; los nombres largos se truncan con elipsis.
- [x] Identidad de agente unificada en todas las tablas (panel, casos, actividades, trazabilidad, tiempos, historial, indicadores, asesores y asignaciones): avatar/foto circular, nombre y documento; al pulsar la foto se abre en grande sobre un fondo oscuro.
- [x] Actualizar Datos: el botón del pie ahora dice “Guardar”, y la sección de foto muestra el formato permitido (JPG, PNG o WEBP, máx. 2 MB) con botones “Cambiar foto” y “Quitar”, este último con icono de papelera y estilo rojo oscuro.
- [x] Historial de gestiones: el criterio de búsqueda “Código” quedó primero y seleccionado por defecto, tanto para supervisor como para agente, seguido de Agente/Contacto/Campaña según el rol.
- [x] Ficha “Ver más” de Asesores: información organizada en dos columnas (Contacto e identificación en azul y Ubicación en verde), cada dato con icono circular, etiqueta gris y valor en negrita; los dos teléfonos usan el mismo icono.
- [x] Campañas: asignación de tipificaciones con dos columnas (Disponibles y Asignadas), arrastre entre zonas y botones +/×; las campañas nuevas inician con las cuatro tipificaciones predeterminadas (Contacto efectivo, Volver a llamar, Buzón de mensajes y Número equivocado).
- [x] Campañas: el PDF se selecciona con una zona de carga estilizada (arrastrar o hacer clic), en lugar del botón nativo del navegador; muestra el nombre del archivo, permite reemplazarlo y valida que sea PDF.
- [x] Ficha “Ver más” de Contactos: misma estructura que la de Asesores, con “Identificación y contacto” en azul y “Ubicación” en verde, iconos circulares y una franja de Observaciones a todo el ancho; ambos teléfonos comparten el icono.
- [x] Registro de tiempos: el tiempo de pausas incluye la pausa activa en curso (se actualiza cada 15 s) y al reanudar se suma al acumulado de la jornada, para supervisor y agente.
- [x] Sesiones abandonadas: heartbeat cada 60 s y validador automático cada minuto que cierra las jornadas sin actividad durante 5 minutos; al arrancar se cierran las sesiones de más de 8 horas. No se modificó el esquema de la base de datos.
- [x] Validaciones de formularios: mensajes en español por campo, teléfonos de 10 dígitos numéricos con filtro de entrada, longitudes máximas según la base, campos obligatorios, correo válido y documentos sin espacios; también se valida el teléfono en la carga masiva CSV.
- [x] Asesores con dos pestañas (Directorio de Agentes y Asignación de Campañas); el botón Nuevo asesor queda arriba de la tabla y la asignación permite elegir agente y campaña.
- [x] Buscador del directorio con autocompletado: muestra sugerencias por documento y nombre al escribir.
- [x] Buscador de asignación con selector de criterio: Código de asignación (por defecto), Agente (documento o nombre) y Campaña (código o nombre); sugerencias por criterio y selección exacta por id. Selector e input alineados en una cápsula responsiva del mismo ancho que el buscador del directorio, con etiqueta accesible oculta visualmente.
- [x] Acciones de edición en las tablas cambiadas a icono de lápiz sin texto, con nombre accesible y tooltip; las acciones de asignación conservan su texto.
- [x] Directorio de Asesores: la acción Asignar se reemplazó por un botón de ojo que abre la ficha del agente, con foto arriba, datos personales/de contacto/ubicación centrados y sin datos de asignación; no duplica nombre/documento y el ojo aparece antes del lápiz.
- [x] Asignación de Campañas: solo se listan agentes con campaña asignada; las sugerencias del buscador también excluyen a los agentes sin asignar.
- [x] Contactos: autocompletado por código o nombre con selección exacta, y botón de ojo que abre la ficha completa con documento, contacto, campaña, ubicación y observaciones.
- [x] Tabla de Contactos organizada en el orden Código, Contacto (nombre y teléfonos, sin correo), Campaña, Dirección y Acciones.
- [x] Tabla de Asesores muestra foto/nombre con documento debajo y separa Teléfono (principal/alternativo) y Gmail en columnas contiguas; la vista Directorio omite la campaña, ajusta nombres largos y fija el tamaño de los avatares circulares.
- [x] Contactos: acciones movidas debajo del encabezado; descarga de plantilla y carga masiva a la izquierda, Nuevo contacto al extremo derecho.
- [x] Tipificaciones: botón Nueva tipificación movido debajo del encabezado y alineado a la derecha, antes de la tarjeta.
- [x] Tipificaciones: columna Código al inicio y registros ordenados por llave primaria descendente; tabla a todo el ancho del contenedor con proporciones de columna y Usos/Acciones alineados, sin Eliminar.
- [x] Tipificaciones: buscador con sugerencias por código o nombre, selección exacta y cierre al pulsar fuera o Escape.
- [x] Campañas: reemplazada la tabla por tarjetas de vigencia, progreso, tipificaciones y PDF; Nueva campaña queda fuera y alineada a la derecha, el contador queda dentro del panel al extremo derecho del buscador.
- [x] Indicadores: tarjetas de resumen arriba; tabla por fecha/agente debajo, filtrable por rango y agente, con columnas de llamadas, adherencia, conexión, TMO y acción de detalle. La ficha Ver más usa encabezados azules, tiempos en tarjetas azules claras y tipificaciones con estado y barra de progreso, conservando la tipografía y tamaños.
- [x] Registro de tiempos: pestañas fuera del panel; filtros y tabla comparten un único contenedor, sin Consultar y con fechas aplicadas automáticamente.
- [x] Campañas, Indicadores y Registro de tiempos: se eliminaron los títulos internos repetidos de sus listas/tablas y se conservaron los contadores junto a los filtros.
- [x] Indicadores y Registro de tiempos: el contador de registros/resultados se bajó a su propia fila debajo de los filtros, con separación antes de la tabla.
- [x] Historial de Gestiones: pestañas de Contactos/Casos arriba, cápsula de búsqueda con selector de criterio (Agente/Contacto/Código/Campaña) y tabla en un único contenedor como Registro de tiempos.
- [x] Registro de tiempos e Historial del agente: se aplicó el mismo diseño del supervisor (contenedor único, fechas automáticas, contador antes de la tabla, pestañas y búsqueda por criterio) pero limitado siempre a la información del usuario autenticado, sin filtro ni columna de agente.
- [x] Pausa de sesión: superposición a pantalla completa con reloj en vivo y botón Reanudar; se activa al pulsar Pausa o tras cinco minutos de inactividad.
- [x] Carga masiva de contactos: modal con zona de carga (clic o arrastrar), ficha del archivo con nombre/peso y opción de quitarlo, e Importar deshabilitado hasta elegir un CSV; la descarga de la plantilla permanece como acción de la barra de Contactos.
- [x] Plantilla de contactos: la descarga ahora genera un archivo Excel (.xls) con encabezados formateados y una fila de ejemplo, en lugar del CSV plano.
- [x] Actualizar Datos: modal azul oscuro con foto por URL o archivo local (subida con endpoint propio). La foto se muestra en un círculo con el encuadre guardado y un botón para agregarla o cambiarla; al pulsarlo se abre una pantalla de ajuste con máscara circular, cuadrícula, arrastre y puntos para acercar o alejar. Se confirma o cancela el ajuste y el encuadre se guarda en `fotoPosicion`, aplicándose también al avatar de la barra lateral.
- [x] Actualizar Datos: se agregaron los selectores de Departamento y Municipio (encadenados con Barrio) y se conservaron nombre, correo, dirección, teléfono principal y alternativo.

## 4. Bitácora de ejecución

- Análisis V6 completado: Express 4 + MySQL2 + JWT cookie, 11 vistas HTML, 10 módulos JS, CSS único de 239 KB.
- Dominios detectados: auth/perfil/pausa, geografía/catálogos, clientes/CSV, campañas/PDF, asesores/asignaciones, interacciones/casos/seguimiento, historial/trazabilidad, indicadores, tiempos, panel, tipificaciones.
- Reglas de migración: SPA React 19 + react-router-dom, sin HTML por módulo ni DOM directo; CSS unificado sin inline ni `!important`; comentario de una línea por bloque lógico.
- Fase 1 cerrada: 13 esquemas Zod, entidades compartidas y reexport único; `shared` expone TypeScript fuente para evitar builds previos.
- Fase 2 cerrada: backend portado por dominio con servicios, controladores y middleware; contraseñas de agentes migradas de texto plano a scrypt; asignaciones montadas en `/api/panel/asignaciones`; `server` typecheck en 0.
- Fase 3 cerrada: SPA con login, layouts por rol, 11 páginas, componentes reutilizables y 4 hojas CSS con tokens; plantillas CSV copiadas a `client/public`.
- Ajustes de integración: `AdvisorRow.phoneAlt` añadido al tipo y a la consulta SQL; botones con `type="button"` por defecto; iconos SVG en buscadores; filtros de listas grandes memoizados.
- Fase 4 cerrada: `pnpm typecheck` y `pnpm build` pasan con 0 errores en `shared`, `client` y `server`; revisión contra las tres skills sin bloqueos.
- Documentación: `README.md` actualizado con variables `DB_*`, `JWT_SECRET`, `FRONTEND_ORIGIN` y `NODE_ENV`.
- Auditoría final contra V6: paridad de 43 endpoints, 18 tablas y 11 páginas; se recuperaron del legado los avisos de casos listos para rellamar, el enlace al protocolo PDF de la campaña y el simulador de llamada con selección de línea y cronómetro.
- Verificación en vivo: MySQL 8 en `localhost:3306` con `contactSena.sql` importado, healthcheck `200`, login de supervisor y agente, y respuestas `200` en panel, clientes, catálogos, asesores, campañas, tipificaciones, indicadores, tiempos e historial.
- Limpieza: dependencias `socket.io`/`socket.io-client` retiradas por no tener uso en V6 ni en el destino; eliminados `server/dist/middleware` obsoletos, placeholders sobrantes y `server/src/sockets`.
- Pendientes/observaciones: no hay repositorio git inicializado; la aplicación requiere MySQL con el esquema legado y `JWT_SECRET` configurado para arrancar el servidor.
- Renombrado a español: se transformaron 83 archivos y se renombraron 28 archivos del cliente con un escáner consciente de tokens/JSX; se conservaron clases CSS, cadenas, rutas, SQL, variables de entorno y claves de iconos.
- Correcciones de integración del renombrado: opciones de `mysql2` (`host`, `port`, `database`, `user`, `password`), `getConnection`/`release`, `Object.assign`, `cors.origin`, `rateLimit`/`message`, `req.headers.origin`, `error.message`, `event.key` y `File.name` restaurados a sus APIs originales.
- Ajustes de contrato: `EsquemaValidacion` mantiene `data`/`message` de Zod, el botón usa el atributo `form` y las insignias usan `key` de React; validaciones y alias SQL quedaron en español.
- Verificación final en vivo: servidor en `http://localhost:3001` con MySQL 8 conectado; healthcheck `200`, login de supervisor (`0001`) y agente (`0003`), y respuestas `200` en panel, clientes, catálogos, asesores, campañas, tipificaciones, indicadores, historial, catálogos de interacción, tiempos y pausa.
- Limpieza: scripts temporales de inventario/renombrado y copias de respaldo retirados del árbol del proyecto; el plan queda como registro del proceso.
- Restauración visual V6: se reescribieron `global.css`, `layout.css`, `components.css` y `pages.css` con la paleta, tipografía, espaciados y bordes del CSS legado; el login mantuvo su estructura y solo recibió la paleta original.
- Barra lateral: marca con escudo azul, sección `MÓDULOS OPERATIVOS`, enlaces con icono y estado activo azul, y bloque inferior con usuario, pausa y cierre de sesión.
- Cabeceras y contenido: banda blanca con título de 26 px, tablas centradas, tarjetas de 12 px de radio y modales de 16 px con fondo difuminado.
- Verificación final: `pnpm build` en la raíz compila `shared`, `client` y `server` sin errores.
- Asesores: buscador de asignación con selector de criterio (Código de asignación por defecto, Agente por documento o nombre, Campaña por código o nombre); sugerencias filtradas por criterio y selección exacta por id al hacer clic, igual que en V6. Selector e input alineados en una cápsula responsiva y etiquetada accesiblemente. Mensaje de tabla vacía centrado.
- Conexión MySQL local: recuperación de clave pública habilitada solo en desarrollo y sobre loopback (`localhost`, `127.0.0.1`, `::1`); producción y hosts remotos permanecen bloqueados.
- Actualizar Datos: la foto dejó de mostrarse siempre en modo edición; ahora hay una vista previa circular con acciones Agregar/Cambiar/Quitar y una pantalla de ajuste superpuesta con máscara circular, cuadrícula y Confirmar/Cancelar. Se completaron los datos de ubicación con Departamento y Municipio encadenados al Barrio.
- Corrección del modal de perfil: se restauró el cierre real respetando `abierto` (antes el modal quedaba visible tras iniciar sesión), el selector URL/Archivo local se movió al inicio de la pantalla de ajuste y el cuerpo ahora desplaza su contenido con el pie siempre visible, para que la selección de la foto funcione en pantallas bajas.
- Actualización inmediata de la foto: al cambiar la imagen, el avatar de la barra lateral quedaba invisible hasta recargar o volver a iniciar sesión porque la medida natural se reiniciaba después del evento `load` cuando la imagen ya estaba en caché. Ahora los componentes de avatar y editor comprueban si la imagen ya está cargada (`complete`/`naturalWidth`) al cambiar de `src`, por lo que el nuevo encuadre se ve al instante tras guardar.
- Agente: Registro de tiempos e Historial de Gestiones alineados con el diseño del supervisor; el rango de fechas se aplica automáticamente, el contador queda antes de la tabla y el historial usa pestañas Contactos/Casos con cápsula de búsqueda por Contacto, Código o Campaña. Ambos consumen los endpoints del agente validados por sesión, por lo que solo muestran los registros del usuario actual.
- Carga masiva: el modal ahora solo permite elegir el archivo CSV desde el equipo, con una zona de carga que resalta al arrastrar, ficha del archivo con nombre y peso, botón para quitarlo e Importar deshabilitado hasta que haya un archivo válido. La descarga de la plantilla Excel sigue disponible en la barra superior de Contactos.
- Filtros de fechas: se limitó su ancho a 220 px en Registro de tiempos e Historial (agente y supervisor) para que no se estiren en pantallas anchas; en móvil vuelven a ocupar el ancho disponible.
- Panel supervisor › Control de Agentes: el endpoint del panel ahora devuelve todos los asesores con foto, inicio de turno, pausa acumulada, pausa activa y estado calculado (En línea, En pausa, Desconectado). Se agregó la columna unificada de asesor, hora de ingreso con tiempo en turno, punto pulsante de estado, contador en vivo del tiempo en estado, búsqueda por nombre/documento, píldoras de filtro con contadores y un modal con las sesiones del día. Los nombres largos se truncan con elipsis; el nuevo endpoint `/api/panel/agentes/:id/sesiones` está protegido para supervisores. Se quitó el contador duplicado sobre la tabla y los agentes sin turno muestran “Sin turno” en vez de un guion. La columna Hora de ingreso dejó de mostrar el tiempo en turno porque ya está en Tiempo en estado.
- Registro de tiempos: las jornadas abiertas muestran “En sesión” resaltado en verde, con el mismo estilo de la versión anterior.
- Identidad de agente reutilizable: se creó el componente `IdentidadAgente` con avatar/foto, nombre y documento, y foto ampliable. Al pulsar la foto se abre un visor oscuro sin caja, con la imagen recortada en círculo y cierre por botón o Escape. El botón de cierre queda arriba a la derecha, separado del círculo y sin superponerse a la foto; el icono de la X está centrado en el botón. Se aplicó en panel (agentes, casos, actividades y trazabilidad), tiempos, historial (gestiones, casos y trazabilidad), indicadores, asesores y asignaciones, además de la trazabilidad del agente. Los endpoints ahora incluyen la foto del agente y el documento donde faltaban.
- Ficha “Ver más” de Asesores: se reorganizó en dos secciones con iconos circulares, “Contacto e identificación” en azul y “Ubicación” en verde, manteniendo la tipografía del sistema. Los dos teléfonos comparten el mismo icono y se agregaron iconos de correo, documento, ubicación, casa, edificio y mapa.
- Campañas: la selección de tipificaciones pasó de casillas a una asignación tipo tablero con columnas de Disponibles y Asignadas, arrastre entre zonas, botones +/×, contadores y resumen de seleccionadas. Una campaña nueva arranca con las cuatro tipificaciones predeterminadas de V6.
- Campañas: el PDF usa una zona de carga con icono y acción “Seleccionar archivo”, admite arrastrar y soltar, muestra el nombre del archivo elegido y rechaza los que no sean PDF.
- Ficha “Ver más” de Contactos: se aplicó la misma estructura de la ficha de Asesores, con encabezado de nombre/código/campaña, secciones de identificación y ubicación con iconos, y observaciones a todo el ancho. Los dos teléfonos usan el mismo icono.
- Pausas en tiempos: el servicio de tiempos ahora suma la pausa activa en memoria al tiempo acumulado, por lo que la columna “Tiempo de pausas” deja de quedarse en cero mientras el agente está pausado. Las páginas de tiempos se refrescan en silencio cada 15 segundos para mantener el contador al día.
- Sesiones abandonadas: se agregó `POST /api/auth/heartbeat` y un mapa de última actividad en memoria (sin columnas nuevas). Un validador cada minuto cierra las jornadas de agente o supervisor con más de 5 minutos sin actividad, usando la última señal como hora de cierre y calculando total/pausas. Al iniciar el servidor se cierran las sesiones de más de 8 horas y se da margen a las recientes; se limpió la sesión vieja del supervisor 0002.
- Validaciones: `textoRequerido`, `textoOpcional`, fechas, IDs, correo y contraseñas ahora devuelven mensajes en español; los teléfonos exigen exactamente 10 dígitos numéricos. `validar` devuelve errores por campo y los formularios los muestran debajo de cada input, sin duplicar la lista. Los teléfonos y documentos filtran la entrada, respetan la longitud de la base y la carga CSV valida los teléfonos.
