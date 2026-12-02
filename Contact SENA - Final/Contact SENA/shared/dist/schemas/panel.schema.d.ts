import { z } from "zod";
export declare const EsquemaMetricasPanel: z.ZodObject<{
    totalAgentes: z.ZodCoercedNumber<unknown>;
    agentesConectados: z.ZodCoercedNumber<unknown>;
    casosAbiertos: z.ZodCoercedNumber<unknown>;
    actividadesHoy: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
export type MetricasPanel = z.infer<typeof EsquemaMetricasPanel>;
//# sourceMappingURL=panel.schema.d.ts.map