import type { FilaCampana, TipificacionCampana, EntradaCrearCampana, EntradaActualizarCampana } from "shared";
import { grupoConexiones } from "../../config/database";
export declare const listarCampanas: () => Promise<FilaCampana[]>;
export declare const listarTipificacionesCampana: (idCampana: number) => Promise<TipificacionCampana[]>;
export declare const crearCampana: (entrada: EntradaCrearCampana) => Promise<EntradaCrearCampana & {
    id: number;
}>;
export declare const actualizarCampana: (id: number, entrada: EntradaActualizarCampana) => Promise<EntradaActualizarCampana & {
    id: number;
}>;
export declare const urlArchivoCampana: (filename: string) => string;
export { grupoConexiones };
//# sourceMappingURL=campaigns.service.d.ts.map