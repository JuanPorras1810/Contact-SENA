import { z } from "zod";

// Métricas resumidas del panel supervisor
export const EsquemaMetricasPanel = z.object({
  totalAgentes: z.coerce.number(),
  agentesConectados: z.coerce.number(),
  casosAbiertos: z.coerce.number(),
  actividadesHoy: z.coerce.number(),
});

// Tipo inferido de métricas del panel
export type MetricasPanel = z.infer<typeof EsquemaMetricasPanel>;
