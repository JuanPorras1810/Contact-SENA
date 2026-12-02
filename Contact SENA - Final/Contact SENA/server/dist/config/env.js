import "dotenv/config";
// Configuración central del servidor y la base de datos
export const env = {
    puerto: Number(process.env.PORT) || 3001,
    entornoEjecucion: process.env.NODE_ENV ?? "development",
    origenFrontend: process.env.FRONTEND_ORIGIN ?? "",
    db: {
        servidor: process.env.DB_HOST ?? "localhost",
        puerto: Number(process.env.DB_PORT) || 3306,
        baseDatos: process.env.DB_NAME ?? "contactSena",
        usuario: process.env.DB_USER ?? "root",
        contrasena: process.env.DB_PASSWORD ?? "",
    },
};
// Devuelve el secreto JWT validando su fortaleza en producción
export const obtenerSecretoJwt = () => {
    const secreto = process.env.JWT_SECRET ?? "contact-sena-dev-secret-change-me-32";
    if (env.entornoEjecucion === "production" && secreto.length < 32) {
        throw new Error("JWT_SECRET debe tener al menos 32 caracteres en producción");
    }
    return secreto;
};
//# sourceMappingURL=env.js.map