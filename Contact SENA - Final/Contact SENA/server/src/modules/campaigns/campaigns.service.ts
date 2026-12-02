import type { PoolConnection } from "mysql2/promise";
import type { FilaCampana, TipificacionCampana, EntradaCrearCampana, EntradaActualizarCampana } from "shared";
import { grupoConexiones, consultarFilas, conTransaccion } from "../../config/database";
import { ErrorHttp } from "../../middlewares/error";

// Tipificaciones predeterminadas para campañas nuevas
const nombresTipificacionesPredeterminadas = ["Contacto efectivo", "Volver a llamar", "Buzón de mensajes", "Número equivocado"];

// Consulta filas dentro de una conexión transaccional
const filasConexion = async <T>(conexion: PoolConnection, consulta: string, params: unknown[] = []): Promise<T[]> => {
  const [filas] = await conexion.query(consulta, params);
  return filas as T[];
};

// Obtiene los identificadores de las tipificaciones predeterminadas
const idsTipificacionPredeterminados = async (conexion: PoolConnection): Promise<number[]> => {
  const marcadores = nombresTipificacionesPredeterminadas.map(() => "?").join(", ");
  const filas = await filasConexion<{ id: number }>(
    conexion,
    `SELECT codTip AS id FROM tipificacion WHERE LOWER(nomTip) IN (${marcadores})
     ORDER BY FIELD(LOWER(nomTip), ${marcadores})`,
    [...nombresTipificacionesPredeterminadas.map((nombre) => nombre.toLowerCase()), ...nombresTipificacionesPredeterminadas.map((nombre) => nombre.toLowerCase())],
  );
  return filas.map((fila) => Number(fila.id));
};

// Valida que las tipificaciones existan y no estén repetidas
const validarTipificaciones = async (conexion: PoolConnection, ids: number[]): Promise<number[]> => {
  const unico = [...new Set(ids.map(Number).filter(Number.isInteger))];
  if (!unico.length) throw new ErrorHttp(400, "La campaña debe tener al menos una tipificación asignada");
  // Valida que las tipificaciones existan
  const filas = await filasConexion<{ codTip: number }>(
    conexion,
    `SELECT codTip FROM tipificacion WHERE codTip IN (${unico.map(() => "?").join(", ")})`,
    unico,
  );
  if (filas.length !== unico.length) throw new ErrorHttp(400, "Una o más tipificaciones no existen");
  return unico;
};

// Lista las campañas con su número de tipificaciones
export const listarCampanas = async (): Promise<FilaCampana[]> =>
  consultarFilas<FilaCampana>(
    `SELECT ca.codCam AS id, ca.nomCam AS nombre, ca.fecIniCam AS fechaInicio, ca.fecFinCam AS fechaFin,
            ca.proCam AS urlArchivo, COUNT(ct.codTip) AS conteoTipificaciones
     FROM campana ca
     LEFT JOIN campanaTipificacion ct ON ct.codCam = ca.codCam
     GROUP BY ca.codCam ORDER BY ca.codCam DESC`,
  );

// Lista las tipificaciones vinculadas a una campaña
export const listarTipificacionesCampana = async (idCampana: number): Promise<TipificacionCampana[]> =>
  consultarFilas<TipificacionCampana>(
    `SELECT t.codTip AS id, t.nomTip AS nombre, t.idEstCasTip AS idEstado, e.nomEstCas AS estado
     FROM campanaTipificacion ct
     INNER JOIN tipificacion t ON t.codTip = ct.codTip
     INNER JOIN estadoCaso e ON e.idEstCas = t.idEstCasTip
     WHERE ct.codCam = ? ORDER BY t.nomTip, t.codTip`,
    [idCampana],
  );

// Reemplaza las tipificaciones asociadas a una campaña
const asignarTipificaciones = async (conexion: PoolConnection, idCampana: number, ids: number[]): Promise<void> => {
  await conexion.query("DELETE FROM campanaTipificacion WHERE codCam = ?", [idCampana]);
  for (const id of ids) {
    await conexion.query("INSERT INTO campanaTipificacion (codCam, codTip) VALUES (?, ?)", [idCampana, id]);
  }
};

// Crea una campaña con sus tipificaciones
export const crearCampana = async (entrada: EntradaCrearCampana): Promise<EntradaCrearCampana & { id: number }> =>
  conTransaccion(async (conexion) => {
    const idsTipificacion = entrada.idsTipificacion?.length
      ? await validarTipificaciones(conexion, entrada.idsTipificacion)
      : await validarTipificaciones(conexion, await idsTipificacionPredeterminados(conexion));
    const [resultado] = await conexion.query(
      "INSERT INTO campana (nomCam, fecIniCam, fecFinCam, proCam) VALUES (?, ?, ?, ?)",
      [entrada.nombre, entrada.fechaInicio, entrada.fechaFin, null],
    );
    // Recupera el identificador de la campaña creada
    const id = (resultado as { insertId: number }).insertId;
    await asignarTipificaciones(conexion, id, idsTipificacion);
    return { id, ...entrada, idsTipificacion };
  });

// Actualiza una campaña y opcionalmente sus tipificaciones
export const actualizarCampana = async (
  id: number,
  entrada: EntradaActualizarCampana,
): Promise<EntradaActualizarCampana & { id: number }> =>
  conTransaccion(async (conexion) => {
    const idsTipificacion = entrada.idsTipificacion == null ? null : await validarTipificaciones(conexion, entrada.idsTipificacion);
    const campos = ["nomCam = ?", "fecIniCam = ?", "fecFinCam = ?"];
    const valores: unknown[] = [entrada.nombre, entrada.fechaInicio, entrada.fechaFin];
    if (entrada.urlArchivo !== undefined) {
      campos.push("proCam = ?");
      valores.push(entrada.urlArchivo);
    }
    valores.push(id);
    const [resultado] = await conexion.query(`UPDATE campana SET ${campos.join(", ")} WHERE codCam = ?`, valores);
    if (!(resultado as { affectedRows: number }).affectedRows) throw new ErrorHttp(404, "La campaña no existe");
    if (idsTipificacion) await asignarTipificaciones(conexion, id, idsTipificacion);
    return { id, ...entrada, ...(idsTipificacion ? { idsTipificacion } : {}) };
  });

// Guarda la ruta pública del PDF de una campaña
export const urlArchivoCampana = (filename: string): string => `/uploads/campaigns/${filename}`;

// Expone el pool para pruebas de integración
export { grupoConexiones };
