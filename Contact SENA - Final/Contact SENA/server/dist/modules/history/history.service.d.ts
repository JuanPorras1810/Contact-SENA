import type { CasoHistorial, ContactoHistorial, ConsultaHistorial, FilaTrazabilidad } from "shared";
export declare const listarContactosHistorial: (idAgente: string | undefined, filtros: ConsultaHistorial) => Promise<ContactoHistorial[]>;
export declare const listarCasosHistorial: (idAgente: string | undefined, filtros: ConsultaHistorial) => Promise<CasoHistorial[]>;
export declare const listarTrazabilidadCaso: (idCaso: number, idAgente: string, rol: string) => Promise<FilaTrazabilidad[]>;
//# sourceMappingURL=history.service.d.ts.map