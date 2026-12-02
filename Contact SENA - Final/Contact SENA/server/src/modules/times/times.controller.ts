import { Router, type Router as ExpressRouter } from "express";
import { EsquemaConsultaTiempo } from "shared";
import { manejadorAsincrono, ErrorHttp } from "../../middlewares/error";
import { autenticar, obtenerAutenticacion, requerirRol } from "../../middlewares/auth";
import { analizarYValidar } from "../../utils/validation";
import { listarTiemposAgente, listarTiemposSupervisor } from "./times.service";

// Router del módulo de tiempos
export const enrutadorTiempos: ExpressRouter = Router();

// Tiempos de todos los agentes (supervisor)
enrutadorTiempos.get(
  "/supervisor",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (req, res) => {
    const query = analizarYValidar(EsquemaConsultaTiempo, req.query);
    res.json({ datos: await listarTiemposAgente(query) });
  }),
);

// Tiempos del supervisor autenticado
enrutadorTiempos.get(
  "/propio",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    const query = analizarYValidar(EsquemaConsultaTiempo, req.query);
    res.json({ datos: await listarTiemposSupervisor(query, autenticacion.id) });
  }),
);

// Tiempos propios del agente
enrutadorTiempos.get(
  "/agente",
  autenticar,
  requerirRol("agente"),
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    if (!req.query.idAgente || String(req.query.idAgente) !== String(autenticacion.id)) {
      throw new ErrorHttp(403, "Solo puedes consultar tus propios tiempos");
    }
    // Valida los filtros de tiempos
    const query = analizarYValidar(EsquemaConsultaTiempo, req.query);
    res.json({ datos: await listarTiemposAgente(query) });
  }),
);
