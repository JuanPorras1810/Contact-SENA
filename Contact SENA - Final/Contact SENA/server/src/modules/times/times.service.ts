import type { ConsultaTiempo, FilaTiempo } from "shared";
import { consultarFilas } from "../../config/database";
import { formatearFecha, formatearDuracion, formatearHora } from "../../utils/dates";
import { listarPausasActivas } from "../auth/auth.service";

// Fila cruda del registro de tiempos
interface FilaTiempoCruda {
  codigo: number;
  idUsuario: string;
  nombre: string;
  foto: string | null;
  iniciadoEn: string;
  finalizadoEn: string | null;
  tiempoTotal: string | null;
  tiempoPausa: string | null;
}

// Construye los filtros comunes del registro de tiempos
const construirFiltros = (query: ConsultaTiempo, alias = "r", columnaUsuario = "idAgeRegAge", aliasNombre = "a"): { donde: string; params: unknown[] } => {
  const condiciones: string[] = [];
  const params: unknown[] = [];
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

// Convierte una duración HH:MM:SS a segundos
const segundosDuracion = (valor: string | null | undefined): number => {
  if (!valor) return 0;
  const [horas = "0", minutos = "0", segundos = "0"] = String(valor).split(":");
  return Number(horas) * 3600 + Number(minutos) * 60 + Number(segundos);
};

// Transforma una fila cruda al formato de presentación
const transformarTiempo = (fila: FilaTiempoCruda, pausaActivaSegundos = 0): FilaTiempo => {
  const tiempoTotal =
    fila.tiempoTotal ||
    (fila.finalizadoEn
      ? null
      : formatearDuracion(Math.max(0, Math.floor((Date.now() - new Date(fila.iniciadoEn).getTime()) / 1000))));
  // Suma la pausa en curso al tiempo de pausas acumulado
  const pausaAcumulada = segundosDuracion(fila.tiempoPausa) + (fila.finalizadoEn ? 0 : pausaActivaSegundos);
  return {
    ...fila,
    fecha: formatearFecha(fila.iniciadoEn),
    horaInicio: formatearHora(String(fila.iniciadoEn).slice(11)),
    horaFin: fila.finalizadoEn ? formatearHora(String(fila.finalizadoEn).slice(11)) : null,
    activo: !fila.finalizadoEn,
    tiempoPausa: formatearDuracion(pausaAcumulada),
    tiempoTotal,
  };
};

// Lista los tiempos de todos los agentes
export const listarTiemposAgente = async (query: ConsultaTiempo): Promise<FilaTiempo[]> => {
  const { donde, params } = construirFiltros(query);
  const filas = await consultarFilas<FilaTiempoCruda>(
    `SELECT r.codRegAge AS codigo, r.idAgeRegAge AS idUsuario, a.nomAge AS nombre, a.fotAge AS foto,
            r.fecHoraIniRegAge AS iniciadoEn, r.fecHoraCieRegAge AS finalizadoEn,
            r.tieTotRegAge AS tiempoTotal, r.tiempoPausaRegAge AS tiempoPausa
     FROM registroAgente r
     INNER JOIN agente a ON a.idAge = r.idAgeRegAge
     ${donde} ORDER BY r.fecHoraIniRegAge DESC`,
    params,
  );
  // Consulta las pausas activas de los agentes
  const pausas = new Map(
    listarPausasActivas()
      .filter((pausa) => pausa.rol === "agente")
      .map((pausa) => [pausa.id, pausa.iniciadoEn]),
  );
  return filas.map((fila) => {
    const pausa = !fila.finalizadoEn ? pausas.get(fila.idUsuario) : undefined;
    const segundos = pausa ? Math.max(0, (Date.now() - new Date(pausa).getTime()) / 1000) : 0;
    return transformarTiempo(fila, segundos);
  });
};

// Lista el registro de tiempos del supervisor autenticado
export const listarTiemposSupervisor = async (query: ConsultaTiempo, idSupervisor: string): Promise<FilaTiempo[]> => {
  const condiciones = ["r.idSupRegSup = ?"];
  const params: unknown[] = [idSupervisor];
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
  const filas = await consultarFilas<FilaTiempoCruda>(
    `SELECT r.codRegSup AS codigo, r.idSupRegSup AS idUsuario, s.nomSup AS nombre, s.fotSup AS foto,
            r.fecHoraIniRegSup AS iniciadoEn, r.fecHoraCieRegSup AS finalizadoEn,
            r.tieTotRegSup AS tiempoTotal, r.tiempoPausaRegSup AS tiempoPausa
     FROM registroSupervisor r
     INNER JOIN supervisor s ON s.idSup = r.idSupRegSup
     WHERE ${condiciones.join(" AND ")}
     ORDER BY r.fecHoraIniRegSup DESC`,
    params,
  );
  // Consulta las pausas activas de supervisores
  const pausas = new Map(
    listarPausasActivas()
      .filter((pausa) => pausa.rol === "supervisor")
      .map((pausa) => [pausa.id, pausa.iniciadoEn]),
  );
  return filas.map((fila) => {
    const pausa = !fila.finalizadoEn ? pausas.get(fila.idUsuario) : undefined;
    const segundos = pausa ? Math.max(0, (Date.now() - new Date(pausa).getTime()) / 1000) : 0;
    return transformarTiempo(fila, segundos);
  });
};
