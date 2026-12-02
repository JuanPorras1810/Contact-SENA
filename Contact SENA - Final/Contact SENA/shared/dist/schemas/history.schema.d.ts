import { z } from "zod";
export declare const EsquemaConsultaHistorial: z.ZodObject<{
    inicio: z.ZodOptional<z.ZodString>;
    fin: z.ZodOptional<z.ZodString>;
    idAgente: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type ConsultaHistorial = z.infer<typeof EsquemaConsultaHistorial>;
//# sourceMappingURL=history.schema.d.ts.map