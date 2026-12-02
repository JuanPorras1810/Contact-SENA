import type { EntradaAsignacion } from "shared";
export declare const crearAsignacion: (entrada: EntradaAsignacion) => Promise<EntradaAsignacion & {
    id: number;
}>;
export declare const actualizarAsignacion: (id: number, entrada: EntradaAsignacion) => Promise<EntradaAsignacion & {
    id: number;
}>;
export declare const reequilibrarClientesPendientes: () => Promise<void>;
//# sourceMappingURL=assignments.service.d.ts.map