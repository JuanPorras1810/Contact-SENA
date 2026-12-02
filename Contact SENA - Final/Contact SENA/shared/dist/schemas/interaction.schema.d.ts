import { z } from "zod";
export declare const EsquemaCrearInteraccion: z.ZodObject<{
    idAsignacion: z.ZodCoercedNumber<unknown>;
    idAgente: z.ZodString;
    idTipificacion: z.ZodCoercedNumber<unknown>;
    motivo: z.ZodString;
    observacion: z.ZodString;
    fecha: z.ZodOptional<z.ZodString>;
    horaInicio: z.ZodOptional<z.ZodString>;
    horaFin: z.ZodOptional<z.ZodString>;
    duracion: z.ZodOptional<z.ZodString>;
    fechaRellamada: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const EsquemaSeguimiento: z.ZodObject<{
    idTipificacion: z.ZodCoercedNumber<unknown>;
    observacion: z.ZodString;
    fecha: z.ZodString;
    horaInicio: z.ZodString;
    horaFin: z.ZodString;
    duracion: z.ZodString;
    motivo: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
    fechaRellamada: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type EntradaCrearInteraccion = z.infer<typeof EsquemaCrearInteraccion>;
export type EntradaSeguimiento = z.infer<typeof EsquemaSeguimiento>;
//# sourceMappingURL=interaction.schema.d.ts.map