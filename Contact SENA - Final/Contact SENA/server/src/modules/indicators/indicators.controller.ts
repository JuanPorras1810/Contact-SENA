import { Router, type Router as ExpressRouter } from "express";
import { EsquemaConsultaIndicador } from "shared";
import { manejadorAsincrono, ErrorHttp } from "../../middlewares/error";
import { autenticar, requerirRol } from "../../middlewares/auth";
import { fechaActual } from "../../utils/dates";
import { analizarYValidar } from "../../utils/validation";
import { obtenerIndicadores } from "./indicators.service";

// Router del módulo de indicadores
export const enrutadorIndicadores: ExpressRouter = Router();

// Devuelve los indicadores del rango solicitado
enrutadorIndicadores.get(
  "/",
  autenticar,
  requerirRol("supervisor"),
  manejadorAsincrono(async (req, res) => {
    const inicio = String(req.query.inicio || fechaActual());
    const fin = String(req.query.fin || inicio);
    if (inicio > fin) throw new ErrorHttp(400, "El rango de fechas no es válido");
    // Valida el rango de fechas recibido
    const query = analizarYValidar(EsquemaConsultaIndicador, { inicio, fin });
    const resultado = await obtenerIndicadores(query);
    res.json({ datos: resultado.filas, resumen: resultado.resumen });
  }),
);
