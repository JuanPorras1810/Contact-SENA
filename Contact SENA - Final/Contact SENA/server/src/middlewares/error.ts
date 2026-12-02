import type { NextFunction, Request, RequestHandler, Response } from "express";

// Error HTTP con código de estado
export class ErrorHttp extends Error {
  public readonly estado: number;

  constructor(estado: number, mensaje: string) {
    super(mensaje);
    this.estado = estado;
  }
}

// Envuelve controladores asíncronos y delega errores a Express
export const manejadorAsincrono = (
  manejador: (req: Request, res: Response, siguiente: NextFunction) => Promise<unknown>,
): RequestHandler => (req, res, siguiente) => {
  Promise.resolve(manejador(req, res, siguiente)).catch(siguiente);
};

// Respuesta para rutas no encontradas
export const notFound = (_peticion: Request, res: Response): void => {
  res.status(404).json({ error: "Recurso no encontrado" });
};

// Manejador central de errores de la API
export const manejadorErrores = (error: unknown, _peticion: Request, res: Response, _siguiente: NextFunction): void => {
  const estado = error instanceof ErrorHttp ? error.estado : 500;
  const mensaje = error instanceof ErrorHttp ? error.message : "Error interno del servidor";
  if (!(error instanceof ErrorHttp)) console.error(error);
  res.status(estado).json({ error: mensaje });
};
