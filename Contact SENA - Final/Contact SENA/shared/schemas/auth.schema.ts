import { z } from "zod";
import { CorreoOpcional, TelefonoOpcional, textoOpcional, EsquemaTelefono, textoRequerido } from "./common.schema";

// Roles disponibles en la aplicación
export const EsquemaRol = z.enum(["supervisor", "agente"]);

// Credenciales de inicio de sesión
export const EsquemaInicioSesion = z.object({
  id: z.string().trim().min(1).max(11),
  contrasena: z.string().min(1).max(200),
  rol: EsquemaRol,
});

// Datos para cerrar sesión
export const EsquemaCierreSesion = z.object({
  id: z.string().trim().min(1).max(11),
  rol: EsquemaRol,
});

// Cambio de estado de pausa de la sesión
export const EsquemaPausa = z.object({
  pausado: z.boolean(),
  pausaIniciadaEn: z.string().optional(),
});

// Actualización del perfil del usuario autenticado
export const EsquemaActualizarPerfil = z.object({
  id: z.string().trim().min(1).max(11),
  rol: EsquemaRol,
  nombre: textoRequerido(60),
  correo: z.string().trim().email("Correo inválido").max(100),
  direccion: textoRequerido(60),
  telefono: EsquemaTelefono,
  telefonoAlternativo: TelefonoOpcional,
  idBarrio: z.coerce.number().int().positive(),
  foto: textoOpcional(500),
});

// Tipos inferidos de autenticación
export type EntradaInicioSesion = z.infer<typeof EsquemaInicioSesion>;
export type EntradaCierreSesion = z.infer<typeof EsquemaCierreSesion>;
export type EntradaPausa = z.infer<typeof EsquemaPausa>;
export type EntradaActualizarPerfil = z.infer<typeof EsquemaActualizarPerfil>;
