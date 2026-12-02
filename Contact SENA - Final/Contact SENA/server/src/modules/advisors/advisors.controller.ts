import { Router, type Router as ExpressRouter } from "express";
import { EsquemaCrearAsesor, EsquemaActualizarAsesor } from "shared";
import { manejadorAsincrono } from "../../middlewares/error";
import { autenticar, requerirRol } from "../../middlewares/auth";
import { analizarYValidar } from "../../utils/validation";
import { crearAsesor, listarAsesores, actualizarAsesor } from "./advisors.service";

// Router del módulo de asesores
export const enrutadorAsesores: ExpressRouter = Router();

// Lista todos los asesores
enrutadorAsesores.get(
  "/",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (_peticion, res) => {
    res.json({ datos: await listarAsesores() });
  }),
);

// Crea un asesor
enrutadorAsesores.post(
  "/",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (req, res) => {
    const entrada = analizarYValidar(EsquemaCrearAsesor, req.body);
    res.status(201).json({ datos: await crearAsesor(entrada) });
  }),
);

// Actualiza un asesor existente
enrutadorAsesores.patch(
  "/:id",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (req, res) => {
    const entrada = analizarYValidar(EsquemaActualizarAsesor, req.body);
    res.json({ datos: await actualizarAsesor(String(req.params.id), entrada) });
  }),
);
