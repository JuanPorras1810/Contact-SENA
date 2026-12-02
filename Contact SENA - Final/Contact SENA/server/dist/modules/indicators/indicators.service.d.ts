import type { FilaIndicador, ConsultaIndicador } from "shared";
export interface ResumenIndicador {
    llamadas: number;
    contactos: number;
    efectivas: number;
}
export declare const obtenerIndicadores: (query: ConsultaIndicador) => Promise<{
    filas: FilaIndicador[];
    resumen: ResumenIndicador;
}>;
//# sourceMappingURL=indicators.service.d.ts.map