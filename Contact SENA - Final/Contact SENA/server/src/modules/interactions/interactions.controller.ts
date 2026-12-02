import { Router, type Router as ExpressRouter } from "express";
import { EsquemaCrearInteraccion, EsquemaSeguimiento } from "shared";
import { manejadorAsincrono, ErrorHttp } from "../../middlewares/error";
import { autenticar, obtenerAutenticacion, requerirRol } from "../../middlewares/auth";
import { fechaActual, horaActual } from "../../utils/dates";
import { analizarYValidar } from "../../utils/validation";
import {
  crearSeguimiento,
  crearInteraccion,
  obtenerCatalogosInteraccion,
  listarCasosAgente,
  listarTrazabilidadCliente,
  listarInteraccionesHoy,
} from "./interactions.service";

// Router del módulo de interacciones y casos
export const enrutadorInteracciones: ExpressRouter = Router();

// Catálogos de tipificaciones por campaña
enrutadorInteracciones.get(
  "/catalogos",
  autenticar,
  requerirRol("agente"),
  manejadorAsincrono(async (req, res) => {
    res.json(await obtenerCatalogosInteraccion(Number(req.query.idCampana)));
  }),
);

// Gestiones del día del agente
enrutadorInteracciones.get(
  "/hoy",
  autenticar,
  requerirRol("agente"),
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    res.json({ datos: await listarInteraccionesHoy(autenticacion.id) });
  }),
);

// Casos abiertos del agente
enrutadorInteracciones.get(
  "/casos",
  autenticar,
  requerirRol("agente"),
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    res.json({ datos: await listarCasosAgente(autenticacion.id) });
  }),
);

// Trazabilidad de un cliente
enrutadorInteracciones.get(
  "/cliente/:conCli/trazabilidad",
  autenticar,
  requerirRol("agente"),
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    res.json({ datos: await listarTrazabilidadCliente(Number(req.params.conCli), autenticacion.id) });
  }),
);

// Registra un seguimiento de caso
enrutadorInteracciones.post(
  "/casos/:id/seguimiento",
  autenticar,
  requerirRol("agente"),
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    const entrada = analizarYValidar(EsquemaSeguimiento, req.body);
    res.status(201).json({ datos: await crearSeguimiento(Number(req.params.id), autenticacion.id, entrada) });
  }),
);

// Registra una gestión de primer contacto
enrutadorInteracciones.post(
  "/",
  autenticar,
  requerirRol("agente"),
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    const body = req.body as Record<string, unknown>;
    if (String(body.idAgente ?? "") !== String(autenticacion.id)) throw new ErrorHttp(403, "Solo puedes registrar gestiones a tu nombre");
    // Construye y valida la gestión del agente
    const entrada = analizarYValidar(EsquemaCrearInteraccion, {
      ...body,
      fecha: body.fecha || fechaActual(),
      horaInicio: body.horaInicio || horaActual(),
      horaFin: body.horaFin || horaActual(),
      duracion: body.duracion || "00:00:00",
    });
    res.status(201).json({ datos: await crearInteraccion(entrada) });
  }),
);
