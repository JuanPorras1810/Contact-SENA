// Dependencias del módulo
import { useCallback, useEffect, useRef, useState } from "react";
import type { FilaAsesor, FilaTiempo } from "shared";
import { Icono } from "../../components/ui/Icono";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { CampoTexto } from "../../components/ui/CampoFormulario";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { IdentidadAgente } from "../../components/ui/IdentidadAgente";
import { api } from "../../lib/api";
import { formatearFecha, formatearDuracion, hoy } from "../../lib/formato";
import { mensajeError } from "../../lib/validacion";

// Modo de consulta de tiempos
type ModoTiempo = "agentes" | "propio";

// Página de tiempos del supervisor
export function PaginaTiempos() {
  const [modo, setModo] = useState<ModoTiempo>("agentes");
  const [filas, setFilas] = useState<FilaTiempo[]>([]);
  const [asesores, setAsesores] = useState<FilaAsesor[]>([]);
  const [inicio, setInicio] = useState(() => `${hoy().slice(0, 8)}01`);
  const [fin, setFin] = useState(hoy);
  const [busqueda, setBusqueda] = useState("");
  const [idAgente, setIdAgente] = useState("");
  // Controla las sugerencias del filtro de agente
  const [sugerenciaAbierta, setSugerenciaAbierta] = useState(false);
  const refBuscadorAgente = useRef<HTMLDivElement>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Consulta el registro de tiempos
  const cargar = useCallback(
    async (
      modoActual: ModoTiempo,
      filtros: { inicio: string; fin: string; busqueda: string; idAgente: string },
      silencioso = false,
    ): Promise<void> => {
      if (!silencioso) setCargando(true);
      try {
        const path = modoActual === "propio" ? "/api/tiempos/propio" : "/api/tiempos/supervisor";
        const carga = await api.get<{ datos: FilaTiempo[] }>(path, filtros);
        setFilas(carga.datos);
        setError(null);
      } catch (fallo) {
        setError(mensajeError(fallo));
      } finally {
        if (!silencioso) setCargando(false);
      }
    },
    [],
  );

  // Carga agentes disponibles para el autocompletado
  useEffect(() => {
    let activo = true;
    api
      .get<{ datos: FilaAsesor[] }>("/api/asesores")
      .then((carga) => {
        if (activo) setAsesores([...new Map(carga.datos.map((elemento) => [String(elemento.id), elemento])).values()]);
      })
      .catch((fallo: unknown) => {
        if (activo) setError(mensajeError(fallo));
      });
    return () => {
      activo = false;
    };
  }, []);

  // Actualiza el registro automáticamente al cambiar pestaña o rango de fechas
  useEffect(() => {
    void cargar(modo, { inicio, fin, busqueda: "", idAgente: "" });
  }, [cargar, modo, inicio, fin]);

  // Refresca en silencio para ver la pausa en curso sin recargar la tabla
  useEffect(() => {
    const temporizador = window.setInterval(() => {
      void cargar(modo, { inicio, fin, busqueda: "", idAgente: "" }, true);
    }, 15000);
    return () => window.clearInterval(temporizador);
  }, [cargar, modo, inicio, fin]);

  // Cierra sugerencias al pulsar fuera o presionar Escape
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

  // Cambia entre tiempos de agentes y propios sin botón de consulta
  const cambiarModo = (siguiente: ModoTiempo): void => {
    setModo(siguiente);
    setBusqueda("");
    setIdAgente("");
    setSugerenciaAbierta(false);
  };

  // Filtra registros por agente seleccionado o por código y nombre
  const terminoBusqueda = busqueda.trim().toLowerCase();
  const sugerenciasAgente = asesores
    .filter((elemento) => `${elemento.id} ${elemento.nombre}`.toLowerCase().includes(terminoBusqueda))
    .slice(0, 8);
  const filasFiltradas = filas.filter((fila) =>
    idAgente
      ? String(fila.idUsuario) === idAgente
      : !terminoBusqueda || `${fila.nombre} ${fila.idUsuario}`.toLowerCase().includes(terminoBusqueda),
  );

  // Selecciona un agente sugerido para filtrar la tabla
  const seleccionarAgente = (agente: FilaAsesor): void => {
    setBusqueda(`${agente.id} - ${agente.nombre}`);
    setIdAgente(String(agente.id));
    setSugerenciaAbierta(false);
  };

  return (
    <>
      <EncabezadoPagina titulo="Registro de tiempos" descripcion="Jornadas, pausas y duración total por usuario." />
      {error && <p className="alert alert--error">{error}</p>}

      {/* Pestañas separadas del panel de filtros como en la versión anterior */}
      <div className="tabs" role="tablist" aria-label="Vista de tiempos">
        <button
          type="button"
          role="tab"
          aria-selected={modo === "agentes"}
          className={`tab${modo === "agentes" ? " tab--active" : ""}`}
          onClick={() => cambiarModo("agentes")}
        >
          Tiempo de agentes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={modo === "propio"}
          className={`tab${modo === "propio" ? " tab--active" : ""}`}
          onClick={() => cambiarModo("propio")}
        >
          Mi tiempo
        </button>
      </div>

      {/* Contenedor único para filtros y tabla de tiempos */}
      <Tarjeta className="times-panel">
        <div className="filters times-filters">
          <CampoTexto
            etiqueta="Fecha inicio"
            id="times-start"
            nombre="fechaInicioTiempos"
            type="date"
            valor={inicio}
            onChange={(evento) => setInicio(evento.target.value)}
          />
          <CampoTexto
            etiqueta="Fecha fin"
            id="times-end"
            nombre="fechaFinTiempos"
            type="date"
            valor={fin}
            onChange={(evento) => setFin(evento.target.value)}
          />
          {modo === "agentes" && (
            <div className="search-box times-agent-filter" ref={refBuscadorAgente}>
              <Icono nombre="search" className="search-box__icon" />
              <input
                className="input search-box__input"
                name="busquedaAgenteTiempos"
                autoComplete="off"
                placeholder="Buscar…"
                value={busqueda}
                onChange={(evento) => {
                  setIdAgente("");
                  setBusqueda(evento.target.value);
                }}
                onFocus={() => setSugerenciaAbierta(true)}
                aria-label="Buscar agente por nombre o documento"
                aria-expanded={sugerenciaAbierta && sugerenciasAgente.length > 0}
                aria-controls="times-agent-suggestions"
                role="combobox"
                aria-autocomplete="list"
              />
              {sugerenciaAbierta && sugerenciasAgente.length > 0 && (
                <div id="times-agent-suggestions" className="autocomplete-suggestions" role="listbox" aria-label="Agentes sugeridos">
                  {sugerenciasAgente.map((agente) => (
                    <button
                      type="button"
                      key={agente.id}
                      className="autocomplete-suggestion"
                      role="option"
                      aria-selected={idAgente === String(agente.id)}
                      onMouseDown={(evento) => evento.preventDefault()}
                      onClick={() => seleccionarAgente(agente)}
                    >
                      <strong>{agente.id}</strong> · {agente.nombre}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        <p className="toolbar__count list-count">
          {filasFiltradas.length} {filasFiltradas.length === 1 ? "registro" : "registros"}
        </p>
        {cargando ? (
          <IndicadorCarga etiqueta="Cargando tiempos" />
        ) : (
          <TablaDatos
            etiqueta="Registro de tiempos"
            claveFila={(fila) => fila.codigo}
            filas={filasFiltradas}
            mensajeVacio="No hay registros de tiempo para mostrar."
            columnas={[
              { clave: "date", encabezado: "Fecha", renderizar: (fila) => formatearFecha(fila.fecha) },
              {
                clave: "user",
                encabezado: modo === "agentes" ? "Agente" : "Supervisor",
                renderizar: (fila) =>
                  modo === "agentes" ? (
                    <IdentidadAgente nombre={fila.nombre} documento={fila.idUsuario} foto={fila.foto} />
                  ) : (
                    <div className="time-agent-cell">
                      <strong>{fila.nombre}</strong>
                    </div>
                  ),
              },
              { clave: "start", encabezado: "Inicio", renderizar: (fila) => fila.horaInicio ?? "—" },
              { clave: "end", encabezado: "Cierre", renderizar: (fila) => fila.horaFin ?? <span className="session-open">En sesión</span> },
              { clave: "total", encabezado: "Tiempo total", renderizar: (fila) => formatearDuracion(fila.tiempoTotal) },
              { clave: "pause", encabezado: "Tiempo de pausas", renderizar: (fila) => formatearDuracion(fila.tiempoPausa) },
            ]}
          />
        )}
      </Tarjeta>
    </>
  );
}
