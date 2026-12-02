import { Router, type Router as ExpressRouter } from "express";
import { manejadorAsincrono } from "../../middlewares/error";
import { autenticar } from "../../middlewares/auth";
import { obtenerGeografia, obtenerCatalogosOperativos } from "./catalogs.service";

// Router de catálogos geográficos y operativos
export const enrutadorCatalogos: ExpressRouter = Router();

// Devuelve la geografía completa
enrutadorCatalogos.get(
  "/geografia",
  autenticar,
  manejadorAsincrono(async (_peticion, res) => {
    res.json(await obtenerGeografia());
  }),
);

// Devuelve los catálogos operativos
enrutadorCatalogos.get(
  "/operativos",
  autenticar,
  manejadorAsincrono(async (_peticion, res) => {
    res.json(await obtenerCatalogosOperativos());
  }),
);
