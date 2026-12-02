import { z } from "zod";
import { EsquemaFecha, EsquemaId, textoOpcional, textoRequerido, EsquemaHora } from "./common.schema";

// Registro de una gestión/llamada nueva
export const EsquemaCrearInteraccion = z.object({
  idAsignacion: EsquemaId,
  idAgente: z.string().trim().min(1).max(11),
  idTipificacion: EsquemaId,
  motivo: textoRequerido(500),
  observacion: textoRequerido(300),
  fecha: EsquemaFecha.optional(),
  horaInicio: EsquemaHora.optional(),
  horaFin: EsquemaHora.optional(),
  duracion: EsquemaHora.optional(),
  fechaRellamada: z.string().optional(),
});

// Seguimiento de un caso existente
export const EsquemaSeguimiento = z.object({
  idTipificacion: EsquemaId,
  observacion: textoRequerido(300),
  fecha: EsquemaFecha,
  horaInicio: EsquemaHora,
  horaFin: EsquemaHora,
  duracion: EsquemaHora,
  motivo: textoOpcional(500),
  fechaRellamada: z.string().optional(),
});

// Tipos inferidos de interacciones
export type EntradaCrearInteraccion = z.infer<typeof EsquemaCrearInteraccion>;
export type EntradaSeguimiento = z.infer<typeof EsquemaSeguimiento>;
