import { aplicacion } from "./app";
import { verificarBaseDatos, asegurarEsquemaOperativo } from "./config/database";
import { env } from "./config/env";
import { limpiarSesionesAntiguas, validarSesionesInactivas } from "./modules/auth/auth.service";
// Inicia el servidor después de validar la base de datos
const inicio = async () => {
    await verificarBaseDatos();
    await asegurarEsquemaOperativo();
    // Cierra jornadas viejas y da margen a las recientes
    await limpiarSesionesAntiguas();
    // Revisa cada minuto las sesiones que dejaron de enviar actividad
    setInterval(() => {
        void validarSesionesInactivas().catch((error) => {
            console.error("No se pudieron validar las sesiones inactivas:", error);
        });
    }, 60_000);
    aplicacion.listen(env.puerto, () => {
        console.log(`Contact SENA escuchando en http://localhost:${env.puerto}`);
    });
};
// Arranque controlado con salida en caso de error
inicio().catch((error) => {
    console.error("No se pudo inicializar el servidor:", error);
    process.exitCode = 1;
});
//# sourceMappingURL=server.js.map