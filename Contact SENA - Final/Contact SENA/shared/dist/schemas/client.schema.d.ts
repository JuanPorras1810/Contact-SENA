import { z } from "zod";
export declare const EsquemaCrearCliente: z.ZodObject<{
    idCampana: z.ZodCoercedNumber<unknown>;
    idTipoDocumento: z.ZodNullable<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
    idBarrio: z.ZodNullable<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
    documento: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
    nombre: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
    correo: z.ZodPipe<z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>, z.ZodTransform<string | undefined, string | undefined>>;
    telefono: z.ZodString;
    telefonoAlternativo: z.ZodPipe<z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>, z.ZodTransform<string | undefined, string | undefined>>;
    direccion: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
    observacion: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
}, z.core.$strip>;
export declare const EsquemaActualizarCliente: z.ZodObject<{
    idCampana: z.ZodCoercedNumber<unknown>;
    idTipoDocumento: z.ZodNullable<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
    idBarrio: z.ZodNullable<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
    documento: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
    nombre: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
    correo: z.ZodPipe<z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>, z.ZodTransform<string | undefined, string | undefined>>;
    telefono: z.ZodString;
    telefonoAlternativo: z.ZodPipe<z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>, z.ZodTransform<string | undefined, string | undefined>>;
    direccion: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
    observacion: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
}, z.core.$strip>;
export declare const EsquemaFilaCsvCliente: z.ZodObject<{
    idCampana: z.ZodCoercedNumber<unknown>;
    idTipoDocumento: z.ZodNullable<z.ZodCoercedNumber<unknown>>;
    documento: z.ZodNullable<z.ZodString>;
    nombre: z.ZodNullable<z.ZodString>;
    correo: z.ZodNullable<z.ZodString>;
    telefono: z.ZodString;
    telefonoAlternativo: z.ZodNullable<z.ZodString>;
    direccion: z.ZodNullable<z.ZodString>;
    observacion: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const EsquemaResultadoImportacionCsv: z.ZodObject<{
    importados: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
export type EntradaCrearCliente = z.infer<typeof EsquemaCrearCliente>;
export type EntradaActualizarCliente = z.infer<typeof EsquemaActualizarCliente>;
export type FilaCsvCliente = z.infer<typeof EsquemaFilaCsvCliente>;
//# sourceMappingURL=client.schema.d.ts.map