import type { CasoHistorial, ContactoHistorial, ConsultaHistorial, FilaTrazabilidad } from "shared";
import { consultarFilas } from "../../config/database";

// Construye filtros opcionales de agente y fechas
const construirFiltros = (
  idAgente: string | undefined,
  filtros: ConsultaHistorial,
  alias = "i",
  columnaFecha = "fecInt",
): { donde: string; params: unknown[] } => {
  const condiciones: string[] = [];
  const params: unknown[] = [];
  if (idAgente) {
    condiciones.push("a.idAge = ?");
    params.push(idAgente);
  }
  if (filtros.inicio) {
    condiciones.push(`${alias}.${columnaFecha} >= ?`);
    params.push(filtros.inicio);
  }
  if (filtros.fin) {
    condiciones.push(`${alias}.${columnaFecha} <= ?`);
    params.push(filtros.fin);
  }
  return { donde: condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "", params };
};

// Lista las interacciones del historial
export const listarContactosHistorial = async (idAgente: string | undefined, filtros: ConsultaHistorial): Promise<ContactoHistorial[]> => {
  const { donde, params } = construirFiltros(idAgente, filtros);
  return consultarFilas<ContactoHistorial>(
    `SELECT i.codInt AS id, i.fecInt AS fecha, i.motInt AS motivo, ca.nomCam AS campana,
            i.obsInt AS observacion, i.tieProInt AS duracion, c.conCli AS idCliente, c.nomCli AS nombreCliente,
            c.codCamCli AS idCampana, t.nomTip AS tipificacion, e.nomEstCas AS estado,
            a.idAge AS idAgente, a.nomAge AS agente, a.fotAge AS fotoAgente
     FROM interaccion i
     INNER JOIN baseDatosAsesor ba ON ba.conAse = i.conAseInt
     INNER JOIN agente a ON a.idAge = ba.idAgeAse
     INNER JOIN baseDatosCliente c ON c.conCli = i.conCliInt
     INNER JOIN campana ca ON ca.codCam = c.codCamCli
     INNER JOIN tipificacion t ON t.codTip = i.codTipInt
     INNER JOIN estadoCaso e ON e.idEstCas = t.idEstCasTip
     ${donde} ORDER BY i.codInt DESC`,
    params,
  );
};

// Lista los casos del historial
export const listarCasosHistorial = async (idAgente: string | undefined, filtros: ConsultaHistorial): Promise<CasoHistorial[]> => {
  const { donde, params } = construirFiltros(idAgente, filtros, "c", "fecIniCas");
  return consultarFilas<CasoHistorial>(
    `SELECT c.codCas AS id, c.fecIniCas AS fechaInicio, c.fecCieCas AS fechaFin, c.cerCas AS casoCerrado,
            latest.obsInt AS ultimaObservacion, latestTip.nomTip AS tipificacion, cam.nomCam AS campana,
            a.idAge AS idAgente, a.nomAge AS agente, a.fotAge AS fotoAgente, cli.conCli AS idCliente, cli.nomCli AS nombreCliente,
            cli.codCamCli AS idCampana
     FROM caso c
     INNER JOIN interaccion i ON i.codInt = c.codIntCas
     INNER JOIN baseDatosCliente cli ON cli.conCli = i.conCliInt
     INNER JOIN campana cam ON cam.codCam = cli.codCamCli
     INNER JOIN baseDatosAsesor ba ON ba.conAse = i.conAseInt
     INNER JOIN agente a ON a.idAge = ba.idAgeAse
     LEFT JOIN interaccion latest ON latest.codInt = (
       SELECT MAX(lastInt.codInt) FROM interaccion lastInt WHERE lastInt.conCliInt = i.conCliInt
     )
     LEFT JOIN tipificacion latestTip ON latestTip.codTip = latest.codTipInt
     ${donde} ORDER BY c.codCas DESC`,
    params,
  );
};

// Lista la trazabilidad completa de un caso
export const listarTrazabilidadCaso = async (idCaso: number, idAgente: string, rol: string): Promise<FilaTrazabilidad[]> => {
  const condiciones = ["cs.codCas = ?"];
  const params: unknown[] = [idCaso];
  if (rol === "agente") {
    condiciones.push("baOrigen.idAgeAse = ?");
    params.push(idAgente);
  }
  return consultarFilas<FilaTrazabilidad>(
    `SELECT i.codInt AS id, i.fecInt AS fecha, i.horIniInt AS horaInicio, i.horFinInt AS horaFin,
            i.tieProInt AS duracion, i.obsInt AS observacion, t.nomTip AS tipificacion,
            e.nomEstCas AS estado, a.nomAge AS agente, a.idAge AS documentoAgente, a.fotAge AS fotoAgente
     FROM caso cs
     INNER JOIN interaccion origen ON origen.codInt = cs.codIntCas
     INNER JOIN baseDatosAsesor baOrigen ON baOrigen.conAse = origen.conAseInt
     INNER JOIN interaccion i ON i.conCliInt = origen.conCliInt AND i.codInt >= origen.codInt
     INNER JOIN tipificacion t ON t.codTip = i.codTipInt
     INNER JOIN estadoCaso e ON e.idEstCas = t.idEstCasTip
     INNER JOIN baseDatosAsesor ba ON ba.conAse = i.conAseInt
     INNER JOIN agente a ON a.idAge = ba.idAgeAse
     WHERE ${condiciones.join(" AND ")}
     ORDER BY i.fecInt ASC, i.horIniInt ASC, i.codInt ASC`,
    params,
  );
};
