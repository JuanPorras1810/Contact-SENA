export declare const analizarYValidar: <T>(esquema: {
    safeParse: (datos: unknown) => {
        success: true;
        data: T;
    } | {
        success: false;
        error: {
            issues: Array<{
                message: string;
            }>;
        };
    };
}, datos: unknown) => T;
//# sourceMappingURL=validation.d.ts.map