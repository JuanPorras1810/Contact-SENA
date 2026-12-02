import { z } from "zod";
import { EsquemaFecha } from "./common.schema";

// Filtros del registro de tiempos
export const EsquemaConsultaTiempo = z.object({
  inicio: EsquemaFecha.optional(),
  fin: EsquemaFecha.optional(),
  idAgente: z.string().trim().max(11).optional(),
  busqueda: z.string().trim().max(60).optional(),
});

// Tipo inferido de filtros de tiempos
export type ConsultaTiempo = z.infer<typeof EsquemaConsultaTiempo>;
