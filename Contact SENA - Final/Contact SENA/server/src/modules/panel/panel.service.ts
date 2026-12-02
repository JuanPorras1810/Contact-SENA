import type { DatosPanel, FilaTrazabilidad } from "shared";
import { consultarFilas } from "../../config/database";

// Obtiene los datos consolidados del panel supervisor
export const obtenerDatosPanel = async (): Promise<DatosPanel> => {
  const conectados = await consultarFilas<{ id: string; nombre: string; iniciadoEn: string }>(
    `SELECT a.idAge AS id, a.nomAge AS nombre, r.fecHoraIniRegAge AS iniciadoEn
     FROM registroAgente r INNER JOIN agente a ON a.idAge = r.idAgeRegAge
     WHERE r.fecHoraCieRegAge IS NULL ORDER BY r.fecHoraIniRegAge`,
  );
  // Consulta los casos abiertos del panel
  const casos = await consultarFilas<DatosPanel["casos"][number]>(
    `SELECT c.codCas AS id, c.fecIniCas AS creadoEn, i.codInt AS idInteraccion,
            a.nomAge AS agente, a.idAge AS documentoAgente, cl.conCli AS idCliente,
            cl.nomCli AS nombreCliente, t.nomTip AS tipificacion
     FROM caso c
     INNER JOIN interaccion i ON i.codInt = c.codIntCas
     INNER JOIN tipificacion t ON t.codTip = i.codTipInt
     INNER JOIN estadoCaso e ON e.idEstCas = t.idEstCasTip
     INNER JOIN baseDatosAsesor ba ON ba.conAse = i.conAseInt
     INNER JOIN agente a ON a.idAge = ba.idAgeAse
     INNER JOIN baseDatosCliente cl ON cl.conCli = i.conCliInt
     WHERE c.cerCas = FALSE AND e.nomEstCas IN ('En proceso', 'Sin gestión')
     ORDER BY c.fecSegCas ASC, c.codCas DESC`,
  );
  // Consulta la actividad del día
  const actividades = await consultarFilas<DatosPanel["actividades"][number]>(
    `SELECT i.codInt AS id, a.nomAge AS agente, cl.conCli AS idCliente, cl.nomCli AS nombreCliente,
            ca.nomCam AS campana, t.nomTip AS tipificacion
     FROM interaccion i
     INNER JOIN baseDatosAsesor ba ON ba.conAse = i.conAseInt
     INNER JOIN agente a ON a.idAge = ba.idAgeAse
     INNER JOIN baseDatosCliente cl ON cl.conCli = i.conCliInt
     INNER JOIN campana ca ON ca.codCam = cl.codCamCli
     INNER JOIN tipificacion t ON t.codTip = i.codTipInt
     WHERE i.fecInt = CURDATE() ORDER BY i.codInt DESC`,
  );
  // Cuenta los asesores registrados
  const totales = await consultarFilas<{ totalAgentes: number }>("SELECT COUNT(*) AS totalAgentes FROM agente");
  return {
    conectados,
    casos,
    actividades,
    metricas: {
      totalAgentes: Number(totales[0]?.totalAgentes ?? 0),
      agentesConectados: conectados.length,
      casosAbiertos: casos.length,
      actividadesHoy: actividades.length,
    },
  };
};

// Obtiene la trazabilidad de un caso desde el panel
export const obtenerTrazabilidadCasoPanel = async (idCaso: number): Promise<FilaTrazabilidad[]> =>
  consultarFilas<FilaTrazabilidad>(
    `SELECT i.codInt AS id, i.fecInt AS fecha, i.horIniInt AS horaInicio, i.horFinInt AS horaFin,
            i.tieProInt AS duracion, i.obsInt AS observacion, t.nomTip AS tipificacion,
            e.nomEstCas AS estado, a.nomAge AS agente, a.idAge AS documentoAgente
     FROM caso cs
     INNER JOIN interaccion origen ON origen.codInt = cs.codIntCas
     INNER JOIN interaccion i ON i.conCliInt = origen.conCliInt AND i.codInt >= origen.codInt
     INNER JOIN tipificacion t ON t.codTip = i.codTipInt
     INNER JOIN estadoCaso e ON e.idEstCas = t.idEstCasTip
     INNER JOIN baseDatosAsesor ba ON ba.conAse = i.conAseInt
     INNER JOIN agente a ON a.idAge = ba.idAgeAse
     WHERE cs.codCas = ?
     ORDER BY i.fecInt ASC, i.horIniInt ASC, i.codInt ASC`,
    [idCaso],
  );
