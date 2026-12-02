import { Router, type Router as ExpressRouter } from "express";
import { manejadorAsincrono } from "../../middlewares/error";
import { autenticar, requerirRol } from "../../middlewares/auth";
import { obtenerTrazabilidadCasoPanel, obtenerDatosPanel } from "./panel.service";

// Router del panel supervisor
export const enrutadorPanel: ExpressRouter = Router();

// Datos consolidados del panel
enrutadorPanel.get(
  "/",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (_peticion, res) => {
    res.json(await obtenerDatosPanel());
  }),
);

// Trazabilidad de un caso desde el panel
enrutadorPanel.get(
  "/casos/:id/trazabilidad",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (req, res) => {
    res.json({ datos: await obtenerTrazabilidadCasoPanel(Number(req.params.id)) });
  }),
);
