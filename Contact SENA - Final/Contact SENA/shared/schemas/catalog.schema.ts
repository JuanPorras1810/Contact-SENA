import { z } from "zod";

// Elemento de catálogo simple
export const EsquemaElementoCatalogo = z.object({ id: z.coerce.number(), nombre: z.string() });

// Departamento geográfico
export const EsquemaDepartamento = z.object({ id: z.coerce.number(), nombre: z.string() });

// Municipio asociado a un departamento
export const EsquemaMunicipio = z.object({
  id: z.coerce.number(),
  idDepartamento: z.coerce.number(),
  nombre: z.string(),
});

// Barrio asociado a un municipio
export const EsquemaBarrio = z.object({
  id: z.coerce.number(),
  idMunicipio: z.coerce.number(),
  nombre: z.string(),
});

// Respuesta de geografía completa
export const EsquemaGeografia = z.object({
  departamentos: z.array(EsquemaDepartamento),
  municipios: z.array(EsquemaMunicipio),
  barrios: z.array(EsquemaBarrio),
});

// Respuesta de catálogos operativos
export const EsquemaCatalogosOperativos = z.object({
  tiposDocumento: z.array(EsquemaElementoCatalogo),
  campanas: z.array(EsquemaElementoCatalogo),
});

// Tipos inferidos de catálogos
export type ElementoCatalogo = z.infer<typeof EsquemaElementoCatalogo>;
export type Geografia = z.infer<typeof EsquemaGeografia>;
export type CatalogosOperativos = z.infer<typeof EsquemaCatalogosOperativos>;
