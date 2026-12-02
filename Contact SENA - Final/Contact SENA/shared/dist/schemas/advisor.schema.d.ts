import { z } from "zod";
export declare const EsquemaCrearAsesor: z.ZodObject<{
    id: z.ZodString;
    idTipoDocumento: z.ZodCoercedNumber<unknown>;
    idBarrio: z.ZodCoercedNumber<unknown>;
    nombre: z.ZodString;
    correo: z.ZodString;
    direccion: z.ZodString;
    telefono: z.ZodString;
    telefonoAlternativo: z.ZodPipe<z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>, z.ZodTransform<string | undefined, string | undefined>>;
    contrasena: z.ZodString;
    foto: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
}, z.core.$strip>;
export declare const EsquemaActualizarAsesor: z.ZodObject<{
    idTipoDocumento: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    idBarrio: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    nombre: z.ZodString;
    correo: z.ZodString;
    direccion: z.ZodString;
    telefono: z.ZodString;
    telefonoAlternativo: z.ZodPipe<z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>, z.ZodTransform<string | undefined, string | undefined>>;
    contrasena: z.ZodOptional<z.ZodString>;
    foto: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
}, z.core.$strip>;
export type EntradaCrearAsesor = z.infer<typeof EsquemaCrearAsesor>;
export type EntradaActualizarAsesor = z.infer<typeof EsquemaActualizarAsesor>;
//# sourceMappingURL=advisor.schema.d.ts.map