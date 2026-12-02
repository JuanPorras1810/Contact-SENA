import jwt from "jsonwebtoken";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { Rol } from "shared";
import { obtenerSecretoJwt } from "../config/env";
import type { DatosAutenticacion } from "../types/express";
import { ErrorHttp } from "./error";

// Extrae una cookie del encabezado HTTP
const leerCookie = (encabezado: string | undefined, nombre: string): string | null => {
  if (!encabezado) return null;
  // Busca la cookie solicitada en el encabezado
  const encontrado = encabezado.split(";").map((parte) => parte.trim()).find((parte) => parte.startsWith(`${nombre}=`));
  return encontrado ? decodeURIComponent(encontrado.slice(nombre.length + 1)) : null;
};

// Firma un token de sesión para el usuario
export const firmarUsuario = (usuario: DatosAutenticacion): string =>
  jwt.sign({ id: usuario.id, rol: usuario.rol }, obtenerSecretoJwt(), { expiresIn: "8h" });

// Middleware que exige una sesión válida
export const autenticar = (req: Request, res: Response, siguiente: NextFunction): void => {
  const encabezado = req.headers.authorization ?? "";
  const token = encabezado.startsWith("Bearer ") ? encabezado.slice(7) : leerCookie(req.headers.cookie, "contact_sena_session");
  if (!token) {
    res.status(401).json({ error: "Token de sesión requerido" });
    return;
  }
  try {
    const carga = jwt.verify(token, obtenerSecretoJwt());
    if (typeof carga === "string") throw new Error("Token inválido");
    req.autenticacion = { id: String(carga.id), rol: carga.rol as Rol };
    siguiente();
  } catch {
    res.status(401).json({ error: "Sesión inválida o expirada" });
  }
};

// Middleware que restringe el acceso por rol
export const requerirRol = (...roles: Rol[]): RequestHandler => (req, res, siguiente) => {
  if (req.autenticacion && roles.includes(req.autenticacion.rol)) {
    siguiente();
    return;
  }
  res.status(403).json({ error: "No tienes permisos para este módulo" });
};

// Devuelve el usuario autenticado o lanza error 401
export const obtenerAutenticacion = (req: Request): DatosAutenticacion => {
  if (!req.autenticacion) throw new ErrorHttp(401, "Sesión requerida");
  return req.autenticacion;
};

// Genera la cookie HttpOnly de sesión
export const cookieSesion = (token: string): string =>
  `contact_sena_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=28800${
    process.env.NODE_ENV === "production" ? "; Secure" : ""
  }`;

// Genera la cookie para cerrar la sesión
export const limpiarCookieSesion = (): string =>
  "contact_sena_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0";
