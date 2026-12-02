import mysql, { type PoolConnection } from "mysql2/promise";
export declare const grupoConexiones: mysql.Pool;
export declare const verificarBaseDatos: () => Promise<void>;
export declare const consultarFilas: <T>(consulta: string, params?: unknown[]) => Promise<T[]>;
export declare const conTransaccion: <T>(operacion: (conexion: PoolConnection) => Promise<T>) => Promise<T>;
export declare const asegurarEsquemaOperativo: () => Promise<void>;
//# sourceMappingURL=database.d.ts.map