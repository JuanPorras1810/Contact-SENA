import { Router, type Router as ExpressRouter } from "express";
import { EsquemaCrearCampana, EsquemaActualizarCampana } from "shared";
import { manejadorAsincrono, ErrorHttp } from "../../middlewares/error";
import { autenticar, requerirRol } from "../../middlewares/auth";
import { subirPdfCampana } from "../../middlewares/upload";
import { analizarYValidar } from "../../utils/validation";
import {
  urlArchivoCampana,
  crearCampana,
  listarTipificacionesCampana,
  listarCampanas,
  actualizarCampana,
} from "./campaigns.service";

// Router del módulo de campañas
export const enrutadorCampanas: ExpressRouter = Router();

// Convierte el campo de formulario en una lista de identificadores
const leerTipificaciones = (crudo: unknown): number[] | undefined => {
  if (crudo === undefined) return undefined;
  if (Array.isArray(crudo)) return crudo.map(Number).filter(Number.isInteger);
  try {
    const analizado = JSON.parse(String(crudo));
    if (!Array.isArray(analizado)) throw new Error("Formato inválido");
    return analizado.map(Number).filter(Number.isInteger);
  } catch {
    throw new ErrorHttp(400, "Las tipificaciones no tienen un formato válido");
  }
};

// Normaliza el cuerpo multipart de una campaña
const normalizarCampana = (body: Record<string, unknown>, urlArchivo?: string) => ({
  ...body,
  idsTipificacion: leerTipificaciones(body.tipificaciones),
  ...(urlArchivo ? { urlArchivo } : {}),
});

// Lista las campañas registradas
enrutadorCampanas.get(
  "/",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (_peticion, res) => {
    res.json({ datos: await listarCampanas() });
  }),
);

// Crea una campaña con PDF opcional
enrutadorCampanas.post(
  "/",
  autenticar,
  requerirRol("supervisor"),
  subirPdfCampana.single("file"),
  manejadorAsincrono(async (req, res) => {
    const body = normalizarCampana(req.body as Record<string, unknown>, req.file ? urlArchivoCampana(req.file.filename) : undefined);
    const entrada = analizarYValidar(EsquemaCrearCampana, body);
    if (entrada.idsTipificacion && !entrada.idsTipificacion.length) {
      throw new ErrorHttp(400, "Asigna al menos una tipificación a la campaña");
    }
    res.status(201).json({ datos: await crearCampana(entrada) });
  }),
);

// Actualiza una campaña existente
enrutadorCampanas.patch(
  "/:id",
  autenticar,
  requerirRol("supervisor"),
  subirPdfCampana.single("file"),
  manejadorAsincrono(async (req, res) => {
    const body = normalizarCampana(req.body as Record<string, unknown>, req.file ? urlArchivoCampana(req.file.filename) : undefined);
    const entrada = analizarYValidar(EsquemaActualizarCampana, body);
    if (entrada.idsTipificacion && !entrada.idsTipificacion.length) {
      throw new ErrorHttp(400, "Asigna al menos una tipificación a la campaña");
    }
    res.json({ datos: await actualizarCampana(Number(req.params.id), entrada) });
  }),
);

// Lista las tipificaciones de una campaña
enrutadorCampanas.get(
  "/:id/tipificaciones",
  autenticar,
  requerirRol("agente", "supervisor"),
  manejadorAsincrono(async (req, res) => {
    res.json({ datos: await listarTipificacionesCampana(Number(req.params.id)) });
  }),
);
