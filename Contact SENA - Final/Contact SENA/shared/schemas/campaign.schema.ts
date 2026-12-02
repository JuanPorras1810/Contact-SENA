import { z } from "zod";
import { EsquemaFecha, EsquemaId, textoOpcional, textoRequerido } from "./common.schema";

// Datos base de una campaña
export const EsquemaCampana = z.object({
  nombre: textoRequerido(500),
  fechaInicio: EsquemaFecha,
  fechaFin: EsquemaFecha,
});

// Validación de que la fecha final no sea anterior a la inicial
export const EsquemaRangoFechasCampana = EsquemaCampana.refine(
  (valor) => valor.fechaFin >= valor.fechaInicio,
  { message: "La fecha final no puede ser anterior a la inicial", path: ["fechaFin"] },
);

// Datos para crear una campaña con tipificaciones opcionales
export const EsquemaCrearCampana = EsquemaRangoFechasCampana.extend({
  idsTipificacion: z.array(EsquemaId).optional(),
});

// Datos para actualizar una campaña
export const EsquemaActualizarCampana = EsquemaRangoFechasCampana.extend({
  idsTipificacion: z.array(EsquemaId).nullable().optional(),
  urlArchivo: textoOpcional(500),
});

// Tipos inferidos de campañas
export type EntradaCampana = z.infer<typeof EsquemaCampana>;
export type EntradaCrearCampana = z.infer<typeof EsquemaCrearCampana>;
export type EntradaActualizarCampana = z.infer<typeof EsquemaActualizarCampana>;
