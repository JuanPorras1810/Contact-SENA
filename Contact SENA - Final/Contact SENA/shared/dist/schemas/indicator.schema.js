import { z } from "zod";
import { EsquemaFecha } from "./common.schema";
// Filtros del módulo de indicadores
export const EsquemaConsultaIndicador = z.object({
    inicio: EsquemaFecha.optional(),
    fin: EsquemaFecha.optional(),
});
//# sourceMappingURL=indicator.schema.js.map