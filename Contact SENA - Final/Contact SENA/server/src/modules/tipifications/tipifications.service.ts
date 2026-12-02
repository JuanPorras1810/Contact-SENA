import type { EntradaTipificacion, FilaTipificacion } from "shared";
import { grupoConexiones, consultarFilas } from "../../config/database";
import { ErrorHttp } from "../../middlewares/error";

// Lista las tipificaciones con su estado y uso
export const listarTipificaciones = async (): Promise<FilaTipificacion[]> =>
  consultarFilas<FilaTipificacion>(
    `SELECT t.codTip AS id, t.nomTip AS nombre, t.idEstCasTip AS idEstado, e.nomEstCas AS estado,
            (SELECT COUNT(*) FROM interaccion i WHERE i.codTipInt = t.codTip) AS conteoUso
     FROM tipificacion t
     INNER JOIN estadoCaso e ON e.idEstCas = t.idEstCasTip
     ORDER BY t.nomTip, t.codTip`,
  );

// Lista los estados de caso disponibles
export const listarEstadosCaso = async (): Promise<Array<{ id: number; nombre: string }>> =>
  consultarFilas<{ id: number; nombre: string }>("SELECT idEstCas AS id, nomEstCas AS nombre FROM estadoCaso ORDER BY idEstCas");

// Valida que el estado de caso exista
const validarEstado = async (idEstado: number): Promise<void> => {
  const filas = await consultarFilas<{ idEstCas: number }>("SELECT idEstCas FROM estadoCaso WHERE idEstCas = ?", [idEstado]);
  if (!filas.length) throw new ErrorHttp(400, "El estado de caso seleccionado no existe");
};

// Crea una tipificación
export const crearTipificacion = async (entrada: EntradaTipificacion): Promise<EntradaTipificacion & { id: number }> => {
  await validarEstado(entrada.idEstado);
  const [resultado] = await grupoConexiones.query("INSERT INTO tipificacion (nomTip, idEstCasTip) VALUES (?, ?)", [
    entrada.nombre,
    entrada.idEstado,
  ]);
  return { id: (resultado as { insertId: number }).insertId, ...entrada };
};

// Actualiza una tipificación existente
export const actualizarTipificacion = async (
  id: number,
  entrada: EntradaTipificacion,
): Promise<EntradaTipificacion & { id: number }> => {
  await validarEstado(entrada.idEstado);
  // Verifica que la tipificación exista
  const existente = await consultarFilas<{ codTip: number }>("SELECT codTip FROM tipificacion WHERE codTip = ?", [id]);
  if (!existente.length) throw new ErrorHttp(404, "La tipificación no existe");
  await grupoConexiones.query("UPDATE tipificacion SET nomTip = ?, idEstCasTip = ? WHERE codTip = ?", [entrada.nombre, entrada.idEstado, id]);
  return { id, ...entrada };
};

// Elimina una tipificación sin interacciones registradas
export const eliminarTipificacion = async (id: number): Promise<{ id: number }> => {
  const uso = await consultarFilas<{ total: number }>("SELECT COUNT(*) AS total FROM interaccion WHERE codTipInt = ?", [id]);
  if (Number(uso[0]?.total ?? 0) > 0) {
    throw new ErrorHttp(409, "No se puede eliminar una tipificación con interacciones registradas");
  }
  const [resultado] = await grupoConexiones.query("DELETE FROM tipificacion WHERE codTip = ?", [id]);
  if (!(resultado as { affectedRows: number }).affectedRows) throw new ErrorHttp(404, "La tipificación no existe");
  return { id };
};
