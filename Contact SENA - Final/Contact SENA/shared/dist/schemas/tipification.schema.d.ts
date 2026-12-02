import { z } from "zod";
export declare const EsquemaTipificacion: z.ZodObject<{
    nombre: z.ZodString;
    idEstado: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
export type EntradaTipificacion = z.infer<typeof EsquemaTipificacion>;
//# sourceMappingURL=tipification.schema.d.ts.map