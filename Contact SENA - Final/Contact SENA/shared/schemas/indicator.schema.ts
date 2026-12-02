import { z } from "zod";
import { EsquemaFecha } from "./common.schema";

// Filtros del módulo de indicadores
export const EsquemaConsultaIndicador = z.object({
  inicio: EsquemaFecha.optional(),
  fin: EsquemaFecha.optional(),
});

// Tipo inferido de filtros de indicadores
export type ConsultaIndicador = z.infer<typeof EsquemaConsultaIndicador>;
