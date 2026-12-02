import { z } from "zod";
export declare const EsquemaConsultaTiempo: z.ZodObject<{
    inicio: z.ZodOptional<z.ZodString>;
    fin: z.ZodOptional<z.ZodString>;
    idAgente: z.ZodOptional<z.ZodString>;
    busqueda: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type ConsultaTiempo = z.infer<typeof EsquemaConsultaTiempo>;
//# sourceMappingURL=time.schema.d.ts.map