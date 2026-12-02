import { z } from "zod";
import { EsquemaId } from "./common.schema";
// Asignación de un agente a una campaña
export const EsquemaAsignacion = z.object({
    idAgente: z.string().trim().min(1).max(11),
    idCampana: EsquemaId,
});
//# sourceMappingURL=assignment.schema.js.map