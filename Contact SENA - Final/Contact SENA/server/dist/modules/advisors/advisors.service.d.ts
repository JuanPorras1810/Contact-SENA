import type { FilaAsesor, EntradaCrearAsesor, EntradaActualizarAsesor } from "shared";
export declare const listarAsesores: () => Promise<FilaAsesor[]>;
export declare const crearAsesor: (entrada: EntradaCrearAsesor) => Promise<EntradaCrearAsesor>;
export declare const actualizarAsesor: (id: string, entrada: EntradaActualizarAsesor) => Promise<EntradaActualizarAsesor & {
    id: string;
}>;
//# sourceMappingURL=advisors.service.d.ts.map