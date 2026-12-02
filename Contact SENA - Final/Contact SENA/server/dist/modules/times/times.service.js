import { consultarFilas } from "../../config/database";
import { formatearFecha, formatearDuracion, formatearHora } from "../../utils/dates";
// Construye los filtros comunes del registro de tiempos
const construirFiltros = (query, alias = "r", columnaUsuario = "idAgeRegAge", aliasNombre = "a") => {
    const condiciones = [];
    const params = [];
    if (query.inicio) {
        condiciones.push(`DATE(${alias}.fecHoraIniRegAge) >= ?`);
        params.push(query.inicio);
    }
    if (query.fin) {
        condiciones.push(`DATE(${alias}.fecHoraIniRegAge) <= ?`);
        params.push(query.fin);
    }
    if (query.idAgente && query.idAgente !== "all") {
        condiciones.push(`${alias}.${columnaUsuario} = ?`);
        params.push(query.idAgente);
    }
    if (query.busqueda) {
        condiciones.push(`(${aliasNombre}.nomAge LIKE ? OR ${aliasNombre}.idAge LIKE ?)`);
        params.push(`%${query.busqueda}%`, `%${query.busqueda}%`);
    }
    return { donde: condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "", params };
};
// Transforma una fila cruda al formato de presentación
const transformarTiempo = (fila) => {
    const tiempoTotal = fila.tiempoTotal ||
        (fila.finalizadoEn
            ? null
            : formatearDuracion(Math.max(0, Math.floor((Date.now() - new Date(fila.iniciadoEn).getTime()) / 1000))));
    return {
        ...fila,
        fecha: formatearFecha(fila.iniciadoEn),
        horaInicio: formatearHora(String(fila.iniciadoEn).slice(11)),
        horaFin: fila.finalizadoEn ? formatearHora(String(fila.finalizadoEn).slice(11)) : null,
        activo: !fila.finalizadoEn,
        tiempoPausa: fila.tiempoPausa || "00:00:00",
        tiempoTotal,
    };
};
// Lista los tiempos de todos los agentes
export const listarTiemposAgente = async (query) => {
    const { donde, params } = construirFiltros(query);
    const filas = await consultarFilas(`SELECT r.codRegAge AS codigo, r.idAgeRegAge AS idUsuario, a.nomAge AS nombre,
            r.fecHoraIniRegAge AS iniciadoEn, r.fecHoraCieRegAge AS finalizadoEn,
            r.tieTotRegAge AS tiempoTotal, r.tiempoPausaRegAge AS tiempoPausa
     FROM registroAgente r
     INNER JOIN agente a ON a.idAge = r.idAgeRegAge
     ${donde} ORDER BY r.fecHoraIniRegAge DESC`, params);
    return filas.map(transformarTiempo);
};
// Lista el registro de tiempos del supervisor autenticado
export const listarTiemposSupervisor = async (query, idSupervisor) => {
    const condiciones = ["r.idSupRegSup = ?"];
    const params = [idSupervisor];
    if (query.inicio) {
        condiciones.push("DATE(r.fecHoraIniRegSup) >= ?");
        params.push(query.inicio);
    }
    if (query.fin) {
        condiciones.push("DATE(r.fecHoraIniRegSup) <= ?");
        params.push(query.fin);
    }
    if (query.busqueda) {
        condiciones.push("(s.nomSup LIKE ? OR s.idSup LIKE ?)");
        params.push(`%${query.busqueda}%`, `%${query.busqueda}%`);
    }
    // Consulta los tiempos con los filtros aplicados
    const filas = await consultarFilas(`SELECT r.codRegSup AS codigo, r.idSupRegSup AS idUsuario, s.nomSup AS nombre,
            r.fecHoraIniRegSup AS iniciadoEn, r.fecHoraCieRegSup AS finalizadoEn,
            r.tieTotRegSup AS tiempoTotal, r.tiempoPausaRegSup AS tiempoPausa
     FROM registroSupervisor r
     INNER JOIN supervisor s ON s.idSup = r.idSupRegSup
     WHERE ${condiciones.join(" AND ")}
     ORDER BY r.fecHoraIniRegSup DESC`, params);
    return filas.map(transformarTiempo);
};
//# sourceMappingURL=times.service.js.map