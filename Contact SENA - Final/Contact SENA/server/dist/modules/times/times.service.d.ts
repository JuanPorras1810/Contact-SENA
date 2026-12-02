import type { ConsultaTiempo, FilaTiempo } from "shared";
export declare const listarTiemposAgente: (query: ConsultaTiempo) => Promise<FilaTiempo[]>;
export declare const listarTiemposSupervisor: (query: ConsultaTiempo, idSupervisor: string) => Promise<FilaTiempo[]>;
//# sourceMappingURL=times.service.d.ts.map