import { z } from "zod";
export declare const EsquemaElementoCatalogo: z.ZodObject<{
    id: z.ZodCoercedNumber<unknown>;
    nombre: z.ZodString;
}, z.core.$strip>;
export declare const EsquemaDepartamento: z.ZodObject<{
    id: z.ZodCoercedNumber<unknown>;
    nombre: z.ZodString;
}, z.core.$strip>;
export declare const EsquemaMunicipio: z.ZodObject<{
    id: z.ZodCoercedNumber<unknown>;
    idDepartamento: z.ZodCoercedNumber<unknown>;
    nombre: z.ZodString;
}, z.core.$strip>;
export declare const EsquemaBarrio: z.ZodObject<{
    id: z.ZodCoercedNumber<unknown>;
    idMunicipio: z.ZodCoercedNumber<unknown>;
    nombre: z.ZodString;
}, z.core.$strip>;
export declare const EsquemaGeografia: z.ZodObject<{
    departamentos: z.ZodArray<z.ZodObject<{
        id: z.ZodCoercedNumber<unknown>;
        nombre: z.ZodString;
    }, z.core.$strip>>;
    municipios: z.ZodArray<z.ZodObject<{
        id: z.ZodCoercedNumber<unknown>;
        idDepartamento: z.ZodCoercedNumber<unknown>;
        nombre: z.ZodString;
    }, z.core.$strip>>;
    barrios: z.ZodArray<z.ZodObject<{
        id: z.ZodCoercedNumber<unknown>;
        idMunicipio: z.ZodCoercedNumber<unknown>;
        nombre: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const EsquemaCatalogosOperativos: z.ZodObject<{
    tiposDocumento: z.ZodArray<z.ZodObject<{
        id: z.ZodCoercedNumber<unknown>;
        nombre: z.ZodString;
    }, z.core.$strip>>;
    campanas: z.ZodArray<z.ZodObject<{
        id: z.ZodCoercedNumber<unknown>;
        nombre: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type ElementoCatalogo = z.infer<typeof EsquemaElementoCatalogo>;
export type Geografia = z.infer<typeof EsquemaGeografia>;
export type CatalogosOperativos = z.infer<typeof EsquemaCatalogosOperativos>;
//# sourceMappingURL=catalog.schema.d.ts.map