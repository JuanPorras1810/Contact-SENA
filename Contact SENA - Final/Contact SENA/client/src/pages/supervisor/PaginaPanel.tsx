// Dependencias del módulo
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { DatosPanel, EstadoAgentePanel, FilaSesionAgente, FilaTrazabilidad } from "shared";
import { Insignia } from "../../components/ui/Insignia";
import { Boton } from "../../components/ui/Boton";
import { TablaDatos, type Columna } from "../../components/ui/TablaDatos";
import { Icono, type NombreIcono } from "../../components/ui/Icono";
import { Modal } from "../../components/ui/Modal";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { IdentidadAgente } from "../../components/ui/IdentidadAgente";
import { api } from "../../lib/api";
import { duracionSegundos, formatearDuracion, formatearFecha, formatearHora, formatearSegundos } from "../../lib/formato";
import { mensajeError } from "../../lib/validacion";

// Secciones visibles del panel
type SeccionPanel = "conectados" | "casos" | "actividades";

// Filtro rápido del listado de agentes
type FiltroAgente = "todos" | EstadoAgentePanel;

// Opciones de filtro por estado del agente
const filtrosAgente: FiltroAgente[] = ["todos", "En línea", "En pausa", "Desconectado"];

// Tono de color de una tarjeta del panel
type TonoPanel = "blue" | "amber" | "purple";

// Tarjeta seleccionable que muestra una sección del panel
function TarjetaPanel({
  titulo,
  valor,
  enlace,
  icono,
  tono,
  activa,
  alSeleccionar,
}: {
  titulo: string;
  valor: ReactNode;
  enlace: string;
  icono: NombreIcono;
  tono: TonoPanel;
  activa: boolean;
  alSeleccionar: () => void;
}) {
  return (
    <button
      type="button"
      className={`panel-card panel-card--${tono}${activa ? " panel-card--active" : ""}`}
      onClick={alSeleccionar}
      aria-pressed={activa}
    >
      <span className="panel-card__header">
        <span className="panel-card__title">{titulo}</span>
        <span className={`panel-card__icon panel-card__icon--${tono}`}>
          <Icono nombre={icono} />
        </span>
      </span>
      <span className="panel-card__value">{valor}</span>
      <span className={`panel-card__link panel-card__link--${tono}`}>{enlace}</span>
    </button>
  );
}

// Panel operativo del supervisor
export function PaginaPanel() {
  const [datos, setDatos] = useState<DatosPanel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seccion, setSeccion] = useState<SeccionPanel>("conectados");
  const [trazabilidadAbierta, setTrazabilidadAbierta] = useState(false);
  const [trazabilidad, setTrazabilidad] = useState<FilaTrazabilidad[]>([]);
  const [cargandoTrazabilidad, setCargandoTrazabilidad] = useState(false);
  const [casoTrazabilidad, setCasoObjetivo] = useState<number | null>(null);
  // Filtros y búsqueda del listado de agentes
  const [filtroAgente, setFiltroAgente] = useState<FiltroAgente>("todos");
  const [busquedaAgente, setBusquedaAgente] = useState("");
  // Reloj en vivo para los contadores de la tabla
  const [ahora, setAhora] = useState(() => Date.now());
  // Historial de sesiones del agente seleccionado
  const [sesionesAbiertas, setSesionesAbiertas] = useState(false);
  const [agenteSesiones, setAgenteSesiones] = useState<DatosPanel["agentes"][number] | null>(null);
  const [sesionesAgente, setSesionesAgente] = useState<FilaSesionAgente[]>([]);
  const [cargandoSesiones, setCargandoSesiones] = useState(false);

  // Segundos transcurridos desde una fecha ISO hasta el momento actual
  const segundosDesde = (desde: string | null): number => {
    if (!desde) return 0;
    const inicio = new Date(desde.replace(" ", "T")).getTime();
    return Number.isFinite(inicio) ? Math.max(0, (ahora - inicio) / 1000) : 0;
  };

  // Segundos que el agente lleva en su estado actual
  const segundosEstado = (fila: DatosPanel["agentes"][number]): number | null => {
    if (fila.estado === "Desconectado") return null;
    if (fila.estado === "En pausa") return segundosDesde(fila.pausaIniciadaEn);
    return Math.max(0, segundosDesde(fila.iniciadoEn) - duracionSegundos(fila.tiempoPausa));
  };

  // Clase visual según el estado del agente
  const claseEstado = (estado: EstadoAgentePanel): string =>
    estado === "En línea" ? "online" : estado === "En pausa" ? "pause" : "offline";

  // Consulta los datos consolidados del panel
  const cargar = useCallback(async (): Promise<void> => {
    try {
      const carga = await api.get<DatosPanel>("/api/panel");
      setDatos(carga);
      setError(null);
    } catch (fallo) {
      setError(mensajeError(fallo));
    }
  }, []);

  // Carga inicial y refresco automático cada 30 segundos
  useEffect(() => {
    void cargar();
    // Programa el refresco automático
    const temporizador = window.setInterval(() => void cargar(), 30000);
    return () => window.clearInterval(temporizador);
  }, [cargar]);

  // Actualiza cada segundo los contadores en vivo de la sección de agentes
  useEffect(() => {
    if (seccion !== "conectados") return;
    setAhora(Date.now());
    const temporizador = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(temporizador);
  }, [seccion]);

  // Abre la trazabilidad de un caso
  const abrirTrazabilidad = async (idCaso: number): Promise<void> => {
    setCasoObjetivo(idCaso);
    setTrazabilidadAbierta(true);
    setCargandoTrazabilidad(true);
    try {
      const carga = await api.get<{ datos: FilaTrazabilidad[] }>(`/api/panel/casos/${idCaso}/trazabilidad`);
      setTrazabilidad(carga.datos);
    } catch (fallo) {
      setError(mensajeError(fallo));
      setTrazabilidad([]);
    } finally {
      setCargandoTrazabilidad(false);
    }
  };

  // Abre el historial de sesiones del día de un agente
  const abrirSesiones = async (fila: DatosPanel["agentes"][number]): Promise<void> => {
    setAgenteSesiones(fila);
    setSesionesAbiertas(true);
    setCargandoSesiones(true);
    try {
      const carga = await api.get<{ datos: FilaSesionAgente[] }>(`/api/panel/agentes/${fila.id}/sesiones`);
      setSesionesAgente(carga.datos);
    } catch (fallo) {
      setError(mensajeError(fallo));
      setSesionesAgente([]);
    } finally {
      setCargandoSesiones(false);
    }
  };

  // Genera y descarga el reporte CSV de la sección visible
  const descargarReporte = (): void => {
    if (!datos) return;
    let encabezados: string[] = [];
    let filas: string[][] = [];
    // Construye encabezados y filas según la sección activa
    if (seccion === "conectados") {
      encabezados = ["Documento", "Asesor", "Estado", "Hora de ingreso", "Tiempo en estado"];
      filas = datos.agentes.map((fila) => {
        const tiempoEstado = segundosEstado(fila);
        return [
          fila.id,
          fila.nombre,
          fila.estado,
          fila.iniciadoEn ? formatearHora(fila.iniciadoEn) : "Sin turno",
          tiempoEstado === null ? "Sin turno" : formatearSegundos(tiempoEstado),
        ];
      });
    } else if (seccion === "casos") {
      encabezados = ["Código", "Fecha Creación", "Asesor", "Cliente", "Tipificación"];
      filas = datos.casos.map((fila) => [`#${fila.id}`, formatearFecha(fila.creadoEn), fila.agente, fila.nombreCliente ?? `#${fila.idCliente}`, fila.tipificacion]);
    } else {
      encabezados = ["Código", "Asesor", "Cliente", "Campaña", "Tipificación"];
      filas = datos.actividades.map((fila) => [`#${fila.id}`, fila.agente, fila.nombreCliente ?? `#${fila.idCliente}`, fila.campana, fila.tipificacion]);
    }
    // Escapa los valores para mantener un CSV válido
    const escapar = (valor: string): string => (valor.includes(",") || valor.includes('"') || valor.includes("\n") ? `"${valor.replace(/"/g, '""')}"` : valor);
    const contenido = [encabezados, ...filas].map((fila) => fila.map(escapar).join(",")).join("\n");
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(new Blob([`\uFEFF${contenido}`], { type: "text/csv;charset=utf-8;" }));
    enlace.download = `reporte-panel-${seccion}.csv`;
    enlace.click();
    URL.revokeObjectURL(enlace.href);
  };

  if (!datos && !error) return <IndicadorCarga etiqueta="Cargando panel" />;

  // Columnas de la trazabilidad
  const columnasTrazabilidad: Array<Columna<FilaTrazabilidad>> = [
    { clave: "date", encabezado: "Fecha", renderizar: (fila) => formatearFecha(fila.fecha) },
    { clave: "time", encabezado: "Hora", renderizar: (fila) => `${fila.horaInicio} - ${fila.horaFin}` },
    {
      clave: "agent",
      encabezado: "Agente",
      renderizar: (fila) => <IdentidadAgente nombre={fila.agente} documento={fila.documentoAgente} foto={fila.fotoAgente} />,
    },
    { clave: "typification", encabezado: "Tipificación", renderizar: (fila) => fila.tipificacion },
    { clave: "status", encabezado: "Estado", renderizar: (fila) => <Insignia tono="info">{fila.estado}</Insignia> },
    { clave: "observation", encabezado: "Observación", renderizar: (fila) => fila.observacion },
  ];

  // Agentes disponibles para el listado
  const agentes = datos?.agentes ?? [];

  // Conteos por estado para las píldoras de filtro
  const conteosAgentes: Record<FiltroAgente, number> = {
    todos: agentes.length,
    "En línea": agentes.filter((fila) => fila.estado === "En línea").length,
    "En pausa": agentes.filter((fila) => fila.estado === "En pausa").length,
    Desconectado: agentes.filter((fila) => fila.estado === "Desconectado").length,
  };

  // Aplica la búsqueda y el filtro de estado al listado
  const terminoAgente = busquedaAgente.trim().toLowerCase();
  const agentesFiltrados = agentes.filter((fila) => {
    const coincideEstado = filtroAgente === "todos" || fila.estado === filtroAgente;
    const coincideTexto = !terminoAgente || `${fila.nombre} ${fila.id}`.toLowerCase().includes(terminoAgente);
    return coincideEstado && coincideTexto;
  });

  // Columnas y contenido de la sección activa
  const columnasAgentes: Array<Columna<DatosPanel["agentes"][number]>> = [
    {
      clave: "advisor",
      encabezado: "Asesor",
      className: "panel-agents__advisor",
      renderizar: (fila) => (
        <IdentidadAgente
          nombre={fila.nombre}
          documento={fila.id}
          foto={fila.foto}
          className="panel-agents__identity"
        />
      ),
    },
    {
      clave: "entry",
      encabezado: "Hora de ingreso",
      className: "panel-agents__entry",
      renderizar: (fila) =>
        fila.iniciadoEn ? <strong>{formatearHora(fila.iniciadoEn)}</strong> : <span className="muted">Sin turno</span>,
    },
    {
      clave: "state",
      encabezado: "Estado actual",
      className: "panel-agents__state",
      renderizar: (fila) => (
        <span className={`panel-agents__status panel-agents__status--${claseEstado(fila.estado)}`}>
          <span className="panel-agents__dot" aria-hidden="true" />
          {fila.estado}
        </span>
      ),
    },
    {
      clave: "time",
      encabezado: "Tiempo en estado",
      className: "panel-agents__time",
      renderizar: (fila) => {
        const segundos = segundosEstado(fila);
        return segundos === null ? (
          <span className="muted">Sin turno</span>
        ) : (
          <div className="panel-agents__stack">
            <strong className="panel-agents__live">{formatearSegundos(segundos)}</strong>
            <small>{fila.estado === "En pausa" ? "en pausa" : "trabajando"}</small>
          </div>
        );
      },
    },
    {
      clave: "actions",
      encabezado: "Acciones",
      className: "panel-agents__actions",
      renderizar: (fila) => (
        <Boton
          variante="ghost"
          icono="eye"
          className="button--icon-only"
          aria-label={`Ver historial del día de ${fila.nombre}`}
          title="Ver historial del día"
          onClick={() => void abrirSesiones(fila)}
        />
      ),
    },
  ];

  const columnasCasos: Array<Columna<DatosPanel["casos"][number]>> = [
    { clave: "id", encabezado: "Código", renderizar: (fila) => `#${fila.id}` },
    { clave: "created", encabezado: "Fecha Creación", renderizar: (fila) => formatearFecha(fila.creadoEn) },
    {
      clave: "agent",
      encabezado: "Asesor Encargado",
      renderizar: (fila) => <IdentidadAgente nombre={fila.agente} documento={fila.documentoAgente} foto={fila.fotoAgente} />,
    },
    { clave: "client", encabezado: "Cliente", renderizar: (fila) => fila.nombreCliente ?? `#${fila.idCliente}` },
    { clave: "typification", encabezado: "Tipificación", renderizar: (fila) => fila.tipificacion },
    {
      clave: "actions",
      encabezado: "Trazabilidad",
      renderizar: (fila) => (
        <Boton variante="ghost" icono="eye" onClick={() => void abrirTrazabilidad(fila.id)}>
          Ver llamadas
        </Boton>
      ),
    },
  ];

  const columnasActividades: Array<Columna<DatosPanel["actividades"][number]>> = [
    { clave: "id", encabezado: "Código", renderizar: (fila) => `#${fila.id}` },
    {
      clave: "agent",
      encabezado: "Asesor",
      renderizar: (fila) => <IdentidadAgente nombre={fila.agente} documento={fila.documentoAgente} foto={fila.fotoAgente} />,
    },
    { clave: "client", encabezado: "Cliente", renderizar: (fila) => fila.nombreCliente ?? `#${fila.idCliente}` },
    { clave: "campaign", encabezado: "Campaña", renderizar: (fila) => fila.campana },
    { clave: "typification", encabezado: "Tipificación", renderizar: (fila) => fila.tipificacion },
  ];

  return (
    <>
      <EncabezadoPagina
        titulo="Panel supervisor"
        descripcion="Estado operativo de agentes, casos abiertos y gestiones del día."
      />
      {error && <p className="alert alert--error">{error}</p>}
      {datos && (
        <>
          <button type="button" className="panel-download" onClick={descargarReporte}>
            <Icono nombre="download" />
            <span>Descargar Reporte Ejecutivo</span>
          </button>

          <div className="panel-cards">
            <TarjetaPanel
              titulo="Agentes conectados"
              valor={
                <>
                  <strong>{datos.metricas.agentesConectados}</strong> / {datos.metricas.totalAgentes}
                </>
              }
              enlace="Ver conexión"
              icono="users"
              tono="blue"
              activa={seccion === "conectados"}
              alSeleccionar={() => setSeccion("conectados")}
            />
            <TarjetaPanel
              titulo="Seguimiento de casos"
              valor={<strong>{datos.metricas.casosAbiertos}</strong>}
              enlace="Ver casos"
              icono="alert"
              tono="amber"
              activa={seccion === "casos"}
              alSeleccionar={() => setSeccion("casos")}
            />
            <TarjetaPanel
              titulo="Actividades de hoy"
              valor={
                <>
                  <strong>{datos.metricas.actividadesHoy}</strong> Gestiones
                </>
              }
              enlace="Ver bitácora"
              icono="chart"
              tono="purple"
              activa={seccion === "actividades"}
              alSeleccionar={() => setSeccion("actividades")}
            />
          </div>

          {seccion === "conectados" && (
            <section className="panel-section" aria-label="Control de agentes">
              <div className="panel-section__header">
                <span className="panel-section__icon panel-section__icon--blue">
                  <Icono nombre="users" />
                </span>
                <div>
                  <h2 className="panel-section__title">Control de Agentes</h2>
                  <p className="panel-section__description">
                    Supervisa en tiempo real el estado de conexión de tus asesores para asegurar una distribución equilibrada de la carga de trabajo.
                  </p>
                </div>
              </div>

              {/* Buscador y píldoras de filtro por estado */}
              <div className="panel-agents__toolbar">
                <div className="search-box panel-agents__search">
                  <Icono nombre="search" className="search-box__icon" />
                  <input
                    className="input search-box__input"
                    name="busquedaAgente"
                    autoComplete="off"
                    placeholder="Buscar por nombre o documento…"
                    aria-label="Buscar agente"
                    value={busquedaAgente}
                    onChange={(evento) => setBusquedaAgente(evento.target.value)}
                  />
                </div>
                <div className="panel-agents__filters" role="group" aria-label="Filtrar por estado">
                  {filtrosAgente.map((filtro) => (
                    <button
                      key={filtro}
                      type="button"
                      className={`panel-agents__filter${filtroAgente === filtro ? " panel-agents__filter--active" : ""}`}
                      aria-pressed={filtroAgente === filtro}
                      onClick={() => setFiltroAgente(filtro)}
                    >
                      {filtro !== "todos" && (
                        <span className={`panel-agents__dot panel-agents__dot--${claseEstado(filtro)}`} aria-hidden="true" />
                      )}
                      {filtro === "todos" ? "Todos" : filtro}
                      <span className="panel-agents__filter-count">{conteosAgentes[filtro]}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="table-wrapper panel-agents__table">
                <TablaDatos
                  etiqueta="Agentes"
                  claveFila={(fila) => fila.id}
                  filas={agentesFiltrados}
                  mensajeVacio="No hay asesores que coincidan con el filtro."
                  columnas={columnasAgentes}
                />
              </div>
            </section>
          )}

          {seccion === "casos" && (
            <section className="panel-section" aria-label="Casos pendientes">
              <div className="panel-section__header">
                <span className="panel-section__icon panel-section__icon--amber">
                  <Icono nombre="alert" />
                </span>
                <div>
                  <h2 className="panel-section__title">Casos Pendientes</h2>
                  <p className="panel-section__description">
                    Historial y seguimiento de solicitudes pendientes. Prioriza las respuestas según el nivel de urgencia.
                  </p>
                </div>
              </div>
              <div className="table-wrapper">
                <TablaDatos etiqueta="Casos abiertos" claveFila={(fila) => fila.id} filas={datos.casos} mensajeVacio="No hay casos abiertos." columnas={columnasCasos} />
              </div>
            </section>
          )}

          {seccion === "actividades" && (
            <section className="panel-section" aria-label="Bitácora de actividades">
              <div className="panel-section__header">
                <span className="panel-section__icon panel-section__icon--purple">
                  <Icono nombre="chart" />
                </span>
                <div>
                  <h2 className="panel-section__title">Bitácora de Actividades</h2>
                  <p className="panel-section__description">
                    Consolidado de las gestiones, interacciones y llamadas realizadas durante la jornada actual.
                  </p>
                </div>
              </div>
              <div className="table-wrapper">
                <TablaDatos etiqueta="Actividad reciente" claveFila={(fila) => fila.id} filas={datos.actividades} mensajeVacio="Aún no hay gestiones registradas hoy." columnas={columnasActividades} />
              </div>
            </section>
          )}
        </>
      )}

      <Modal
        abierto={trazabilidadAbierta}
        titulo={`Trazabilidad del caso ${casoTrazabilidad ? `#${casoTrazabilidad}` : ""}`}
        alCerrar={() => setTrazabilidadAbierta(false)}
        ancho
      >
        {cargandoTrazabilidad ? (
          <IndicadorCarga etiqueta="Cargando trazabilidad" />
        ) : (
          <TablaDatos
            etiqueta="Trazabilidad del caso"
            claveFila={(fila) => fila.id}
            filas={trazabilidad}
            mensajeVacio="El caso no tiene interacciones registradas."
            columnas={columnasTrazabilidad}
          />
        )}
      </Modal>

      <Modal
        abierto={sesionesAbiertas}
        titulo={`Historial del día${agenteSesiones ? ` · ${agenteSesiones.nombre}` : ""}`}
        alCerrar={() => setSesionesAbiertas(false)}
        ancho
      >
        {cargandoSesiones ? (
          <IndicadorCarga etiqueta="Cargando historial" />
        ) : (
          <TablaDatos
            etiqueta="Sesiones del agente"
            claveFila={(fila) => fila.codigo}
            filas={sesionesAgente}
            mensajeVacio="El agente no tiene sesiones registradas hoy."
            columnas={[
              { clave: "start", encabezado: "Ingreso", renderizar: (fila) => formatearHora(fila.iniciadoEn) },
              {
                clave: "end",
                encabezado: "Cierre",
                renderizar: (fila) => (fila.finalizadoEn ? formatearHora(fila.finalizadoEn) : <span className="muted">En curso</span>),
              },
              { clave: "total", encabezado: "Tiempo total", renderizar: (fila) => formatearDuracion(fila.tiempoTotal) },
              { clave: "pause", encabezado: "Tiempo de pausa", renderizar: (fila) => formatearDuracion(fila.tiempoPausa) },
              {
                clave: "status",
                encabezado: "Estado",
                renderizar: (fila) => (
                  <Insignia tono={fila.finalizadoEn ? "neutral" : "success"}>
                    {fila.finalizadoEn ? "Cerrada" : "Activa"}
                  </Insignia>
                ),
              },
            ]}
          />
        )}
      </Modal>
    </>
  );
}
