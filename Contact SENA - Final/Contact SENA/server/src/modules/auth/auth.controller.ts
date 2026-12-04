import { Router, type Router as ExpressRouter } from "express";
import { EsquemaInicioSesion, EsquemaCierreSesion, EsquemaPausa, EsquemaActualizarPerfil } from "shared";
import { manejadorAsincrono, ErrorHttp } from "../../middlewares/error";
import { autenticar, limpiarCookieSesion, obtenerAutenticacion, cookieSesion, firmarUsuario } from "../../middlewares/auth";
import { limitadorInicioSesion } from "../../middlewares/rateLimit";
import { analizarYValidar } from "../../utils/validation";
import { subirFotoPerfil } from "../../middlewares/upload";
import { reequilibrarClientesPendientes } from "../assignments/assignments.service";
import {
  finalizarSesion,
  buscarUsuario,
  obtenerPausa,
  obtenerPerfil,
  iniciarSesion,
  alternarPausa,
  actualizarPerfil,
  marcarActividad,
} from "./auth.service";

// Router del módulo de autenticación
export const enrutadorAutenticacion: ExpressRouter = Router();

// Inicia sesión y entrega la cookie de sesión
enrutadorAutenticacion.post(
  "/login",
  limitadorInicioSesion,
  manejadorAsincrono(async (req, res) => {
    const entrada = analizarYValidar(EsquemaInicioSesion, req.body);
    const usuario = await buscarUsuario(entrada.id, entrada.contrasena, entrada.rol);
    if (!usuario) throw new ErrorHttp(401, "Credenciales inválidas");
    await iniciarSesion(entrada.rol, entrada.id);
    if (entrada.rol === "agente") await reequilibrarClientesPendientes();
    res.setHeader("Set-Cookie", cookieSesion(firmarUsuario({ id: usuario.id, rol: entrada.rol })));
    res.json({ usuario });
  }),
);

// Cierra la sesión y reasigna clientes pendientes
enrutadorAutenticacion.post(
  "/logout",
  autenticar,
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    const entrada = analizarYValidar(EsquemaCierreSesion, req.body);
    if (String(autenticacion.id) !== String(entrada.id) || autenticacion.rol !== entrada.rol) {
      throw new ErrorHttp(403, "La sesión no coincide con el usuario");
    }
    await finalizarSesion(entrada.rol, entrada.id);
    if (entrada.rol === "agente") await reequilibrarClientesPendientes();
    res.setHeader("Set-Cookie", limpiarCookieSesion());
    res.json({ mensaje: "Sesión cerrada correctamente" });
  }),
);

// Cambia el estado de pausa de la sesión
enrutadorAutenticacion.post(
  "/pause",
  autenticar,
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    const entrada = analizarYValidar(EsquemaPausa, req.body);
    res.json(await alternarPausa(autenticacion.rol, autenticacion.id, entrada.pausado, entrada.pausaIniciadaEn));
  }),
);

// Consulta el estado de pausa de la sesión
enrutadorAutenticacion.get(
  "/pause",
  autenticar,
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    res.json(await obtenerPausa(autenticacion.rol, autenticacion.id));
  }),
);

// Renueva la actividad de la sesión para evitar cierres por inactividad
enrutadorAutenticacion.post(
  "/heartbeat",
  autenticar,
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    marcarActividad(autenticacion.rol, autenticacion.id);
    res.json({ activo: true });
  }),
);

// Devuelve el perfil del usuario autenticado
enrutadorAutenticacion.get(
  "/session",
  autenticar,
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    marcarActividad(autenticacion.rol, autenticacion.id);
    const usuario = await obtenerPerfil(autenticacion.rol, autenticacion.id);
    if (!usuario) throw new ErrorHttp(404, "Sesión no válida");
    res.json({ usuario });
  }),
);

// Consulta un perfil propio por identificador
enrutadorAutenticacion.get(
  "/profile",
  autenticar,
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    const id = String(req.query.id ?? "");
    const rol = String(req.query.rol ?? "");
    if (String(autenticacion.id) !== id || autenticacion.rol !== rol) throw new ErrorHttp(403, "No puedes consultar otro perfil");
    // Obtiene el perfil del usuario autenticado
    const usuario = await obtenerPerfil(autenticacion.rol, autenticacion.id);
    if (!usuario) throw new ErrorHttp(404, "Perfil no encontrado");
    res.json({ usuario });
  }),
);

// Actualiza los datos del perfil propio
enrutadorAutenticacion.patch(
  "/profile",
  autenticar,
  manejadorAsincrono(async (req, res) => {
    const autenticacion = obtenerAutenticacion(req);
    const entrada = analizarYValidar(EsquemaActualizarPerfil, req.body);
    if (String(autenticacion.id) !== String(entrada.id) || autenticacion.rol !== entrada.rol) {
      throw new ErrorHttp(403, "No puedes modificar otro perfil");
    }
    await actualizarPerfil(entrada.rol, entrada);
    res.json({ mensaje: "Datos actualizados correctamente" });
  }),
);

// Sube la foto de perfil y devuelve su URL pública
enrutadorAutenticacion.post(
  "/profile/photo",
  autenticar,
  subirFotoPerfil.single("file"),
  manejadorAsincrono(async (req, res) => {
    if (!req.file) throw new ErrorHttp(400, "Selecciona una imagen válida");
    res.status(201).json({ url: `/uploads/photos/${req.file.filename}` });
  }),
);
