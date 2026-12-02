import { Router, type Router as ExpressRouter } from "express";
import { EsquemaAsignacion } from "shared";
import { manejadorAsincrono } from "../../middlewares/error";
import { autenticar, requerirRol } from "../../middlewares/auth";
import { analizarYValidar } from "../../utils/validation";
import { crearAsignacion, reequilibrarClientesPendientes, actualizarAsignacion } from "./assignments.service";

// Router de asignaciones agente-campaña
export const enrutadorAsignaciones: ExpressRouter = Router();

// Crea una asignación y reequilibra clientes
enrutadorAsignaciones.post(
  "/",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (req, res) => {
    const entrada = analizarYValidar(EsquemaAsignacion, req.body);
    const datos = await crearAsignacion(entrada);
    await reequilibrarClientesPendientes();
    res.status(201).json({ datos });
  }),
);

// Actualiza una asignación existente
enrutadorAsignaciones.patch(
  "/:id",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (req, res) => {
    const entrada = analizarYValidar(EsquemaAsignacion, req.body);
    const datos = await actualizarAsignacion(Number(req.params.id), entrada);
    await reequilibrarClientesPendientes();
    res.json({ datos });
  }),
);
