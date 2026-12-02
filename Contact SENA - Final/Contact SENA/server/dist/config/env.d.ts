import "dotenv/config";
export declare const env: {
    puerto: number;
    entornoEjecucion: string;
    origenFrontend: string;
    db: {
        servidor: string;
        puerto: number;
        baseDatos: string;
        usuario: string;
        contrasena: string;
    };
};
export declare const obtenerSecretoJwt: () => string;
//# sourceMappingURL=env.d.ts.map