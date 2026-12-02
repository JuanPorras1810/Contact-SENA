import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
// Directorio de PDFs de campañas
const directorioActual = path.dirname(fileURLToPath(import.meta.url));
export const directorioCargas = path.resolve(directorioActual, "../../uploads/campaigns");
// Asegura que el directorio de cargas exista
mkdirSync(directorioCargas, { recursive: true });
// Almacenamiento en disco para los PDF de campañas
const almacenamientoCampanas = multer.diskStorage({
    destination: directorioCargas,
    filename: (_peticion, archivo, retorno) => {
        const nombreSeguro = path.basename(archivo.originalname).replace(/[^a-zA-Z0-9._-]/g, "_");
        retorno(null, `${Date.now()}-${nombreSeguro}`);
    },
});
// Carga de PDF de campaña con límite de 10 MB
export const subirPdfCampana = multer({
    storage: almacenamientoCampanas,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_peticion, archivo, retorno) => {
        const valido = archivo.mimetype === "application/pdf" || path.extname(archivo.originalname).toLowerCase() === ".pdf";
        retorno(null, valido);
    },
});
// Carga de CSV de clientes en memoria con límite de 5 MB
export const subirCsvClientes = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_peticion, archivo, retorno) => retorno(null, archivo.originalname.toLowerCase().endsWith(".csv")),
});
//# sourceMappingURL=upload.js.map