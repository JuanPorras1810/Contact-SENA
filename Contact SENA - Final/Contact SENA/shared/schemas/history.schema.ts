import { z } from "zod";
import { EsquemaFecha } from "./common.schema";

// Filtros de historial por fechas y agente
export const EsquemaConsultaHistorial = z.object({
  inicio: EsquemaFecha.optional(),
  fin: EsquemaFecha.optional(),
  idAgente: z.string().trim().max(11).optional(),
});

// Tipo inferido de filtros de historial
export type ConsultaHistorial = z.infer<typeof EsquemaConsultaHistorial>;
