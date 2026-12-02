import { z } from "zod";
import { TelefonoOpcional, textoOpcional, EsquemaTelefono, textoRequerido } from "./common.schema";

// Datos para crear un asesor/agente
export const EsquemaCrearAsesor = z.object({
  id: z.string().trim().min(1).max(11),
  idTipoDocumento: z.coerce.number().int().positive(),
  idBarrio: z.coerce.number().int().positive(),
  nombre: textoRequerido(60),
  correo: z.string().trim().email("Correo inválido").max(100),
  direccion: textoRequerido(60),
  telefono: EsquemaTelefono,
  telefonoAlternativo: TelefonoOpcional,
  contrasena: z.string().min(6).max(60),
  foto: textoOpcional(500),
});

// Datos para actualizar un asesor/agente
export const EsquemaActualizarAsesor = z.object({
  idTipoDocumento: z.coerce.number().int().positive().optional(),
  idBarrio: z.coerce.number().int().positive().optional(),
  nombre: textoRequerido(60),
  correo: z.string().trim().email("Correo inválido").max(100),
  direccion: textoRequerido(60),
  telefono: EsquemaTelefono,
  telefonoAlternativo: TelefonoOpcional,
  contrasena: z.string().min(6).max(60).optional(),
  foto: textoOpcional(500),
});

// Tipos inferidos de asesores
export type EntradaCrearAsesor = z.infer<typeof EsquemaCrearAsesor>;
export type EntradaActualizarAsesor = z.infer<typeof EsquemaActualizarAsesor>;
