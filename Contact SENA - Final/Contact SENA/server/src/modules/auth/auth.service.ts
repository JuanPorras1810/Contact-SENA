import crypto from "node:crypto";
import { promisify } from "node:util";
import type { PoolConnection } from "mysql2/promise";
import type { Rol, UsuarioSesion, EntradaActualizarPerfil } from "shared";
import { grupoConexiones, consultarFilas } from "../../config/database";
import { formatearDuracion } from "../../utils/dates";

// Versión asíncrona del algoritmo scrypt
const scryptAsync = promisify(crypto.scrypt);

// Genera un hash scrypt con sal aleatoria
const cifrarContrasena = async (contrasena: string): Promise<string> => {
  const sal = crypto.randomBytes(16).toString("hex");
  const derivado = (await scryptAsync(contrasena, sal, 64)) as Buffer;
  return `scrypt$${sal}$${derivado.toString("hex")}`;
};

// Compara una contraseña con el hash almacenado
const verificarContrasena = async (contrasena: string, almacenado: string): Promise<boolean> => {
  if (!almacenado.startsWith("scrypt$")) return almacenado === contrasena;
  const [, sal, esperado] = almacenado.split("$");
  if (!sal || !esperado) return false;
  // Deriva el hash con el mismo salt
  const derivado = (await scryptAsync(contrasena, sal, 64)) as Buffer;
  const bufferEsperado = Buffer.from(esperado, "hex");
  return bufferEsperado.length === derivado.length && crypto.timingSafeEqual(bufferEsperado, derivado);
};

// Registro de usuario proveniente de MySQL
interface RegistroUsuario extends UsuarioSesion {
  contrasena: string;
}

// Busca y valida las credenciales de un usuario
export const buscarUsuario = async (id: string, contrasena: string, rol: Rol): Promise<UsuarioSesion | null> => {
  const tabla = rol === "supervisor" ? "supervisor" : "agente";
  const columnaId = rol === "supervisor" ? "idSup" : "idAge";
  const columnaNombre = rol === "supervisor" ? "nomSup" : "nomAge";
  const columnaCorreo = rol === "supervisor" ? "emaSup" : "emaAge";
  const columnaContrasena = rol === "supervisor" ? "conSup" : "conAge";
  const columnaDocumento = rol === "supervisor" ? "idTipDocSup" : "idTipDocAge";
  const columnaBarrio = rol === "supervisor" ? "idBarSup" : "idBarAge";
  const columnaDireccion = rol === "supervisor" ? "dirSup" : "dirAge";
  const columnaTelefono = rol === "supervisor" ? "telSup" : "telAge";
  const columnaTelefonoAlternativo = rol === "supervisor" ? "telAltSup" : "telAltAge";
  const columnaFoto = rol === "supervisor" ? "fotSup" : "fotAge";
  const columnaFotoPosicion = rol === "supervisor" ? "fotPosSup" : "fotPosAge";

  const filas = await consultarFilas<RegistroUsuario>(
    `SELECT ${columnaId} AS id, ${columnaDocumento} AS idTipoDocumento, ${columnaBarrio} AS idBarrio,
            ${columnaNombre} AS nombre, ${columnaCorreo} AS correo, ${columnaDireccion} AS direccion,
            ${columnaTelefono} AS telefono, ${columnaTelefonoAlternativo} AS telefonoAlternativo, ${columnaFoto} AS foto,
            ${columnaFotoPosicion} AS fotoPosicion,
            b.idMunBar AS idMunicipio, m.idDepMun AS idDepartamento, ${columnaContrasena} AS contrasena
     FROM ${tabla}
     INNER JOIN barrio b ON b.idBar = ${tabla}.${columnaBarrio}
     INNER JOIN municipio m ON m.idMun = b.idMunBar
     WHERE ${columnaId} = ? LIMIT 1`,
    [id],
  );
  // Toma el usuario encontrado por documento
  const usuario = filas[0];
  if (!usuario || !(await verificarContrasena(contrasena, usuario.contrasena))) return null;
  if (!usuario.contrasena.startsWith("scrypt$")) {
    await grupoConexiones.query(`UPDATE ${tabla} SET ${columnaContrasena} = ? WHERE ${columnaId} = ?`, [await cifrarContrasena(contrasena), id]);
  }
  const { contrasena: _contrasena, ...perfil } = usuario;
  return { ...perfil, rol };
};

// Actualiza los datos del perfil del usuario
export const actualizarPerfil = async (rol: Rol, perfil: EntradaActualizarPerfil): Promise<void> => {
  const supervisor = rol === "supervisor";
  const tabla = supervisor ? "supervisor" : "agente";
  const columnaId = supervisor ? "idSup" : "idAge";
  const campos: Record<string, string> = supervisor
    ? { nombre: "nomSup", correo: "emaSup", direccion: "dirSup", telefono: "telSup", telefonoAlternativo: "telAltSup", idBarrio: "idBarSup", foto: "fotSup", fotoPosicion: "fotPosSup" }
    : { nombre: "nomAge", correo: "emaAge", direccion: "dirAge", telefono: "telAge", telefonoAlternativo: "telAltAge", idBarrio: "idBarAge", foto: "fotAge", fotoPosicion: "fotPosAge" };
  // Acumula los campos y valores a actualizar
  const actualizaciones: string[] = [];
  const valores: unknown[] = [];
  for (const [clave, columna] of Object.entries(campos)) {
    const valor = perfil[clave as keyof EntradaActualizarPerfil];
    if (valor !== undefined) {
      actualizaciones.push(`${columna} = ?`);
      valores.push(valor || null);
    }
  }
  if (!actualizaciones.length) return;
  valores.push(perfil.id);
  await grupoConexiones.query(`UPDATE ${tabla} SET ${actualizaciones.join(", ")} WHERE ${columnaId} = ?`, valores);
};

// Obtiene el perfil completo de un usuario
export const obtenerPerfil = async (rol: Rol, id: string): Promise<UsuarioSesion | null> => {
  const supervisor = rol === "supervisor";
  const tabla = supervisor ? "supervisor" : "agente";
  const columnaId = supervisor ? "idSup" : "idAge";
  const columnaDocumento = supervisor ? "idTipDocSup" : "idTipDocAge";
  const columnaBarrio = supervisor ? "idBarSup" : "idBarAge";
  const campos = supervisor
    ? ["nomSup AS nombre", "emaSup AS correo", "dirSup AS direccion", "telSup AS telefono", "telAltSup AS telefonoAlternativo", "fotSup AS foto", "fotPosSup AS fotoPosicion"]
    : ["nomAge AS nombre", "emaAge AS correo", "dirAge AS direccion", "telAge AS telefono", "telAltAge AS telefonoAlternativo", "fotAge AS foto", "fotPosAge AS fotoPosicion"];
  // Consulta el perfil con sus datos geográficos
  const filas = await consultarFilas<UsuarioSesion>(
    `SELECT ${columnaId} AS id, ${columnaDocumento} AS idTipoDocumento, ${columnaBarrio} AS idBarrio,
            b.idMunBar AS idMunicipio, m.idDepMun AS idDepartamento, ${campos.join(", ")}
     FROM ${tabla}
     INNER JOIN barrio b ON b.idBar = ${tabla}.${columnaBarrio}
     INNER JOIN municipio m ON m.idMun = b.idMunBar
     WHERE ${columnaId} = ? LIMIT 1`,
    [id],
  );
  // Retorna el perfil encontrado
  const usuario = filas[0];
  return usuario ? { ...usuario, rol } : null;
};

// Configuración de columnas según el rol
const configuracionSesion = (rol: Rol) => {
  const supervisor = rol === "supervisor";
  const sufijo = supervisor ? "RegSup" : "RegAge";
  return {
    tabla: supervisor ? "registroSupervisor" : "registroAgente",
    columnaCodigo: supervisor ? "codRegSup" : "codRegAge",
    columnaUsuario: supervisor ? "idSupRegSup" : "idAgeRegAge",
    columnaInicio: `fecHoraIni${sufijo}`,
    columnaFin: `fecHoraCie${sufijo}`,
    columnaTotal: `tieTot${sufijo}`,
    columnaPausa: `tiempoPausa${sufijo}`,
  };
};

// Pausas activas en memoria por usuario
const pausasActivas = new Map<string, number>();
const clavePausa = (rol: Rol, id: string): string => `${rol}:${id}`;

// Última actividad en memoria por usuario para detectar sesiones abandonadas
const actividadSesiones = new Map<string, number>();

// Registra la última actividad del usuario autenticado
export const marcarActividad = (rol: Rol, id: string): void => {
  actividadSesiones.set(clavePausa(rol, id), Date.now());
};

// Convierte una duración HH:MM:SS a segundos
const segundosDeDuracion = (valor: string | null): number => {
  if (!valor) return 0;
  const [horas = "0", minutos = "0", segundos = "0"] = String(valor).split(":");
  return Number(horas) * 3600 + Number(minutos) * 60 + Number(segundos);
};

// Cierra el registro de sesión activo del usuario
const cerrarRegistroActivo = async (rol: Rol, id: string): Promise<void> => {
  const configuracion = configuracionSesion(rol);
  const pausa = pausasActivas.get(clavePausa(rol, id));
  const pausaActual = pausa ? formatearDuracion((Date.now() - pausa) / 1000) : "00:00:00";
  await grupoConexiones.query(
    `UPDATE ${configuracion.tabla} SET ${configuracion.columnaFin} = NOW(),
       ${configuracion.columnaTotal} = SEC_TO_TIME(GREATEST(0, TIMESTAMPDIFF(SECOND, ${configuracion.columnaInicio}, NOW()) -
       TIME_TO_SEC(COALESCE(${configuracion.columnaPausa}, '00:00:00')) - TIME_TO_SEC(?))),
       ${configuracion.columnaPausa} = ADDTIME(COALESCE(${configuracion.columnaPausa}, '00:00:00'), ?)
     WHERE ${configuracion.columnaUsuario} = ? AND ${configuracion.columnaFin} IS NULL
     ORDER BY ${configuracion.columnaInicio} DESC LIMIT 1`,
    [pausaActual, pausaActual, id],
  );
  pausasActivas.delete(clavePausa(rol, id));
  actividadSesiones.delete(clavePausa(rol, id));
};

// Inicia un nuevo registro de sesión
export const iniciarSesion = async (rol: Rol, id: string): Promise<void> => {
  const configuracion = configuracionSesion(rol);
  await cerrarRegistroActivo(rol, id);
  await grupoConexiones.query(
    `INSERT INTO ${configuracion.tabla} (${configuracion.columnaUsuario}, ${configuracion.columnaInicio}, ${configuracion.columnaPausa})
     VALUES (?, NOW(), '00:00:00')`,
    [id],
  );
  marcarActividad(rol, id);
};

// Cierra la sesión activa del usuario
export const finalizarSesion = async (rol: Rol, id: string): Promise<void> => cerrarRegistroActivo(rol, id);

// Cambia el estado de pausa de la sesión activa
export const alternarPausa = async (
  rol: Rol,
  id: string,
  pausado: boolean,
  pausaIniciadaEn?: string,
): Promise<{ pausado: boolean; tiempoPausa: string; pausaIniciadaEn: string | null }> => {
  const configuracion = configuracionSesion(rol);
  const clave = clavePausa(rol, id);
  const filas = await consultarFilas<{ tiempoPausa: string }>(
    `SELECT ${configuracion.columnaPausa} AS tiempoPausa FROM ${configuracion.tabla}
     WHERE ${configuracion.columnaUsuario} = ? AND ${configuracion.columnaFin} IS NULL
     ORDER BY ${configuracion.columnaInicio} DESC LIMIT 1`,
    [id],
  );
  if (!filas.length) throw Object.assign(new Error("No hay una sesión activa"), { estado: 400 });

  // Recupera la pausa activa en memoria
  let pausa = pausasActivas.get(clave);
  marcarActividad(rol, id);
  if (pausado) {
    if (!pausa) {
      pausa = Date.now();
      pausasActivas.set(clave, pausa);
    }
    return { pausado: true, tiempoPausa: filas[0]?.tiempoPausa ?? "00:00:00", pausaIniciadaEn: new Date(pausa).toISOString() };
  }

  // Calcula el inicio de la pausa a cerrar
  const iniciadoEn = pausa ?? (pausaIniciadaEn ? new Date(pausaIniciadaEn).getTime() : null);
  if (iniciadoEn && Number.isFinite(iniciadoEn)) {
    await grupoConexiones.query(
      `UPDATE ${configuracion.tabla} SET ${configuracion.columnaPausa} = ADDTIME(COALESCE(${configuracion.columnaPausa}, '00:00:00'), ?)
       WHERE ${configuracion.columnaUsuario} = ? AND ${configuracion.columnaFin} IS NULL
       ORDER BY ${configuracion.columnaInicio} DESC LIMIT 1`,
      [formatearDuracion((Date.now() - iniciadoEn) / 1000), id],
    );
    pausasActivas.delete(clave);
  }
  // Consulta el tiempo de pausa actualizado
  const actualizados = await consultarFilas<{ tiempoPausa: string }>(
    `SELECT ${configuracion.columnaPausa} AS tiempoPausa FROM ${configuracion.tabla}
     WHERE ${configuracion.columnaUsuario} = ? AND ${configuracion.columnaFin} IS NULL
     ORDER BY ${configuracion.columnaInicio} DESC LIMIT 1`,
    [id],
  );
  return { pausado: false, tiempoPausa: actualizados[0]?.tiempoPausa ?? "00:00:00", pausaIniciadaEn: null };
};

// Consulta el estado de pausa actual
export const obtenerPausa = async (rol: Rol, id: string): Promise<{ pausado: boolean; tiempoPausa: string; pausaIniciadaEn: string | null }> => {
  const configuracion = configuracionSesion(rol);
  const filas = await consultarFilas<{ tiempoPausa: string }>(
    `SELECT ${configuracion.columnaPausa} AS tiempoPausa FROM ${configuracion.tabla}
     WHERE ${configuracion.columnaUsuario} = ? AND ${configuracion.columnaFin} IS NULL
     ORDER BY ${configuracion.columnaInicio} DESC LIMIT 1`,
    [id],
  );
  // Consulta el estado de pausa actual
  const pausa = pausasActivas.get(clavePausa(rol, id));
  marcarActividad(rol, id);
  return {
    pausado: Boolean(pausa),
    tiempoPausa: filas[0]?.tiempoPausa ?? "00:00:00",
    pausaIniciadaEn: pausa ? new Date(pausa).toISOString() : null,
  };
};

// Lista las pausas activas con su rol y hora de inicio
export const listarPausasActivas = (): Array<{ rol: Rol; id: string; iniciadoEn: string }> =>
  [...pausasActivas.entries()]
    .map(([clave, marca]) => {
      const [rol, id] = clave.split(":");
      return { rol: rol as Rol, id: id ?? "", iniciadoEn: new Date(marca).toISOString() };
    })
    .filter((pausa) => Boolean(pausa.id));

// Lista las pausas activas de los agentes con su hora de inicio
export const listarPausasAgentes = (): Array<{ id: string; iniciadoEn: string }> =>
  listarPausasActivas()
    .filter((pausa) => pausa.rol === "agente")
    .map(({ id, iniciadoEn }) => ({ id, iniciadoEn }));

// Umbral sin actividad antes de cerrar una jornada abandonada
const UMBRAL_INACTIVIDAD_MS = 5 * 60 * 1000;
// Duración máxima de una sesión, igual a la vigencia de la cookie
const DURACION_MAXIMA_SESION_MS = 8 * 60 * 60 * 1000;
// Roles que se revisan en las tablas de registros
const rolesSesion: Rol[] = ["supervisor", "agente"];

// Registro de jornada abierta
interface RegistroActivo {
  codigo: number;
  id: string;
  iniciadoEn: string;
  tiempoPausa: string;
}

// Lista los registros abiertos de un rol
const listarRegistrosActivos = async (rol: Rol): Promise<RegistroActivo[]> => {
  const configuracion = configuracionSesion(rol);
  return consultarFilas<RegistroActivo>(
    `SELECT ${configuracion.columnaCodigo} AS codigo, ${configuracion.columnaUsuario} AS id,
            ${configuracion.columnaInicio} AS iniciadoEn, ${configuracion.columnaPausa} AS tiempoPausa
     FROM ${configuracion.tabla} WHERE ${configuracion.columnaFin} IS NULL`,
  );
};

// Cierra un registro abierto usando la última actividad como hora de fin
const cerrarRegistroInactivo = async (rol: Rol, fila: RegistroActivo, fin: Date): Promise<void> => {
  const configuracion = configuracionSesion(rol);
  const inicio = new Date(fila.iniciadoEn).getTime();
  const clave = clavePausa(rol, fila.id);
  const pausaInicio = pausasActivas.get(clave);
  const pausaEnCurso = pausaInicio ? Math.max(0, (fin.getTime() - pausaInicio) / 1000) : 0;
  const pausaTotal = segundosDeDuracion(fila.tiempoPausa) + pausaEnCurso;
  const total = Number.isFinite(inicio) ? Math.max(0, (fin.getTime() - inicio) / 1000 - pausaTotal) : 0;
  await grupoConexiones.query(
    `UPDATE ${configuracion.tabla}
     SET ${configuracion.columnaFin} = ?, ${configuracion.columnaTotal} = ?, ${configuracion.columnaPausa} = ?
     WHERE ${configuracion.columnaCodigo} = ? AND ${configuracion.columnaFin} IS NULL`,
    [fin, formatearDuracion(total), formatearDuracion(pausaTotal), fila.codigo],
  );
  pausasActivas.delete(clave);
  actividadSesiones.delete(clave);
};

// Cierra las jornadas que dejaron de enviar actividad
export const validarSesionesInactivas = async (): Promise<void> => {
  const ahora = Date.now();
  for (const rol of rolesSesion) {
    const registros = await listarRegistrosActivos(rol);
    for (const fila of registros) {
      const ultimaActividad = actividadSesiones.get(clavePausa(rol, fila.id));
      if (!ultimaActividad || ahora - ultimaActividad <= UMBRAL_INACTIVIDAD_MS) continue;
      await cerrarRegistroInactivo(rol, fila, new Date(ultimaActividad));
    }
  }
};

// Cierra las sesiones viejas al arrancar y da margen a las recientes
export const limpiarSesionesAntiguas = async (): Promise<void> => {
  const ahora = Date.now();
  for (const rol of rolesSesion) {
    const registros = await listarRegistrosActivos(rol);
    for (const fila of registros) {
      const inicio = new Date(fila.iniciadoEn).getTime();
      if (!Number.isFinite(inicio)) continue;
      if (ahora - inicio >= DURACION_MAXIMA_SESION_MS) {
        await cerrarRegistroInactivo(rol, fila, new Date(inicio + DURACION_MAXIMA_SESION_MS));
      } else {
        actividadSesiones.set(clavePausa(rol, fila.id), ahora);
      }
    }
  }
};

// Crea un agente con contraseña cifrada
export const cifrarContrasenaAgente = async (contrasena: string): Promise<string> => cifrarContrasena(contrasena);

// Reexporta el tipo de conexión para servicios transaccionales
export type { PoolConnection };
