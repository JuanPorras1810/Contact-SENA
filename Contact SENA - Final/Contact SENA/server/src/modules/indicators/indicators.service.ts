import type { FilaIndicador, ConsultaIndicador } from "shared";
import { consultarFilas } from "../../config/database";

// Resumen global de indicadores
export interface ResumenIndicador {
  llamadas: number;
  contactos: number;
  efectivas: number;
}

// Calcula indicadores por agente y fecha
export const obtenerIndicadores = async (query: ConsultaIndicador): Promise<{ filas: FilaIndicador[]; resumen: ResumenIndicador }> => {
  const condiciones: string[] = [];
  const params: unknown[] = [];
  if (query.inicio) {
    condiciones.push("i.fecInt >= ?");
    params.push(query.inicio);
  }
  if (query.fin) {
    condiciones.push("i.fecInt <= ?");
    params.push(query.fin);
  }
  // Compone la cláusula de filtros
  const donde = condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "";

  const filas = await consultarFilas<FilaIndicador>(
    `SELECT i.fecInt AS fecha, a.idAge AS idAgente, a.nomAge AS agente, a.fotAge AS fotoAgente,
            COUNT(i.codInt) AS llamadas,
            SUM(e.nomEstCas IN ('Efectivo', 'En proceso')) AS contactos,
            SUM(e.nomEstCas = 'Efectivo') AS efectivas,
            SUM(e.nomEstCas = 'En proceso') AS enProceso,
            SUM(e.nomEstCas = 'Sin gestión') AS sinGestionar,
            COALESCE(SUM(TIME_TO_SEC(i.tieProInt)), 0) AS segundosConversacion,
            COALESCE(ROUND(SUM(TIME_TO_SEC(i.tieProInt)) / NULLIF(COUNT(i.codInt), 0), 0), 0) AS segundosTmo,
            COALESCE((SELECT SUM(GREATEST(0, TIMESTAMPDIFF(SECOND, r.fecHoraIniRegAge, COALESCE(r.fecHoraCieRegAge, NOW()))))
                      FROM registroAgente r
                      WHERE r.idAgeRegAge = a.idAge AND DATE(r.fecHoraIniRegAge) = i.fecInt), 0) AS segundosAdherencia,
            (SELECT COUNT(*) FROM caso cs JOIN interaccion ci ON ci.codInt = cs.codIntCas
               JOIN baseDatosAsesor cba ON cba.conAse = ci.conAseInt
               WHERE cba.idAgeAse = a.idAge AND cs.cerCas = TRUE AND cs.fecCieCas = i.fecInt) AS casosCerrados,
            (SELECT COUNT(*) FROM caso cs JOIN interaccion ci ON ci.codInt = cs.codIntCas
               JOIN baseDatosAsesor cba ON cba.conAse = ci.conAseInt
               WHERE cba.idAgeAse = a.idAge AND cs.cerCas = FALSE AND DATE(cs.fecIniCas) = i.fecInt) AS casosSeguimiento
     FROM interaccion i
     INNER JOIN baseDatosAsesor ba ON ba.conAse = i.conAseInt
     INNER JOIN agente a ON a.idAge = ba.idAgeAse
     INNER JOIN tipificacion stateTip ON stateTip.codTip = i.codTipInt
     INNER JOIN estadoCaso e ON e.idEstCas = stateTip.idEstCasTip
     ${donde}
     GROUP BY i.fecInt, a.idAge, a.nomAge, a.fotAge
     ORDER BY i.fecInt DESC, a.nomAge`,
    params,
  );

  // Consulta las tipificaciones del rango
  const tipificaciones = await consultarFilas<{
    fecha: string;
    idAgente: string;
    nombre: string;
    efectivas: number;
    enProceso: number;
    sinGestionar: number;
  }>(
    `SELECT i.fecInt AS fecha, a.idAge AS idAgente, t.nomTip AS nombre,
            SUM(e.nomEstCas = 'Efectivo') AS efectivas,
            SUM(e.nomEstCas = 'En proceso') AS enProceso,
            SUM(e.nomEstCas = 'Sin gestión') AS sinGestionar
     FROM interaccion i
     INNER JOIN baseDatosAsesor ba ON ba.conAse = i.conAseInt
     INNER JOIN agente a ON a.idAge = ba.idAgeAse
     INNER JOIN tipificacion t ON t.codTip = i.codTipInt
     INNER JOIN estadoCaso e ON e.idEstCas = t.idEstCasTip
     ${donde}
     GROUP BY i.fecInt, a.idAge, t.codTip, t.nomTip
     ORDER BY t.nomTip`,
    params,
  );

  for (const fila of filas) {
    fila.llamadas = Number(fila.llamadas || 0);
    fila.contactos = Number(fila.contactos || 0);
    fila.efectivas = Number(fila.efectivas || 0);
    fila.enProceso = Number(fila.enProceso || 0);
    fila.sinGestionar = Number(fila.sinGestionar || 0);
    fila.segundosConversacion = Number(fila.segundosConversacion || 0);
    fila.segundosTmo = Number(fila.segundosTmo || 0);
    fila.segundosAdherencia = Number(fila.segundosAdherencia || 0);
    fila.casosCerrados = Number(fila.casosCerrados || 0);
    fila.casosSeguimiento = Number(fila.casosSeguimiento || 0);
    fila.tipificaciones = tipificaciones.filter(
      (elemento) =>
        String(elemento.idAgente) === String(fila.idAgente) && String(elemento.fecha).slice(0, 10) === String(fila.fecha).slice(0, 10),
    );
  }

  // Suma los totales del resumen
  const resumen = filas.reduce<ResumenIndicador>(
    (total, fila) => ({
      llamadas: total.llamadas + fila.llamadas,
      contactos: total.contactos + fila.contactos,
      efectivas: total.efectivas + fila.efectivas,
    }),
    { llamadas: 0, contactos: 0, efectivas: 0 },
  );

  return { filas, resumen };
};
