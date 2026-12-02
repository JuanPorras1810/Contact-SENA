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
- [x] Asesores con dos pestañas (Directorio de Agentes y Asignación de Campañas); el botón Nuevo asesor queda arriba de la tabla y la asignación permite elegir agente y campaña.
- [x] Buscador del directorio con autocompletado: muestra sugerencias por documento y nombre al escribir.
- [x] Buscador de asignación con selector de criterio: Código de asignación (por defecto), Agente (documento o nombre) y Campaña (código o nombre); sugerencias por criterio y selección exacta por id. Selector e input alineados en una cápsula responsiva del mismo ancho que el buscador del directorio, con etiqueta accesible oculta visualmente.
- [x] Acciones de edición en las tablas cambiadas a icono de lápiz sin texto, con nombre accesible y tooltip; las acciones de asignación conservan su texto.
- [x] Directorio de Asesores: la acción Asignar se reemplazó por un botón de ojo que abre la ficha del agente, con foto arriba, datos personales/de contacto/ubicación centrados y sin datos de asignación; no duplica nombre/documento y el ojo aparece antes del lápiz.
- [x] Contactos: autocompletado por código o nombre con selección exacta, y botón de ojo que abre la ficha completa con documento, contacto, campaña, ubicación y observaciones.
- [x] Contactos: acciones movidas debajo del encabezado; descarga de plantilla y carga masiva a la izquierda, Nuevo contacto al extremo derecho.
- [x] Tipificaciones: botón Nueva tipificación movido debajo del encabezado y alineado a la derecha, antes de la tarjeta.
- [x] Tipificaciones: columna Código al inicio; tabla a todo el ancho del contenedor con proporciones de columna y Usos/Acciones alineados, sin Eliminar.
- [x] Tipificaciones: buscador con sugerencias por código o nombre, selección exacta y cierre al pulsar fuera o Escape.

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
