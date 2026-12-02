import { z } from "zod";
import { EsquemaFecha } from "./common.schema";
// Filtros de historial por fechas y agente
export const EsquemaConsultaHistorial = z.object({
    inicio: EsquemaFecha.optional(),
    fin: EsquemaFecha.optional(),
    idAgente: z.string().trim().max(11).optional(),
});
//# sourceMappingURL=history.schema.js.map