import type { ClienteAsignado, FilaCliente, EntradaCrearCliente, FilaCsvCliente } from "shared";
export declare const listarClientes: () => Promise<FilaCliente[]>;
export declare const listarClientesAsignados: (idAgente: string) => Promise<ClienteAsignado[]>;
export declare const crearCliente: (entrada: EntradaCrearCliente) => Promise<EntradaCrearCliente & {
    id: number;
}>;
export declare const crearClientesMasivo: (clientes: FilaCsvCliente[]) => Promise<number>;
export declare const actualizarCliente: (id: number, entrada: EntradaCrearCliente) => Promise<EntradaCrearCliente & {
    id: number;
}>;
export declare const buscarCampanaPorNombre: (nombre: string) => Promise<number | null>;
export declare const buscarTipoDocumentoPorNombre: (nombre: string) => Promise<number | null>;
//# sourceMappingURL=clients.service.d.ts.map