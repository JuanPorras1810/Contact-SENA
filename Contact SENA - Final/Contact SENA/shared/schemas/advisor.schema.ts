import { z } from "zod";
import { TelefonoOpcional, textoOpcional, EsquemaTelefono, textoRequerido } from "./common.schema";

// Datos para crear un asesor/agente
export const EsquemaCrearAsesor = z.object({
  id: z
    .string()
    .trim()
    .min(1, "El documento es obligatorio")
    .max(11, "El documento no puede superar 11 caracteres"),
  idTipoDocumento: z.coerce.number().int().positive("Selecciona un tipo de documento"),
  idBarrio: z.coerce.number().int().positive("Selecciona un barrio"),
  nombre: textoRequerido(60),
  correo: z.string().trim().email("Correo inválido").max(100, "No puede superar 100 caracteres"),
  direccion: textoRequerido(60),
  telefono: EsquemaTelefono,
  telefonoAlternativo: TelefonoOpcional,
  contrasena: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .max(60, "La contraseña no puede superar 60 caracteres"),
  foto: textoOpcional(500),
});

// Datos para actualizar un asesor/agente
export const EsquemaActualizarAsesor = z.object({
  idTipoDocumento: z.coerce.number().int().positive("Selecciona un tipo de documento").optional(),
  idBarrio: z.coerce.number().int().positive("Selecciona un barrio").optional(),
  nombre: textoRequerido(60),
  correo: z.string().trim().email("Correo inválido").max(100, "No puede superar 100 caracteres"),
  direccion: textoRequerido(60),
  telefono: EsquemaTelefono,
  telefonoAlternativo: TelefonoOpcional,
  contrasena: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .max(60, "La contraseña no puede superar 60 caracteres")
    .optional(),
  foto: textoOpcional(500),
});

// Tipos inferidos de asesores
export type EntradaCrearAsesor = z.infer<typeof EsquemaCrearAsesor>;
export type EntradaActualizarAsesor = z.infer<typeof EsquemaActualizarAsesor>;
