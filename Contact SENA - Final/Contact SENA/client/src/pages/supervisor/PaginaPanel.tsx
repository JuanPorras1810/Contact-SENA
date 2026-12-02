// Dependencias del módulo
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { DatosPanel, FilaTrazabilidad } from "shared";
import { Insignia } from "../../components/ui/Insignia";
import { Boton } from "../../components/ui/Boton";
import { TablaDatos, type Columna } from "../../components/ui/TablaDatos";
import { Icono, type NombreIcono } from "../../components/ui/Icono";
import { Modal } from "../../components/ui/Modal";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { api } from "../../lib/api";
import { formatearFecha } from "../../lib/formato";
import { mensajeError } from "../../lib/validacion";

// Secciones visibles del panel
type SeccionPanel = "conectados" | "casos" | "actividades";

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

  // Genera y descarga el reporte CSV de la sección visible
  const descargarReporte = (): void => {
    if (!datos) return;
    let encabezados: string[] = [];
    let filas: string[][] = [];
    // Construye encabezados y filas según la sección activa
    if (seccion === "conectados") {
      encabezados = ["Documento", "Asesor", "Estado"];
      filas = datos.conectados.map((fila) => [fila.id, fila.nombre, "En línea"]);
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
    { clave: "agent", encabezado: "Agente", renderizar: (fila) => fila.agente },
    { clave: "typification", encabezado: "Tipificación", renderizar: (fila) => fila.tipificacion },
    { clave: "status", encabezado: "Estado", renderizar: (fila) => <Insignia tono="info">{fila.estado}</Insignia> },
    { clave: "observation", encabezado: "Observación", renderizar: (fila) => fila.observacion },
  ];

  // Columnas y contenido de la sección activa
  const columnasAgentes: Array<Columna<DatosPanel["conectados"][number]>> = [
    { clave: "doc", encabezado: "Documento", renderizar: (fila) => fila.id },
    { clave: "name", encabezado: "Asesor", renderizar: (fila) => fila.nombre },
    { clave: "state", encabezado: "Estado actual", renderizar: () => <Insignia tono="success">En línea</Insignia> },
  ];

  const columnasCasos: Array<Columna<DatosPanel["casos"][number]>> = [
    { clave: "id", encabezado: "Código", renderizar: (fila) => `#${fila.id}` },
    { clave: "created", encabezado: "Fecha Creación", renderizar: (fila) => formatearFecha(fila.creadoEn) },
    { clave: "agent", encabezado: "Asesor Encargado", renderizar: (fila) => fila.agente },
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
    { clave: "agent", encabezado: "Asesor", renderizar: (fila) => fila.agente },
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
            <section className="panel-section" aria-label="Control de agentes conectados">
              <div className="panel-section__header">
                <span className="panel-section__icon panel-section__icon--blue">
                  <Icono nombre="users" />
                </span>
                <div>
                  <h2 className="panel-section__title">Control de Agentes Conectados</h2>
                  <p className="panel-section__description">
                    Supervisa en tiempo real el estado de conexión de tus asesores para asegurar una distribución equilibrada de la carga de trabajo.
                  </p>
                </div>
              </div>
              <div className="table-wrapper">
                <TablaDatos etiqueta="Agentes conectados" claveFila={(fila) => fila.id} filas={datos.conectados} mensajeVacio="No hay agentes conectados en este momento." columnas={columnasAgentes} />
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
    </>
  );
}
