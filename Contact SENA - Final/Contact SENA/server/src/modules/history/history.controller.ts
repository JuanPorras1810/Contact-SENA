import { Router, type Router as ExpressRouter } from "express";
import { EsquemaConsultaHistorial } from "shared";
import { manejadorAsincrono, ErrorHttp } from "../../middlewares/error";
import { autenticar, obtenerAutenticacion, requerirRol } from "../../middlewares/auth";
import { analizarYValidar } from "../../utils/validation";
import { listarTrazabilidadCaso, listarCasosHistorial, listarContactosHistorial } from "./history.service";

// Router del módulo de historial
export const enrutadorHistorial: ExpressRouter = Router();

// Historial global del supervisor
enrutadorHistorial.get(
  "/",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (req, res) => {
    const query = analizarYValidar(EsquemaConsultaHistorial, req.query);
    res.json({
      contactos: await listarContactosHistorial(query.idAgente, query),
      casos: await listarCasosHistorial(query.idAgente, query),
    });
  }),
);

// Historial propio del agente
enrutadorHistorial.get(
  "/agente",
  autenticar,
  requerirRol("agente"),
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    if (!req.query.idAgente || String(req.query.idAgente) !== String(autenticacion.id)) {
      throw new ErrorHttp(403, "Solo puedes consultar tu propio historial");
    }
    // Valida los filtros del historial
    const query = analizarYValidar(EsquemaConsultaHistorial, req.query);
    res.json({
      contactos: await listarContactosHistorial(query.idAgente, query),
      casos: await listarCasosHistorial(query.idAgente, query),
    });
  }),
);

// Trazabilidad de un caso
enrutadorHistorial.get(
  "/casos/:id/trazabilidad",
  autenticar,
  requerirRol("supervisor", "agente"),
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    res.json({ datos: await listarTrazabilidadCaso(Number(req.params.id), autenticacion.id, autenticacion.rol) });
  }),
);
