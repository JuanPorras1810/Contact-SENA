import type { CasoAgente, EntradaCrearInteraccion, EntradaSeguimiento, InteraccionHoy, FilaTrazabilidad } from "shared";
import { consultarFilas, conTransaccion } from "../../config/database";
import { ErrorHttp } from "../../middlewares/error";

// Catálogos de estados y tipificaciones de una campaña
export const obtenerCatalogosInteraccion = async (idCampana: number) => {
  const estados = await consultarFilas<{ id: number; nombre: string }>(
    "SELECT idEstCas AS id, nomEstCas AS nombre FROM estadoCaso ORDER BY idEstCas",
  );
  // Consulta las tipificaciones disponibles
  const tipificaciones = await consultarFilas<{ id: number; nombre: string; idEstado: number; estado: string }>(
    `SELECT t.codTip AS id, t.nomTip AS nombre, t.idEstCasTip AS idEstado, e.nomEstCas AS estado
     FROM campanaTipificacion ct
     INNER JOIN tipificacion t ON t.codTip = ct.codTip
     INNER JOIN estadoCaso e ON e.idEstCas = t.idEstCasTip
     WHERE ct.codCam = ? ORDER BY t.codTip`,
    [idCampana],
  );
  return { estados, tipificaciones, canal: { id: 1, nombre: "Llamada" } };
};

// Calcula la fecha de seguimiento según el estado de la tipificación
export const fechaSeguimiento = (idEstado: number, fechaRellamada?: string): string | null => {
  if (Number(idEstado) === 3) return fechaRellamada || new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 19).replace("T", " ");
  return fechaRellamada || null;
};

// Obtiene el estado de una tipificación dentro de la campaña
const estadoTipificacion = async (
  idCampana: number,
  idTipificacion: number,
): Promise<{ idEstado: number; estado: string }> => {
  const filas = await consultarFilas<{ idEstado: number; estado: string }>(
    `SELECT t.idEstCasTip AS idEstado, e.nomEstCas AS estado
     FROM campanaTipificacion ct
     INNER JOIN tipificacion t ON t.codTip = ct.codTip
     INNER JOIN estadoCaso e ON e.idEstCas = t.idEstCasTip
     WHERE ct.codCam = ? AND t.codTip = ?`,
    [idCampana, idTipificacion],
  );
  if (!filas.length) throw new ErrorHttp(400, "La tipificación no pertenece a la campaña");
  return filas[0]!;
};

// Registra una gestión sobre un cliente asignado
export const crearInteraccion = async (
  entrada: EntradaCrearInteraccion,
): Promise<{ id: number; casoCreado: boolean; estado: string }> =>
  conTransaccion(async (conexion) => {
    const [filas] = await conexion.query(
      `SELECT al.conCliAsi AS idCliente, c.codCamCli AS idCampana, ba.conAse AS idAsesor
       FROM asignacionLlamada al
       INNER JOIN baseDatosAsesor ba ON ba.conAse = al.conAseAsi
       INNER JOIN baseDatosCliente c ON c.conCli = al.conCliAsi
       WHERE al.codAsi = ? AND ba.idAgeAse = ? AND (al.conAteAsi = 0 OR al.conAteAsi IS NULL)
       LIMIT 1 FOR UPDATE`,
      [entrada.idAsignacion, entrada.idAgente],
    );
    // Toma la asignación bloqueada por la transacción
    const valido = (filas as Array<{ idCliente: number; idCampana: number; idAsesor: number }>)[0];
    if (!valido) throw new ErrorHttp(400, "La asignación está cerrada o no pertenece al agente");
    // Valida la tipificación contra la campaña
    const estado = await estadoTipificacion(valido.idCampana, entrada.idTipificacion);
    const seguimiento = fechaSeguimiento(estado.idEstado, entrada.fechaRellamada);
    if (Number(estado.idEstado) === 2 && !seguimiento) {
      throw new ErrorHttp(400, "Programa la fecha y hora de rellamada para el caso en proceso");
    }
    const [resultado] = await conexion.query(
      `INSERT INTO interaccion
         (conAseInt, conCliInt, codTipInt, idCanInt, motInt, fecInt, horIniInt, horFinInt, tieProInt, obsInt)
       VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`,
      [
        valido.idAsesor,
        valido.idCliente,
        entrada.idTipificacion,
        entrada.motivo,
        entrada.fecha,
        entrada.horaInicio,
        entrada.horaFin,
        entrada.duracion,
        entrada.observacion,
      ],
    );
    // Recupera el identificador de la gestión creada
    const id = (resultado as { insertId: number }).insertId;
    await conexion.query("UPDATE asignacionLlamada SET conAteAsi = 1 WHERE codAsi = ?", [entrada.idAsignacion]);
    // Determina si la gestión abre un caso
    const casoCreado = Number(estado.idEstado) === 2 || Number(estado.idEstado) === 3;
    if (casoCreado) {
      await conexion.query(
        "INSERT INTO caso (codIntCas, fecIniCas, fecCieCas, fecSegCas, cerCas) VALUES (?, CURDATE(), NULL, ?, FALSE)",
        [id, seguimiento],
      );
    }
    return { id, casoCreado, estado: estado.estado };
  });

// Lista las gestiones registradas hoy por el agente
export const listarInteraccionesHoy = async (idAgente: string): Promise<InteraccionHoy[]> =>
  consultarFilas<InteraccionHoy>(
    `SELECT i.codInt AS id, c.conCli AS idCliente, c.nomCli AS nombreCliente, c.codCamCli AS idCampana,
            ca.nomCam AS campana, 'Llamada' AS canal, t.nomTip AS tipificacion, i.obsInt AS observacion,
            i.tieProInt AS duracion, e.nomEstCas AS estado
     FROM interaccion i
     INNER JOIN baseDatosAsesor ba ON ba.conAse = i.conAseInt
     INNER JOIN baseDatosCliente c ON c.conCli = i.conCliInt
     INNER JOIN campana ca ON ca.codCam = c.codCamCli
     INNER JOIN tipificacion t ON t.codTip = i.codTipInt
     INNER JOIN estadoCaso e ON e.idEstCas = t.idEstCasTip
     WHERE ba.idAgeAse = ? AND i.fecInt = CURDATE()
     ORDER BY i.codInt DESC`,
    [idAgente],
  );

// Lista los casos abiertos del agente
export const listarCasosAgente = async (idAgente: string): Promise<CasoAgente[]> =>
  consultarFilas<CasoAgente>(
    `SELECT cs.codCas AS id, latest.obsInt AS observacion, cs.fecSegCas AS fechaRellamada,
            cs.cerCas AS cerrado, c.conCli AS idCliente, c.idCli AS idExternoCliente, c.nomCli AS nombreCliente,
            c.telCli AS telefono, c.telAltCli AS telefonoAlternativo, c.emaCli AS correo, c.dirCli AS direccion,
            b.nomBar AS barrio, m.nomMun AS municipio, d.nomDep AS departamento,
            c.obsCli AS observacionCliente, c.codCamCli AS idCampana, ca.nomCam AS campana, ca.proCam AS pdfCampana
     FROM caso cs
     JOIN interaccion i ON i.codInt = cs.codIntCas
     JOIN interaccion latest ON latest.codInt = (
       SELECT lastInt.codInt FROM interaccion lastInt
       WHERE lastInt.conCliInt = i.conCliInt ORDER BY lastInt.codInt DESC LIMIT 1
     )
     JOIN baseDatosAsesor ba ON ba.conAse = i.conAseInt
     JOIN baseDatosCliente c ON c.conCli = i.conCliInt
     JOIN campana ca ON ca.codCam = c.codCamCli
     LEFT JOIN barrio b ON c.idBarCli = b.idBar
     LEFT JOIN municipio m ON b.idMunBar = m.idMun
     LEFT JOIN departamento d ON m.idDepMun = d.idDep
     WHERE ba.idAgeAse = ? AND cs.cerCas = FALSE
     ORDER BY cs.fecSegCas ASC, cs.codCas ASC`,
    [idAgente],
  );

// Lista la trazabilidad de un cliente para el agente
export const listarTrazabilidadCliente = async (idCliente: number, idAgente: string): Promise<FilaTrazabilidad[]> =>
  consultarFilas<FilaTrazabilidad>(
    `SELECT i.codInt AS id, i.fecInt AS fecha, i.horIniInt AS horaInicio, i.horFinInt AS horaFin,
            i.tieProInt AS duracion, t.nomTip AS tipificacion, e.nomEstCas AS estado,
            i.obsInt AS observacion, a.nomAge AS agente
     FROM interaccion i
     JOIN tipificacion t ON t.codTip = i.codTipInt
     JOIN estadoCaso e ON e.idEstCas = t.idEstCasTip
     JOIN baseDatosAsesor ba ON ba.conAse = i.conAseInt
     JOIN agente a ON a.idAge = ba.idAgeAse
     WHERE i.conCliInt = ? AND ba.idAgeAse = ?
     ORDER BY i.fecInt ASC, i.horIniInt ASC, i.codInt ASC`,
    [idCliente, idAgente],
  );

// Registra un seguimiento sobre un caso abierto
export const crearSeguimiento = async (
  idCaso: number,
  idAgente: string,
  entrada: EntradaSeguimiento,
): Promise<{ id: number; idCaso: number; casoCerrado: boolean; estado: string }> =>
  conTransaccion(async (conexion) => {
    const [filas] = await conexion.query(
      `SELECT cs.codCas, i.conCliInt AS idCliente, ba.conAse AS idAsesor, c.codCamCli AS idCampana
       FROM caso cs
       JOIN interaccion i ON i.codInt = cs.codIntCas
       JOIN baseDatosAsesor ba ON ba.conAse = i.conAseInt
       JOIN baseDatosCliente c ON c.conCli = i.conCliInt
       WHERE cs.codCas = ? AND cs.cerCas = FALSE AND ba.idAgeAse = ? FOR UPDATE`,
      [idCaso, idAgente],
    );
    // Toma el caso bloqueado por la transacción
    const encontrado = (filas as Array<{ idCliente: number; idAsesor: number; idCampana: number }>)[0];
    if (!encontrado) throw new ErrorHttp(404, "El caso no está abierto o no pertenece al agente");
    // Valida la tipificación contra la campaña
    const estado = await estadoTipificacion(encontrado.idCampana, entrada.idTipificacion);
    const seguimiento = fechaSeguimiento(estado.idEstado, entrada.fechaRellamada);
    if (Number(estado.idEstado) === 2 && !seguimiento) throw new ErrorHttp(400, "Programa la fecha y hora de rellamada");
    const [resultado] = await conexion.query(
      `INSERT INTO interaccion
         (conAseInt, conCliInt, codTipInt, idCanInt, motInt, fecInt, horIniInt, horFinInt, tieProInt, obsInt)
       VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`,
      [
        encontrado.idAsesor,
        encontrado.idCliente,
        entrada.idTipificacion,
        entrada.motivo ?? "",
        entrada.fecha,
        entrada.horaInicio,
        entrada.horaFin,
        entrada.duracion,
        entrada.observacion,
      ],
    );
    // Determina si la gestión cierra el caso
    const casoCerrado = Number(estado.idEstado) === 1;
    if (casoCerrado) {
      await conexion.query("UPDATE caso SET cerCas = TRUE, fecCieCas = CURDATE(), fecSegCas = NULL WHERE codCas = ?", [
        idCaso,
      ]);
    } else {
      await conexion.query("UPDATE caso SET fecSegCas = ?, cerCas = FALSE WHERE codCas = ?", [seguimiento, idCaso]);
    }
    return { id: (resultado as { insertId: number }).insertId, idCaso, casoCerrado, estado: estado.estado };
  });
