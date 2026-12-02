import { rateLimit } from "express-rate-limit";
// Limita los intentos de inicio de sesión por IP
export const limitadorInicioSesion = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo." },
});
//# sourceMappingURL=rateLimit.js.map