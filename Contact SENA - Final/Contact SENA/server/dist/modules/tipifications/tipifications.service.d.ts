import type { EntradaTipificacion, FilaTipificacion } from "shared";
export declare const listarTipificaciones: () => Promise<FilaTipificacion[]>;
export declare const listarEstadosCaso: () => Promise<Array<{
    id: number;
    nombre: string;
}>>;
export declare const crearTipificacion: (entrada: EntradaTipificacion) => Promise<EntradaTipificacion & {
    id: number;
}>;
export declare const actualizarTipificacion: (id: number, entrada: EntradaTipificacion) => Promise<EntradaTipificacion & {
    id: number;
}>;
export declare const eliminarTipificacion: (id: number) => Promise<{
    id: number;
}>;
//# sourceMappingURL=tipifications.service.d.ts.map