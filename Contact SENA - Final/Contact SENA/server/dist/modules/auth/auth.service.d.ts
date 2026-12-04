import type { PoolConnection } from "mysql2/promise";
import type { Rol, UsuarioSesion, EntradaActualizarPerfil } from "shared";
export declare const buscarUsuario: (id: string, contrasena: string, rol: Rol) => Promise<UsuarioSesion | null>;
export declare const actualizarPerfil: (rol: Rol, perfil: EntradaActualizarPerfil) => Promise<void>;
export declare const obtenerPerfil: (rol: Rol, id: string) => Promise<UsuarioSesion | null>;
export declare const marcarActividad: (rol: Rol, id: string) => void;
export declare const iniciarSesion: (rol: Rol, id: string) => Promise<void>;
export declare const finalizarSesion: (rol: Rol, id: string) => Promise<void>;
export declare const alternarPausa: (rol: Rol, id: string, pausado: boolean, pausaIniciadaEn?: string) => Promise<{
    pausado: boolean;
    tiempoPausa: string;
    pausaIniciadaEn: string | null;
}>;
export declare const obtenerPausa: (rol: Rol, id: string) => Promise<{
    pausado: boolean;
    tiempoPausa: string;
    pausaIniciadaEn: string | null;
}>;
export declare const listarPausasActivas: () => Array<{
    rol: Rol;
    id: string;
    iniciadoEn: string;
}>;
export declare const listarPausasAgentes: () => Array<{
    id: string;
    iniciadoEn: string;
}>;
export declare const validarSesionesInactivas: () => Promise<void>;
export declare const limpiarSesionesAntiguas: () => Promise<void>;
export declare const cifrarContrasenaAgente: (contrasena: string) => Promise<string>;
export type { PoolConnection };
//# sourceMappingURL=auth.service.d.ts.map