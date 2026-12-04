import { z } from "zod";
import { CorreoOpcional, TelefonoOpcional, textoOpcional, EsquemaTelefono, textoRequerido } from "./common.schema";

// Roles disponibles en la aplicación
export const EsquemaRol = z.enum(["supervisor", "agente"]);

// Credenciales de inicio de sesión
export const EsquemaInicioSesion = z.object({
  id: z
    .string()
    .trim()
    .min(1, "El documento es obligatorio")
    .max(11, "El documento no puede superar 11 caracteres"),
  contrasena: z
    .string()
    .min(1, "La contraseña es obligatoria")
    .max(200, "La contraseña no puede superar 200 caracteres"),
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
  correo: z.string().trim().email("Correo inválido").max(100, "No puede superar 100 caracteres"),
  direccion: textoRequerido(60),
  telefono: EsquemaTelefono,
  telefonoAlternativo: TelefonoOpcional,
  idBarrio: z.coerce.number().int().positive("Selecciona un barrio"),
  foto: textoOpcional(500),
  fotoPosicion: textoOpcional(40),
});

// Tipos inferidos de autenticación
export type EntradaInicioSesion = z.infer<typeof EsquemaInicioSesion>;
export type EntradaCierreSesion = z.infer<typeof EsquemaCierreSesion>;
export type EntradaPausa = z.infer<typeof EsquemaPausa>;
export type EntradaActualizarPerfil = z.infer<typeof EsquemaActualizarPerfil>;
