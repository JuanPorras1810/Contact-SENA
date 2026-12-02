import { z } from "zod";
export declare const nombreAplicacion = "Contact SENA";
export declare const EsquemaRespuestaSalud: z.ZodObject<{
    estado: z.ZodLiteral<"ok">;
    aplicacion: z.ZodString;
    marcaTiempo: z.ZodString;
}, z.core.$strip>;
export type RespuestaSalud = z.infer<typeof EsquemaRespuestaSalud>;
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
export * from "./types/entities";
//# sourceMappingURL=index.d.ts.map