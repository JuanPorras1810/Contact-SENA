import { z } from "zod";
import { EsquemaFecha } from "./common.schema";
// Filtros del registro de tiempos
export const EsquemaConsultaTiempo = z.object({
    inicio: EsquemaFecha.optional(),
    fin: EsquemaFecha.optional(),
    idAgente: z.string().trim().max(11).optional(),
    busqueda: z.string().trim().max(60).optional(),
});
//# sourceMappingURL=time.schema.js.map