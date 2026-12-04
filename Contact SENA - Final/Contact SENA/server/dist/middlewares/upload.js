import { mkdirSync } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import multer from "multer";
// Directorio de PDFs de campañas
const directorioActual = path.dirname(fileURLToPath(import.meta.url));
export const directorioCargas = path.resolve(directorioActual, "../../uploads/campaigns");
// Directorio raíz de cargas servido estáticamente
export const directorioCargasRaiz = path.resolve(directorioActual, "../../uploads");
// Directorio de fotos de perfil
export const directorioFotos = path.resolve(directorioActual, "../../uploads/photos");
// Asegura que los directorios de cargas existan
mkdirSync(directorioCargas, { recursive: true });
mkdirSync(directorioFotos, { recursive: true });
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
// Almacenamiento en disco para las fotos de perfil
const almacenamientoFotos = multer.diskStorage({
    destination: directorioFotos,
    filename: (_peticion, archivo, retorno) => {
        const extension = path.extname(archivo.originalname).toLowerCase() || ".jpg";
        retorno(null, `${Date.now()}-${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}${extension}`);
    },
});
// Carga de foto de perfil con límite de 5 MB
export const subirFotoPerfil = multer({
    storage: almacenamientoFotos,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_peticion, archivo, retorno) => {
        const valido = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(archivo.mimetype);
        retorno(null, valido);
    },
});
//# sourceMappingURL=upload.js.map