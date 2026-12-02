import { z } from "zod";
export declare const EsquemaCampana: z.ZodObject<{
    nombre: z.ZodString;
    fechaInicio: z.ZodString;
    fechaFin: z.ZodString;
}, z.core.$strip>;
export declare const EsquemaRangoFechasCampana: z.ZodObject<{
    nombre: z.ZodString;
    fechaInicio: z.ZodString;
    fechaFin: z.ZodString;
}, z.core.$strip>;
export declare const EsquemaCrearCampana: z.ZodObject<{
    nombre: z.ZodString;
    fechaInicio: z.ZodString;
    fechaFin: z.ZodString;
    idsTipificacion: z.ZodOptional<z.ZodArray<z.ZodCoercedNumber<unknown>>>;
}, z.core.$strip>;
export declare const EsquemaActualizarCampana: z.ZodObject<{
    nombre: z.ZodString;
    fechaInicio: z.ZodString;
    fechaFin: z.ZodString;
    idsTipificacion: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodCoercedNumber<unknown>>>>;
    urlArchivo: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
}, z.core.$strip>;
export type EntradaCampana = z.infer<typeof EsquemaCampana>;
export type EntradaCrearCampana = z.infer<typeof EsquemaCrearCampana>;
export type EntradaActualizarCampana = z.infer<typeof EsquemaActualizarCampana>;
//# sourceMappingURL=campaign.schema.d.ts.map