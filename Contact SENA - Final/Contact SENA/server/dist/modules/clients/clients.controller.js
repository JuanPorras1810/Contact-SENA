import { Router } from "express";
import { EsquemaCrearCliente, EsquemaActualizarCliente } from "shared";
import { manejadorAsincrono, ErrorHttp } from "../../middlewares/error";
import { autenticar, obtenerAutenticacion, requerirRol } from "../../middlewares/auth";
import { subirCsvClientes } from "../../middlewares/upload";
import { analizarYValidar } from "../../utils/validation";
import { reequilibrarClientesPendientes } from "../assignments/assignments.service";
import { crearCliente, crearClientesMasivo, buscarCampanaPorNombre, buscarTipoDocumentoPorNombre, listarClientesAsignados, listarClientes, actualizarCliente, } from "./clients.service";
// Router del módulo de clientes/contactos
export const enrutadorClientes = Router();
// Separa un CSV respetando comillas y saltos de línea
const splitCsv = (texto, delimitador = ",") => {
    const filas = [];
    let fila = [];
    let campo = "";
    let entreComillas = false;
    for (let indice = 0; indice < texto.length; indice += 1) {
        const caracter = texto[indice];
        if (caracter === '"' && texto[indice + 1] === '"') {
            campo += '"';
            indice += 1;
        }
        else if (caracter === '"') {
            entreComillas = !entreComillas;
        }
        else if (caracter === delimitador && !entreComillas) {
            fila.push(campo.trim());
            campo = "";
        }
        else if ((caracter === "\n" || caracter === "\r") && !entreComillas) {
            if (caracter === "\r" && texto[indice + 1] === "\n")
                indice += 1;
            fila.push(campo.trim());
            if (fila.some((valor) => valor))
                filas.push(fila);
            fila = [];
            campo = "";
        }
        else {
            campo += caracter;
        }
    }
    if (campo || fila.length) {
        fila.push(campo.trim());
        if (fila.some((valor) => valor))
            filas.push(fila);
    }
    return filas;
};
// Normaliza encabezados y valores del CSV
const normalizar = (valor) => valor.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
// Convierte el texto CSV en filas de clientes válidas
const analizarCsvClientes = async (texto) => {
    const separador = /^sep=([,;])\s*(?:\r?\n|$)/i.exec(texto);
    const body = separador ? texto.slice(separador[0].length) : texto;
    const delimitador = separador?.[1] ?? (body.split(/\r?\n/, 1)[0]?.includes(";") ? ";" : ",");
    const tabla = splitCsv(body, delimitador);
    if (tabla.length < 2)
        return { filas: [], errores: ["El CSV no contiene registros para importar"] };
    // Normaliza las cabeceras del CSV
    const headers = (tabla[0] ?? []).map(normalizar);
    const indexOf = (nombre) => headers.indexOf(normalizar(nombre));
    const leer = (fila, nombre) => {
        const posicion = indexOf(nombre);
        return posicion >= 0 ? fila[posicion] ?? "" : "";
    };
    // Acumula filas válidas y errores de importación
    const filas = [];
    const errores = [];
    for (let linea = 1; linea < tabla.length; linea += 1) {
        const fila = tabla[linea] ?? [];
        const nombreCampana = leer(fila, "campaña");
        const telefono = leer(fila, "telefono");
        const telefonoAlternativo = leer(fila, "telefono_alternativo");
        if (!nombreCampana || !telefono) {
            errores.push(`Fila ${linea + 1}: campaña y teléfono son obligatorios.`);
            continue;
        }
        if (!/^\d{10}$/.test(telefono)) {
            errores.push(`Fila ${linea + 1}: el teléfono debe tener 10 dígitos numéricos.`);
            continue;
        }
        if (telefonoAlternativo && !/^\d{10}$/.test(telefonoAlternativo)) {
            errores.push(`Fila ${linea + 1}: el teléfono alternativo debe tener 10 dígitos numéricos.`);
            continue;
        }
        // Busca la campaña indicada en el CSV
        const idCampana = await buscarCampanaPorNombre(nombreCampana);
        if (!idCampana) {
            errores.push(`Fila ${linea + 1}: la campaña "${nombreCampana}" no existe.`);
            continue;
        }
        // Busca el tipo de documento indicado
        const nombreTipoDocumento = leer(fila, "tipo_documento");
        const idTipoDocumento = nombreTipoDocumento ? await buscarTipoDocumentoPorNombre(nombreTipoDocumento) : null;
        if (nombreTipoDocumento && !idTipoDocumento) {
            errores.push(`Fila ${linea + 1}: el tipo de documento "${nombreTipoDocumento}" no existe.`);
            continue;
        }
        filas.push({
            idCampana,
            idTipoDocumento,
            documento: leer(fila, "numero_documento") || null,
            nombre: leer(fila, "nombre_completo") || null,
            correo: leer(fila, "correo") || null,
            telefono,
            telefonoAlternativo: telefonoAlternativo || null,
            direccion: leer(fila, "direccion") || null,
            observacion: leer(fila, "observaciones") || null,
        });
    }
    return { filas, errores };
};
// Lista todos los clientes (supervisor)
enrutadorClientes.get("/", autenticar, requerirRol("supervisor"), manejadorAsincrono(async (_peticion, res) => {
    res.json({ datos: await listarClientes() });
}));
// Lista los clientes asignados al agente autenticado
enrutadorClientes.get("/asignados", autenticar, requerirRol("agente"), manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    if (!req.query.idAgente || String(req.query.idAgente) !== String(autenticacion.id)) {
        throw new ErrorHttp(403, "Solo puedes consultar tus clientes asignados");
    }
    res.json({ datos: await listarClientesAsignados(autenticacion.id) });
}));
// Crea un cliente individual
enrutadorClientes.post("/", autenticar, requerirRol("supervisor"), manejadorAsincrono(async (req, res) => {
    const entrada = analizarYValidar(EsquemaCrearCliente, req.body);
    const datos = await crearCliente(entrada);
    await reequilibrarClientesPendientes();
    res.status(201).json({ datos });
}));
// Importa clientes desde un archivo CSV
enrutadorClientes.post("/importar-csv", autenticar, requerirRol("supervisor"), subirCsvClientes.single("file"), manejadorAsincrono(async (req, res) => {
    if (!req.file)
        throw new ErrorHttp(400, "Selecciona un archivo CSV");
    // Lee el archivo como texto y quita el BOM
    const texto = req.file.buffer.toString("utf8").replace(/^\uFEFF/, "");
    const { filas, errores } = await analizarCsvClientes(texto);
    if (errores.length) {
        res.status(400).json({ error: "El CSV contiene filas inválidas", errores });
        return;
    }
    // Inserta los clientes válidos y reequilibra
    const importados = filas.length ? await crearClientesMasivo(filas) : 0;
    if (importados)
        await reequilibrarClientesPendientes();
    res.status(201).json({ datos: { importados } });
}));
// Actualiza un cliente existente
enrutadorClientes.patch("/:id", autenticar, requerirRol("supervisor"), manejadorAsincrono(async (req, res) => {
    const entrada = analizarYValidar(EsquemaActualizarCliente, req.body);
    res.json({ datos: await actualizarCliente(Number(req.params.id), entrada) });
}));
//# sourceMappingURL=clients.controller.js.map