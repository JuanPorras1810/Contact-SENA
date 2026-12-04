import { z } from "zod";
export declare const EsquemaRol: z.ZodEnum<{
    agente: "agente";
    supervisor: "supervisor";
}>;
export declare const EsquemaInicioSesion: z.ZodObject<{
    id: z.ZodString;
    contrasena: z.ZodString;
    rol: z.ZodEnum<{
        agente: "agente";
        supervisor: "supervisor";
    }>;
}, z.core.$strip>;
export declare const EsquemaCierreSesion: z.ZodObject<{
    id: z.ZodString;
    rol: z.ZodEnum<{
        agente: "agente";
        supervisor: "supervisor";
    }>;
}, z.core.$strip>;
export declare const EsquemaPausa: z.ZodObject<{
    pausado: z.ZodBoolean;
    pausaIniciadaEn: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const EsquemaActualizarPerfil: z.ZodObject<{
    id: z.ZodString;
    rol: z.ZodEnum<{
        agente: "agente";
        supervisor: "supervisor";
    }>;
    nombre: z.ZodString;
    correo: z.ZodString;
    direccion: z.ZodString;
    telefono: z.ZodString;
    telefonoAlternativo: z.ZodPipe<z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>, z.ZodTransform<string | undefined, string | undefined>>;
    idBarrio: z.ZodCoercedNumber<unknown>;
    foto: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
    fotoPosicion: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
}, z.core.$strip>;
export type EntradaInicioSesion = z.infer<typeof EsquemaInicioSesion>;
export type EntradaCierreSesion = z.infer<typeof EsquemaCierreSesion>;
export type EntradaPausa = z.infer<typeof EsquemaPausa>;
export type EntradaActualizarPerfil = z.infer<typeof EsquemaActualizarPerfil>;
//# sourceMappingURL=auth.schema.d.ts.map