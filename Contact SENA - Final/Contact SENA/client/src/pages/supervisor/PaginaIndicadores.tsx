// Dependencias del módulo
import { useCallback, useEffect, useRef, useState } from "react";
import type { FilaAsesor, FilaIndicador } from "shared";
import { Boton } from "../../components/ui/Boton";
import { Icono } from "../../components/ui/Icono";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { CampoTexto } from "../../components/ui/CampoFormulario";
import { Modal } from "../../components/ui/Modal";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { IdentidadAgente } from "../../components/ui/IdentidadAgente";
import { api } from "../../lib/api";
import { formatearFecha, formatearSegundos, hoy } from "../../lib/formato";
import { mensajeError } from "../../lib/validacion";

// Resumen de indicadores
interface ResumenIndicador {
  llamadas: number;
  contactos: number;
  efectivas: number;
}

// Página de indicadores del supervisor
export function PaginaIndicadores() {
  const [inicio, setInicio] = useState(hoy());
  const [fin, setFin] = useState(hoy());
  const [filas, setFilas] = useState<FilaIndicador[]>([]);
  const [agentes, setAgentes] = useState<FilaAsesor[]>([]);
  const [resumen, setResumen] = useState<ResumenIndicador>({ llamadas: 0, contactos: 0, efectivas: 0 });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Criterio y selección exacta del agente en el filtro
  const [busquedaAgente, setBusquedaAgente] = useState("");
  const [agenteSeleccionadoId, setAgenteSeleccionadoId] = useState("");
  const [sugerenciaAbierta, setSugerenciaAbierta] = useState(false);
  const refBuscadorAgente = useRef<HTMLDivElement>(null);
  // Fila activa para mostrar el detalle completo del indicador
  const [filaDetalle, setFilaDetalle] = useState<FilaIndicador | null>(null);

  // Consulta los indicadores del rango seleccionado
  const cargar = useCallback(async (from: string, to: string): Promise<void> => {
    setCargando(true);
    try {
      const carga = await api.get<{ datos: FilaIndicador[]; resumen: ResumenIndicador }>("/api/indicadores", {
        inicio: from,
        fin: to,
      });
      setFilas(carga.datos);
      setResumen(carga.resumen);
      setError(null);
    } catch (fallo) {
      setError(mensajeError(fallo));
    } finally {
      setCargando(false);
    }
  }, []);

  // Carga el directorio de agentes para sugerir filtros
  const cargarAgentes = useCallback(async (): Promise<void> => {
    try {
      const carga = await api.get<{ datos: FilaAsesor[] }>("/api/asesores");
      setAgentes([...new Map(carga.datos.map((agente) => [String(agente.id), agente])).values()]);
    } catch (fallo) {
      setError(mensajeError(fallo));
    }
  }, []);

  // Consulta los indicadores cada vez que cambia el rango de fechas
  useEffect(() => {
    void cargar(inicio, fin);
  }, [cargar, inicio, fin]);

  // Carga una vez los agentes disponibles
  useEffect(() => {
    void cargarAgentes();
  }, [cargarAgentes]);

  // Cierra las sugerencias al hacer clic fuera o pulsar Escape
  useEffect(() => {
    if (!sugerenciaAbierta) return;
    // Cierra al pulsar fuera del buscador
    const alPulsar = (evento: MouseEvent): void => {
      if (!refBuscadorAgente.current?.contains(evento.target as Node)) setSugerenciaAbierta(false);
    };
    // Cierra con la tecla Escape
    const alTeclar = (evento: KeyboardEvent): void => {
      if (evento.key === "Escape") setSugerenciaAbierta(false);
    };
    document.addEventListener("mousedown", alPulsar);
    document.addEventListener("keydown", alTeclar);
    return () => {
      document.removeEventListener("mousedown", alPulsar);
      document.removeEventListener("keydown", alTeclar);
    };
  }, [sugerenciaAbierta]);

  // Filtra sugerencias y filas por código o nombre del agente
  const terminoAgente = busquedaAgente.trim().toLowerCase();
  const sugerenciasAgente = agentes
    .filter((agente) => `${agente.id} ${agente.nombre}`.toLowerCase().includes(terminoAgente))
    .slice(0, 8);
  const filasFiltradas = filas.filter((fila) =>
    agenteSeleccionadoId
      ? String(fila.idAgente) === agenteSeleccionadoId
      : !terminoAgente || `${fila.idAgente} ${fila.agente}`.toLowerCase().includes(terminoAgente),
  );

  // Aplica una selección exacta de agente al filtro
  const seleccionarAgente = (agente: FilaAsesor): void => {
    setBusquedaAgente(`${agente.id} - ${agente.nombre}`);
    setAgenteSeleccionadoId(String(agente.id));
    setSugerenciaAbierta(false);
  };

  // Abre el detalle de una fila de indicadores
  const abrirDetalle = (fila: FilaIndicador): void => setFilaDetalle(fila);

  // Cuenta las gestiones tipificadas en el detalle activo
  const totalGestionesDetalle = filaDetalle?.tipificaciones.reduce(
    (total, elemento) => total + elemento.efectivas + elemento.enProceso + elemento.sinGestionar,
    0,
  ) ?? 0;

  return (
    <>
      <EncabezadoPagina titulo="Indicadores" descripcion="Productividad y adherencia por agente y fecha." />
      {error && <p className="alert alert--error">{error}</p>}

      {/* Resumen de productividad primero, como en la pantalla anterior */}
      <div className="metric-grid metric-grid--three">
        <article className="metric">
          <div>
            <p className="metric__label">Llamadas realizadas</p>
            <p className="metric__value">{resumen.llamadas}</p>
          </div>
        </article>
        <article className="metric">
          <div>
            <p className="metric__label">Contactos</p>
            <p className="metric__value">{resumen.contactos}</p>
          </div>
        </article>
        <article className="metric">
          <div>
            <p className="metric__label">Contactos efectivos</p>
            <p className="metric__value">{resumen.efectivas}</p>
          </div>
        </article>
      </div>

      <Tarjeta>
        {/* Filtros por rango de fechas y agente dentro del panel de resultados */}
        <div className="filters indicator-filters">
          <CampoTexto
            etiqueta="Fecha desde"
            id="indicators-start"
            nombre="fechaDesdeIndicadores"
            type="date"
            valor={inicio}
            onChange={(evento) => setInicio(evento.target.value)}
          />
          <CampoTexto
            etiqueta="Fecha hasta"
            id="indicators-end"
            nombre="fechaHastaIndicadores"
            type="date"
            valor={fin}
            onChange={(evento) => setFin(evento.target.value)}
          />
          <div className="search-box indicator-agent-filter" ref={refBuscadorAgente}>
            <Icono nombre="search" className="search-box__icon" />
            <input
              className="input search-box__input"
              name="busquedaAgenteIndicadores"
              autoComplete="off"
              placeholder="Buscar agente por código o nombre…"
              value={busquedaAgente}
              onChange={(evento) => {
                setAgenteSeleccionadoId("");
                setBusquedaAgente(evento.target.value);
              }}
              onFocus={() => setSugerenciaAbierta(true)}
              aria-label="Buscar agente por código o nombre"
              aria-expanded={sugerenciaAbierta && sugerenciasAgente.length > 0}
              aria-controls="indicator-agent-suggestions"
              role="combobox"
              aria-autocomplete="list"
            />
            {sugerenciaAbierta && sugerenciasAgente.length > 0 && (
              <div id="indicator-agent-suggestions" className="autocomplete-suggestions" role="listbox" aria-label="Agentes sugeridos">
                {sugerenciasAgente.map((agente) => (
                  <button
                    type="button"
                    key={agente.id}
                    className="autocomplete-suggestion"
                    role="option"
                    aria-selected={agenteSeleccionadoId === String(agente.id)}
                    onMouseDown={(evento) => evento.preventDefault()}
                    onClick={() => seleccionarAgente(agente)}
                  >
                    <strong>{agente.id}</strong> · {agente.nombre}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <p className="toolbar__count list-count">
          {filasFiltradas.length} {filasFiltradas.length === 1 ? "resultado" : "resultados"}
        </p>

        {cargando ? (
          <IndicadorCarga etiqueta="Calculando indicadores" />
        ) : (
          <TablaDatos
            className="tabla-indicadores"
            etiqueta="Indicadores por agente"
            claveFila={(fila) => `${fila.fecha}-${fila.idAgente}`}
            filas={filasFiltradas}
            mensajeVacio="No hay indicadores para los filtros seleccionados."
            columnas={[
              { clave: "date", encabezado: "Fecha", className: "indicadores__fecha", renderizar: (fila) => formatearFecha(fila.fecha) },
              {
                clave: "agent",
                encabezado: "Agente",
                className: "indicadores__agente",
                renderizar: (fila) => (
                  <IdentidadAgente nombre={fila.agente} documento={fila.idAgente} foto={fila.fotoAgente} />
                ),
              },
              { clave: "calls", encabezado: "Llamadas realizadas", className: "indicadores__llamadas", renderizar: (fila) => fila.llamadas },
              { clave: "adherence", encabezado: "Adherencia al turno", className: "indicadores__duracion", renderizar: (fila) => formatearSegundos(fila.segundosAdherencia) },
              { clave: "connection", encabezado: "Tiempo de conexión", className: "indicadores__duracion", renderizar: (fila) => formatearSegundos(fila.segundosConversacion) },
              { clave: "tmo", encabezado: "TMO", className: "indicadores__tmo", renderizar: (fila) => formatearSegundos(fila.segundosTmo) },
              {
                clave: "actions",
                encabezado: "Acciones",
                className: "indicadores__acciones",
                // Acción de detalle con solo el icono del ojo
                renderizar: (fila) => (
                  <Boton
                    variante="ghost"
                    icono="eye"
                    className="button--icon-only"
                    aria-label={`Ver detalle de ${fila.agente}`}
                    title="Ver detalle del agente"
                    onClick={() => abrirDetalle(fila)}
                  />
                ),
              },
            ]}
          />
        )}
      </Tarjeta>

      <Modal
        abierto={filaDetalle !== null}
        titulo="Detalle del agente"
        alCerrar={() => setFilaDetalle(null)}
        ancho
      >
        {filaDetalle && (
          <div className="indicator-detail">
            <section className="indicator-detail-section">
              <h3>Información del agente</h3>
              <div className="indicator-detail-meta">
                <p>Fecha: {formatearFecha(filaDetalle.fecha)}</p>
                <strong>{filaDetalle.idAgente} · {filaDetalle.agente}</strong>
              </div>
            </section>
            <section className="indicator-detail-section">
              <h3>Tiempos del turno</h3>
              <div className="indicator-detail-times">
                <div><strong>{formatearSegundos(filaDetalle.segundosAdherencia)}</strong><small>Adherencia al turno</small></div>
                <div><strong>{formatearSegundos(filaDetalle.segundosConversacion)}</strong><small>Tiempo de conexión</small></div>
                <div><strong>{formatearSegundos(filaDetalle.segundosTmo)}</strong><small>TMO</small></div>
              </div>
            </section>
            <section className="indicator-detail-section">
              <div className="indicator-detail-heading">
                <h3>Tipificaciones utilizadas</h3>
                <span>Total: {filaDetalle.tipificaciones.length} {filaDetalle.tipificaciones.length === 1 ? "tipificación" : "tipificaciones"}</span>
              </div>
              {filaDetalle.tipificaciones.length === 0 ? (
                <p className="muted">No hay tipificaciones para mostrar.</p>
              ) : (
                <ul className="indicator-typification-list">
                  {filaDetalle.tipificaciones.map((elemento) => {
                    const cantidad = elemento.efectivas + elemento.enProceso + elemento.sinGestionar;
                    const porcentaje = totalGestionesDetalle ? Math.round((cantidad / totalGestionesDetalle) * 100) : 0;
                    const estado = elemento.efectivas > 0 ? "Efectiva" : elemento.enProceso > 0 ? "En proceso" : "Sin gestión";
                    const claseEstado = elemento.efectivas > 0 ? "effective" : elemento.enProceso > 0 ? "in-progress" : "unmanaged";
                    return (
                      <li key={elemento.nombre}>
                        <div className="indicator-typification-heading">
                          <strong>{elemento.nombre}</strong>
                          <span className={`indicator-typification-status indicator-typification-status--${claseEstado}`}>{estado}</span>
                        </div>
                        <div className="indicator-typification-summary">
                          <span>{cantidad} {cantidad === 1 ? "gestión" : "gestiones"}</span>
                          <strong>{porcentaje}% del total</strong>
                        </div>
                        <progress
                          className="indicator-typification-progress"
                          max={100}
                          value={porcentaje}
                          aria-label={`${elemento.nombre}: ${porcentaje}% del total`}
                        >
                          {porcentaje}%
                        </progress>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}
      </Modal>
    </>
  );
}
