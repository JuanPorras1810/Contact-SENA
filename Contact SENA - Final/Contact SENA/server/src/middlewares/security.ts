import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";

// Métodos HTTP que no modifican datos
const metodosSeguros = new Set(["GET", "HEAD", "OPTIONS"]);

// Aplica cabeceras de seguridad a todas las respuestas
export const cabecerasSeguridad = (_peticion: Request, res: Response, siguiente: NextFunction): void => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  siguiente();
};

// Rechaza cambios provenientes de orígenes no permitidos
export const protectChanges = (req: Request, res: Response, siguiente: NextFunction): void => {
  if (metodosSeguros.has(req.method) || !req.path.startsWith("/api/")) {
    siguiente();
    return;
  }
  // Valida el origen de las peticiones que modifican datos
  const origen = req.headers.origin;
  const permitidos = [env.origenFrontend, `${req.protocol}://${req.get("host")}`].filter(Boolean);
  if (req.headers["sec-fetch-site"] === "cross-site" || (typeof origen === "string" && !permitidos.includes(origen))) {
    res.status(403).json({ error: "Solicitud de origen no permitido" });
    return;
  }
  siguiente();
};
