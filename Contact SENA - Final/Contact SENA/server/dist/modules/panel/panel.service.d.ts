import type { DatosPanel, FilaSesionAgente, FilaTrazabilidad } from "shared";
export declare const obtenerDatosPanel: () => Promise<DatosPanel>;
export declare const listarSesionesAgentePanel: (idAgente: string) => Promise<FilaSesionAgente[]>;
export declare const obtenerTrazabilidadCasoPanel: (idCaso: number) => Promise<FilaTrazabilidad[]>;
//# sourceMappingURL=panel.service.d.ts.map