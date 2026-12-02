import { z } from "zod";

// Nombre visible de la aplicación
export const nombreAplicacion = "Contact SENA";

// Esquema de respuesta del healthcheck
export const EsquemaRespuestaSalud = z.object({
  estado: z.literal("ok"),
  aplicacion: z.string(),
  marcaTiempo: z.string(),
});

// Tipo inferido del healthcheck
export type RespuestaSalud = z.infer<typeof EsquemaRespuestaSalud>;

// Esquemas compartidos por cliente y servidor
export * from "./schemas/common.schema";
export * from "./schemas/auth.schema";
export * from "./schemas/catalog.schema";
export * from "./schemas/client.schema";
export * from "./schemas/campaign.schema";
export * from "./schemas/advisor.schema";
export * from "./schemas/assignment.schema";
export * from "./schemas/interaction.schema";
export * from "./schemas/history.schema";
export * from "./schemas/indicator.schema";
export * from "./schemas/time.schema";
export * from "./schemas/tipification.schema";
export * from "./schemas/panel.schema";

// Tipos de entidades compartidos
export * from "./types/entities";
