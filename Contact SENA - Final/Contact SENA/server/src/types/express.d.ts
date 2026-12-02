import type { Rol } from "shared";

// Contenido del token JWT de sesión
export interface DatosAutenticacion {
  id: string;
  rol: Rol;
}

// Extiende Express.Request con el usuario autenticado
declare global {
  namespace Express {
    interface Request {
      autenticacion?: DatosAutenticacion;
    }
  }
}

export {};
