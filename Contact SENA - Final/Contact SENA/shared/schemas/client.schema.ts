import { z } from "zod";
import { EsquemaId, CorreoOpcional, TelefonoOpcional, textoOpcional, EsquemaTelefono, textoRequerido } from "./common.schema";

// Datos para crear un cliente/contacto
export const EsquemaCrearCliente = z.object({
  idCampana: EsquemaId,
  idTipoDocumento: z.coerce.number().int("Selecciona un tipo de documento").positive("Selecciona un tipo de documento").optional().nullable(),
  idBarrio: z.coerce.number().int("Selecciona un barrio").positive("Selecciona un barrio").optional().nullable(),
  documento: textoOpcional(11),
  nombre: textoOpcional(60),
  correo: CorreoOpcional,
  telefono: EsquemaTelefono,
  telefonoAlternativo: TelefonoOpcional,
  direccion: textoOpcional(60),
  observacion: textoOpcional(300),
});

// Datos para actualizar un cliente/contacto
export const EsquemaActualizarCliente = EsquemaCrearCliente;

// Fila normalizada de importación CSV
export const EsquemaFilaCsvCliente = z.object({
  idCampana: EsquemaId,
  idTipoDocumento: z.coerce.number().int().positive().nullable(),
  documento: z.string().nullable(),
  nombre: z.string().nullable(),
  correo: z.string().nullable(),
  telefono: EsquemaTelefono,
  telefonoAlternativo: z.string().nullable(),
  direccion: z.string().nullable(),
  observacion: z.string().nullable(),
});

// Resultado de una importación CSV
export const EsquemaResultadoImportacionCsv = z.object({ importados: z.coerce.number() });

// Tipos inferidos de clientes
export type EntradaCrearCliente = z.infer<typeof EsquemaCrearCliente>;
export type EntradaActualizarCliente = z.infer<typeof EsquemaActualizarCliente>;
export type FilaCsvCliente = z.infer<typeof EsquemaFilaCsvCliente>;
