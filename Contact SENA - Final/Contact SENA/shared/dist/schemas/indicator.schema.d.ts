import { z } from "zod";
export declare const EsquemaConsultaIndicador: z.ZodObject<{
    inicio: z.ZodOptional<z.ZodString>;
    fin: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type ConsultaIndicador = z.infer<typeof EsquemaConsultaIndicador>;
//# sourceMappingURL=indicator.schema.d.ts.map