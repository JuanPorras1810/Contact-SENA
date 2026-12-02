import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { Rol } from "shared";
import type { DatosAutenticacion } from "../types/express";
export declare const firmarUsuario: (usuario: DatosAutenticacion) => string;
export declare const autenticar: (req: Request, res: Response, siguiente: NextFunction) => void;
export declare const requerirRol: (...roles: Rol[]) => RequestHandler;
export declare const obtenerAutenticacion: (req: Request) => DatosAutenticacion;
export declare const cookieSesion: (token: string) => string;
export declare const limpiarCookieSesion: () => string;
//# sourceMappingURL=auth.d.ts.map