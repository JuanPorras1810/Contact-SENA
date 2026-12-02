import { z } from "zod";
export declare const EsquemaId: z.ZodCoercedNumber<unknown>;
export declare const EsquemaFecha: z.ZodString;
export declare const EsquemaHora: z.ZodString;
export declare const textoRequerido: (max: number) => z.ZodString;
export declare const textoOpcional: (max: number) => z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
export declare const CorreoOpcional: z.ZodPipe<z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>, z.ZodTransform<string | undefined, string | undefined>>;
export declare const EsquemaTelefono: z.ZodString;
export declare const TelefonoOpcional: z.ZodPipe<z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>, z.ZodTransform<string | undefined, string | undefined>>;
export declare const EsquemaErrorApi: z.ZodObject<{
    error: z.ZodString;
    errores: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
export type ErrorApi = z.infer<typeof EsquemaErrorApi>;
//# sourceMappingURL=common.schema.d.ts.map