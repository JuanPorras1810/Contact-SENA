import { z } from "zod";
import { EsquemaId, textoRequerido } from "./common.schema";

// Datos para crear o actualizar una tipificación
export const EsquemaTipificacion = z.object({
  nombre: textoRequerido(100),
  idEstado: EsquemaId,
});

// Tipo inferido de tipificación
export type EntradaTipificacion = z.infer<typeof EsquemaTipificacion>;
