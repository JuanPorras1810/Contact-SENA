import type { DatosPanel, EstadoAgentePanel, FilaAgentePanel, FilaSesionAgente, FilaTrazabilidad } from "shared";
import { consultarFilas } from "../../config/database";
import { listarPausasAgentes } from "../auth/auth.service";

// Obtiene los datos consolidados del panel supervisor
export const obtenerDatosPanel = async (): Promise<DatosPanel> => {
  const filasAgentes = await consultarFilas<{
    id: string;
    nombre: string;
    foto: string | null;
    fotoPosicion: string | null;
    iniciadoEn: string | null;
    tiempoPausa: string;
  }>(
    `SELECT a.idAge AS id, a.nomAge AS nombre, a.fotAge AS foto, a.fotPosAge AS fotoPosicion,
            r.fecHoraIniRegAge AS iniciadoEn, COALESCE(r.tiempoPausaRegAge, '00:00:00') AS tiempoPausa
     FROM agente a
     LEFT JOIN registroAgente r ON r.idAgeRegAge = a.idAge AND r.fecHoraCieRegAge IS NULL
     ORDER BY r.fecHoraIniRegAge IS NULL, r.fecHoraIniRegAge, a.nomAge`,
  );
  // Cruza las pausas activas en memoria con cada agente
  const pausas = new Map(listarPausasAgentes().map((pausa) => [pausa.id, pausa.iniciadoEn]));
  const agentes: FilaAgentePanel[] = filasAgentes.map((fila) => {
    const pausaIniciadaEn = pausas.get(fila.id) ?? null;
    const estado: EstadoAgentePanel = !fila.iniciadoEn ? "Desconectado" : pausaIniciadaEn ? "En pausa" : "En línea";
    return { ...fila, pausado: Boolean(pausaIniciadaEn), pausaIniciadaEn, estado };
  });
  // Consulta los casos abiertos del panel
  const casos = await consultarFilas<DatosPanel["casos"][number]>(
    `SELECT c.codCas AS id, c.fecIniCas AS creadoEn, i.codInt AS idInteraccion,
            a.nomAge AS agente, a.idAge AS documentoAgente, a.fotAge AS fotoAgente, cl.conCli AS idCliente,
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
    `SELECT i.codInt AS id, a.nomAge AS agente, a.idAge AS documentoAgente, a.fotAge AS fotoAgente,
            cl.conCli AS idCliente, cl.nomCli AS nombreCliente,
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
    agentes,
    casos,
    actividades,
    metricas: {
      totalAgentes: Number(totales[0]?.totalAgentes ?? 0),
      agentesConectados: agentes.filter((fila) => fila.estado !== "Desconectado").length,
      casosAbiertos: casos.length,
      actividadesHoy: actividades.length,
    },
  };
};

// Lista las sesiones del día de un agente
export const listarSesionesAgentePanel = async (idAgente: string): Promise<FilaSesionAgente[]> =>
  consultarFilas<FilaSesionAgente>(
    `SELECT codRegAge AS codigo, fecHoraIniRegAge AS iniciadoEn, fecHoraCieRegAge AS finalizadoEn,
            tieTotRegAge AS tiempoTotal, tiempoPausaRegAge AS tiempoPausa
     FROM registroAgente
     WHERE idAgeRegAge = ? AND DATE(fecHoraIniRegAge) = CURDATE()
     ORDER BY fecHoraIniRegAge DESC`,
    [idAgente],
  );

// Obtiene la trazabilidad de un caso desde el panel
export const obtenerTrazabilidadCasoPanel = async (idCaso: number): Promise<FilaTrazabilidad[]> =>
  consultarFilas<FilaTrazabilidad>(
    `SELECT i.codInt AS id, i.fecInt AS fecha, i.horIniInt AS horaInicio, i.horFinInt AS horaFin,
            i.tieProInt AS duracion, i.obsInt AS observacion, t.nomTip AS tipificacion,
            e.nomEstCas AS estado, a.nomAge AS agente, a.idAge AS documentoAgente, a.fotAge AS fotoAgente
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
