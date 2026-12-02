import { z } from "zod";
export declare const EsquemaAsignacion: z.ZodObject<{
    idAgente: z.ZodString;
    idCampana: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
export type EntradaAsignacion = z.infer<typeof EsquemaAsignacion>;
//# sourceMappingURL=assignment.schema.d.ts.map