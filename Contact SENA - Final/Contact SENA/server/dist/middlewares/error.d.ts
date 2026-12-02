import type { NextFunction, Request, RequestHandler, Response } from "express";
export declare class ErrorHttp extends Error {
    readonly estado: number;
    constructor(estado: number, mensaje: string);
}
export declare const manejadorAsincrono: (manejador: (req: Request, res: Response, siguiente: NextFunction) => Promise<unknown>) => RequestHandler;
export declare const notFound: (_peticion: Request, res: Response) => void;
export declare const manejadorErrores: (error: unknown, _peticion: Request, res: Response, _siguiente: NextFunction) => void;
//# sourceMappingURL=error.d.ts.map