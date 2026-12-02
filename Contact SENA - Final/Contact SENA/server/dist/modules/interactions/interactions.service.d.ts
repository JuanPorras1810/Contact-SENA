import type { CasoAgente, EntradaCrearInteraccion, EntradaSeguimiento, InteraccionHoy, FilaTrazabilidad } from "shared";
export declare const obtenerCatalogosInteraccion: (idCampana: number) => Promise<{
    estados: {
        id: number;
        nombre: string;
    }[];
    tipificaciones: {
        id: number;
        nombre: string;
        idEstado: number;
        estado: string;
    }[];
    canal: {
        id: number;
        nombre: string;
    };
}>;
export declare const fechaSeguimiento: (idEstado: number, fechaRellamada?: string) => string | null;
export declare const crearInteraccion: (entrada: EntradaCrearInteraccion) => Promise<{
    id: number;
    casoCreado: boolean;
    estado: string;
}>;
export declare const listarInteraccionesHoy: (idAgente: string) => Promise<InteraccionHoy[]>;
export declare const listarCasosAgente: (idAgente: string) => Promise<CasoAgente[]>;
export declare const listarTrazabilidadCliente: (idCliente: number, idAgente: string) => Promise<FilaTrazabilidad[]>;
export declare const crearSeguimiento: (idCaso: number, idAgente: string, entrada: EntradaSeguimiento) => Promise<{
    id: number;
    idCaso: number;
    casoCerrado: boolean;
    estado: string;
}>;
//# sourceMappingURL=interactions.service.d.ts.map