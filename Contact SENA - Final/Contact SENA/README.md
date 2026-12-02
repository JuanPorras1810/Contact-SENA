# Contact SENA

Monorepo con `pnpm workspaces` para la aplicación Contact SENA.

## Estructura

- `client/` - Frontend React + Vite + TypeScript
- `server/` - Backend Express + TypeScript
- `shared/` - Código compartido (tipos/esquemas Zod)

## Requisitos

- **Node.js**: `^20.19.0 || >=22.12.0` (recomendado: Node 24.x)
- **pnpm**: `12.25.1` (definido en `packageManager`)

> El proyecto usa `pnpm`. Evita instalar con `npm` o `yarn` para no desalinear el lockfile.

## Instalación

1. Clona el repositorio y entra a la carpeta del proyecto.
2. Instala dependencias desde la raíz:

   ```bash
   pnpm install
   ```

3. (Opcional) Verifica tipos:

   ```bash
   pnpm typecheck
   ```

## Base de datos

1. Importa el esquema y los datos de prueba en MySQL:

   ```bash
   mysql -u root -p < server/database/contactSena.sql
   ```

2. Copia la plantilla de variables y ajusta tus credenciales:

   ```bash
   Copy-Item server/.env.example server/.env
   ```

Usuarios de prueba incluidos en el script:

| Rol | Documento | Contraseña |
| --- | --- | --- |
| Supervisor | `0001` | `juan123` |
| Supervisor | `0002` | `carlos123` |
| Agente | `0003` | `maria123` |
| Agente | `0004` | `luis123` |

> Las contraseñas de prueba están en texto plano en el script; el servidor las convierte a `scrypt` en el primer inicio de sesión.

## Desarrollo

Levanta client y server en paralelo desde la raíz:

```bash
pnpm dev
```

Servicios por defecto:

- **Client (Vite)**: http://localhost:5173
- **Server (Express)**: http://localhost:3001
- **Healthcheck API**: http://localhost:3001/api/health

El cliente tiene un proxy configurado en `client/vite.config.ts` para redirigir `/api` a `http://localhost:3001`.

## Scripts disponibles (raíz)

- `pnpm dev` - Ejecuta `dev` en todos los paquetes en paralelo.
- `pnpm build` - Ejecuta `build` en todos los paquetes.
- `pnpm typecheck` - Ejecuta `typecheck` en todos los paquetes.

## Scripts por paquete

### `client`

- `pnpm --filter client dev`
- `pnpm --filter client build`
- `pnpm --filter client typecheck`

### `server`

- `pnpm --filter server dev`
- `pnpm --filter server build`
- `pnpm --filter server typecheck`

### `shared`

- `pnpm --filter shared build`
- `pnpm --filter shared typecheck`

## Variables de entorno

El servidor lee estas variables (todas opcionales en desarrollo, salvo la conexión a MySQL):

- `PORT`: puerto del backend (por defecto `3001`).
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`: conexión MySQL (por defecto `localhost`, `3306`, `contactSena`, `root`, vacío).
- `JWT_SECRET`: secreto de firma de la sesión; en producción debe tener al menos 32 caracteres.
- `FRONTEND_ORIGIN`: origen permitido por CORS si el cliente se sirve desde otro dominio.
- `NODE_ENV`: `development` o `production` (activa `Secure` en la cookie y valida el secreto).

El servidor carga automáticamente `server/.env`. También puedes definirlas en la terminal:

```powershell
$env:DB_HOST="localhost"; $env:DB_USER="root"; $env:DB_PASSWORD="tu-clave"; $env:DB_NAME="contactSena"; $env:JWT_SECRET="cambia-este-secreto-de-desarrollo"; pnpm dev
```

## Notas

- `shared` exporta utilidades y esquemas comunes (por ejemplo `appName` y `HealthResponseSchema`) para `client` y `server`.
- Si cambias dependencias, ejecuta `pnpm install` desde la raíz para mantener el workspace sincronizado.
- `pnpm audit --audit-level moderate` puede usarse para revisar vulnerabilidades conocidas.
