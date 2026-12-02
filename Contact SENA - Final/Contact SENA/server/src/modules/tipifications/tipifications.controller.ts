import { Router, type Router as ExpressRouter } from "express";
import { EsquemaTipificacion } from "shared";
import { manejadorAsincrono } from "../../middlewares/error";
import { autenticar, requerirRol } from "../../middlewares/auth";
import { analizarYValidar } from "../../utils/validation";
import {
  crearTipificacion,
  eliminarTipificacion,
  listarEstadosCaso,
  listarTipificaciones,
  actualizarTipificacion,
} from "./tipifications.service";

// Router del módulo de tipificaciones
export const enrutadorTipificaciones: ExpressRouter = Router();

// Lista las tipificaciones
enrutadorTipificaciones.get(
  "/",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (_peticion, res) => {
    res.json({ datos: await listarTipificaciones() });
  }),
);

// Lista los estados de caso
enrutadorTipificaciones.get(
  "/estados",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (_peticion, res) => {
    res.json({ datos: await listarEstadosCaso() });
  }),
);

// Crea una tipificación
enrutadorTipificaciones.post(
  "/",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (req, res) => {
    const entrada = analizarYValidar(EsquemaTipificacion, req.body);
    res.status(201).json({ datos: await crearTipificacion(entrada) });
  }),
);

// Actualiza una tipificación
enrutadorTipificaciones.put(
  "/:id",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (req, res) => {
    const entrada = analizarYValidar(EsquemaTipificacion, req.body);
    res.json({ datos: await actualizarTipificacion(Number(req.params.id), entrada) });
  }),
);

// Elimina una tipificación
enrutadorTipificaciones.delete(
  "/:id",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (req, res) => {
    res.json({ datos: await eliminarTipificacion(Number(req.params.id)) });
  }),
);
