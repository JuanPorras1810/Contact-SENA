import cors from "cors";
import express, {} from "express";
import helmet from "helmet";
import { nombreAplicacion, EsquemaRespuestaSalud } from "shared";
import { verificarBaseDatos } from "./config/database";
import { env } from "./config/env";
import { autenticar } from "./middlewares/auth";
import { manejadorErrores, notFound } from "./middlewares/error";
import { protectChanges } from "./middlewares/security";
import { directorioCargasRaiz } from "./middlewares/upload";
import { enrutadorAsesores } from "./modules/advisors/advisors.controller";
import { enrutadorCampanas } from "./modules/campaigns/campaigns.controller";
import { enrutadorCatalogos } from "./modules/catalogs/catalogs.controller";
import { enrutadorClientes } from "./modules/clients/clients.controller";
import { enrutadorHistorial } from "./modules/history/history.controller";
import { enrutadorIndicadores } from "./modules/indicators/indicators.controller";
import { enrutadorInteracciones } from "./modules/interactions/interactions.controller";
import { enrutadorPanel } from "./modules/panel/panel.controller";
import { enrutadorTiempos } from "./modules/times/times.controller";
import { enrutadorTipificaciones } from "./modules/tipifications/tipifications.controller";
import { enrutadorAutenticacion } from "./modules/auth/auth.controller";
import { enrutadorAsignaciones } from "./modules/assignments/assignments.controller";
// Instancia principal de Express
export const aplicacion = express();
// Configuración de proxies y cabeceras de seguridad
aplicacion.set("trust proxy", 1);
aplicacion.use(helmet());
if (env.origenFrontend)
    aplicacion.use(cors({ origin: env.origenFrontend, credentials: true }));
// Evita el cacheo de respuestas de la API
aplicacion.use((req, res, siguiente) => {
    if (req.path.startsWith("/api/"))
        res.setHeader("Cache-Control", "no-store");
    siguiente();
});
// Parseo de cuerpos JSON y formularios
aplicacion.use(express.json({ limit: "1mb" }));
aplicacion.use(express.urlencoded({ extended: false }));
// Protección contra cambios de origen cruzado
aplicacion.use(protectChanges);
// Archivos cargados (PDF de campañas y fotos de perfil) servidos públicamente
aplicacion.use("/uploads", express.static(directorioCargasRaiz));
// Healthcheck con verificación de base de datos
aplicacion.get("/api/health", async (_peticion, res) => {
    await verificarBaseDatos();
    // Construye y valida la respuesta del healthcheck
    const carga = EsquemaRespuestaSalud.parse({ estado: "ok", aplicacion: nombreAplicacion, marcaTiempo: new Date().toISOString() });
    res.json({ ...carga, baseDatos: "connected" });
});
// Montaje de los routers por dominio
aplicacion.use("/api/auth", enrutadorAutenticacion);
aplicacion.use("/api/tiempos", enrutadorTiempos);
aplicacion.use("/api/clientes", enrutadorClientes);
aplicacion.use("/api/campanas", enrutadorCampanas);
aplicacion.use("/api/historial", enrutadorHistorial);
aplicacion.use("/api/indicadores", enrutadorIndicadores);
aplicacion.use("/api/asesores", enrutadorAsesores);
aplicacion.use("/api/panel", enrutadorPanel);
aplicacion.use("/api/panel/asignaciones", enrutadorAsignaciones);
aplicacion.use("/api/catalogos", enrutadorCatalogos);
aplicacion.use("/api/interacciones", enrutadorInteracciones);
aplicacion.use("/api/tipificaciones", enrutadorTipificaciones);
// Manejadores finales de rutas y errores
aplicacion.use(notFound);
aplicacion.use(manejadorErrores);
// Reexporta el middleware de autenticación para pruebas
export { autenticar };
//# sourceMappingURL=app.js.map