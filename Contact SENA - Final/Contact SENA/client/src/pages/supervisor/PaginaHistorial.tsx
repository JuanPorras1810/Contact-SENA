// Dependencias del módulo
import { useCallback, useEffect, useRef, useState } from "react";
import type { FilaAsesor, CasoHistorial, ContactoHistorial, FilaTrazabilidad } from "shared";
import { Insignia } from "../../components/ui/Insignia";
import { Boton } from "../../components/ui/Boton";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { CampoTexto } from "../../components/ui/CampoFormulario";
import { Icono } from "../../components/ui/Icono";
import { Modal } from "../../components/ui/Modal";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { IdentidadAgente } from "../../components/ui/IdentidadAgente";
import { api } from "../../lib/api";
import { formatearFecha, formatearDuracion, hoy } from "../../lib/formato";
import { mensajeError } from "../../lib/validacion";

// Vista del historial
type PestanaHistorial = "contacts" | "cases";
// Criterio del buscador del historial
type CriterioHistorial = "agente" | "contacto" | "codigo" | "campana";

// Página de historial global del supervisor
export function PaginaHistorial() {
  const [pestana, setPestana] = useState<PestanaHistorial>("contacts");
  const [contactos, setContactos] = useState<ContactoHistorial[]>([]);
  const [casos, setCasos] = useState<CasoHistorial[]>([]);
  const [asesores, setAsesores] = useState<FilaAsesor[]>([]);
  const [inicio, setInicio] = useState(() => `${hoy().slice(0, 8)}01`);
  const [fin, setFin] = useState(hoy);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Criterio, término y selección exacta del buscador
  const [criterio, setCriterio] = useState<CriterioHistorial>("codigo");
  const [busqueda, setBusqueda] = useState("");
  const [seleccionExacta, setSeleccionExacta] = useState<{ tipo: CriterioHistorial; id: string } | null>(null);
  const [sugerenciaAbierta, setSugerenciaAbierta] = useState(false);
  const refBuscador = useRef<HTMLDivElement>(null);
  const [trazabilidadAbierta, setTrazabilidadAbierta] = useState(false);
  const [filasTrazabilidad, setFilasTrazabilidad] = useState<FilaTrazabilidad[]>([]);
  const [casoTrazabilidad, setCasoObjetivo] = useState<number | null>(null);

  // Consulta el historial con el rango de fechas aplicado
  const cargar = useCallback(async (filtros: { inicio: string; fin: string }): Promise<void> => {
    setCargando(true);
    try {
      const carga = await api.get<{ contactos: ContactoHistorial[]; casos: CasoHistorial[] }>("/api/historial", filtros);
      setContactos(carga.contactos);
      setCasos(carga.casos);
      setError(null);
    } catch (fallo) {
      setError(mensajeError(fallo));
    } finally {
      setCargando(false);
    }
  }, []);

  // Carga el directorio de agentes y el historial inicial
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
    void cargar({ inicio: "", fin: "" });
    return () => {
      activo = false;
    };
  }, [cargar]);

  // Recarga automáticamente al cambiar el rango de fechas
  useEffect(() => {
    void cargar({ inicio, fin });
  }, [cargar, inicio, fin]);

  // Cierra las sugerencias al pulsar fuera o presionar Escape
  useEffect(() => {
    if (!sugerenciaAbierta) return;
    // Cierra al pulsar fuera del buscador
    const alPulsar = (evento: MouseEvent): void => {
      if (!refBuscador.current?.contains(evento.target as Node)) setSugerenciaAbierta(false);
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

  // Abre la trazabilidad de un caso
  const abrirTrazabilidad = async (idCaso: number): Promise<void> => {
    setCasoObjetivo(idCaso);
    setTrazabilidadAbierta(true);
    try {
      const carga = await api.get<{ datos: FilaTrazabilidad[] }>(`/api/historial/casos/${idCaso}/trazabilidad`);
      setFilasTrazabilidad(carga.datos);
    } catch (fallo) {
      setError(mensajeError(fallo));
      setFilasTrazabilidad([]);
    }
  };

  // Filas de la pestaña activa compartiendo campos comunes
  const filasActivas: Array<ContactoHistorial | CasoHistorial> = pestana === "contacts" ? contactos : casos;

  // Campo combinado para el filtro según el criterio
  const campoDe = (fila: ContactoHistorial | CasoHistorial, tipo: CriterioHistorial): string => {
    if (tipo === "agente") return `${fila.idAgente} ${fila.agente}`;
    if (tipo === "contacto") return `${fila.idCliente} ${fila.nombreCliente ?? ""}`;
    if (tipo === "codigo") return String(fila.id);
    return `${fila.idCampana} ${fila.campana}`;
  };

  // Identificador exacto para la selección del buscador
  const idDe = (fila: ContactoHistorial | CasoHistorial, tipo: CriterioHistorial): string => {
    if (tipo === "agente") return String(fila.idAgente);
    if (tipo === "contacto") return String(fila.idCliente);
    if (tipo === "codigo") return String(fila.id);
    return String(fila.idCampana);
  };

  // Normaliza el término del buscador
  const termino = busqueda.trim().toLowerCase();

  // Filtra la pestaña activa por selección exacta o por término
  const filasFiltradas = filasActivas.filter((fila) =>
    seleccionExacta
      ? idDe(fila, seleccionExacta.tipo) === seleccionExacta.id
      : !termino || campoDe(fila, criterio).toLowerCase().includes(termino),
  );

  // Sugerencias por criterio a partir de la pestaña activa
  const sugerencias = (() => {
    const unicos = new Map<string, { id: string; texto: string }>();
    filasActivas.forEach((fila) => {
      const id = idDe(fila, criterio);
      if (!id) return;
      const nombre = criterio === "agente" ? fila.agente : criterio === "contacto" ? fila.nombreCliente ?? "" : criterio === "campana" ? fila.campana : "";
      if ((!termino || `${id} ${nombre}`.toLowerCase().includes(termino)) && !unicos.has(id)) {
        unicos.set(id, { id, texto: criterio === "codigo" ? `#${id}` : `${id} - ${nombre || "Sin nombre"}` });
      }
    });
    return [...unicos.values()].slice(0, 8);
  })();

  // Placeholder del buscador según el criterio
  const placeholderBusqueda = criterio === "agente"
    ? "Buscar agente por ID o nombre…"
    : criterio === "contacto"
      ? "Buscar contacto por # o nombre…"
      : criterio === "codigo"
        ? "Buscar código de registro…"
        : "Buscar campaña por código o nombre…";

  // Selecciona una sugerencia exacta del buscador
  const seleccionarSugerencia = (opcion: { id: string; texto: string }): void => {
    setBusqueda(opcion.texto);
    setSeleccionExacta({ tipo: criterio, id: opcion.id });
    setSugerenciaAbierta(false);
  };

  return (
    <>
      <EncabezadoPagina titulo="Historial" descripcion="Consulta las gestiones y casos de todos los agentes." />
      {error && <p className="alert alert--error">{error}</p>}

      {/* Pestañas que cambian la tabla, ubicadas arriba del panel */}
      <div className="tabs" role="tablist" aria-label="Vista del historial">
        <button
          type="button"
          role="tab"
          aria-selected={pestana === "contacts"}
          className={`tab${pestana === "contacts" ? " tab--active" : ""}`}
          onClick={() => {
            setPestana("contacts");
            setBusqueda("");
            setSeleccionExacta(null);
            setSugerenciaAbierta(false);
          }}
        >
          Contactos
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={pestana === "cases"}
          className={`tab${pestana === "cases" ? " tab--active" : ""}`}
          onClick={() => {
            setPestana("cases");
            setBusqueda("");
            setSeleccionExacta(null);
            setSugerenciaAbierta(false);
          }}
        >
          Casos
        </button>
      </div>

      {/* Contenedor único con filtros, contador y tabla como en Registro de tiempos */}
      <Tarjeta className="history-panel">
        <div className="filters history-filters">
          <CampoTexto
            etiqueta="Fecha inicio"
            id="history-start"
            nombre="fechaInicioHistorial"
            type="date"
            valor={inicio}
            onChange={(evento) => setInicio(evento.target.value)}
          />
          <CampoTexto
            etiqueta="Fecha fin"
            id="history-end"
            nombre="fechaFinHistorial"
            type="date"
            valor={fin}
            onChange={(evento) => setFin(evento.target.value)}
          />
          {/* Cápsula de búsqueda con selector de criterio, como en asignación */}
          <div className="buscar-categoria history-search" ref={refBuscador}>
            <label className="visually-hidden" htmlFor="history-criterio">
              Criterio de búsqueda
            </label>
            <select
              id="history-criterio"
              name="criterioHistorial"
              className="input input--select buscar-categoria__select"
              aria-label="Criterio de búsqueda"
              value={criterio}
              onChange={(evento) => {
                setCriterio(evento.target.value as CriterioHistorial);
                setBusqueda("");
                setSeleccionExacta(null);
              }}
            >
              <option value="codigo">Código</option>
              <option value="agente">Agente</option>
              <option value="contacto">Contacto</option>
              <option value="campana">Campaña</option>
            </select>
            <div className="search-box search-box--categoria">
              <Icono nombre="search" className="search-box__icon" />
              <input
                className="input search-box__input"
                name="busquedaHistorial"
                autoComplete="off"
                placeholder={placeholderBusqueda}
                value={busqueda}
                onChange={(evento) => {
                  setSeleccionExacta(null);
                  setBusqueda(evento.target.value);
                }}
                onFocus={() => setSugerenciaAbierta(true)}
                aria-label="Buscar en el historial"
                aria-expanded={sugerenciaAbierta && sugerencias.length > 0}
                aria-controls="history-search-suggestions"
                role="combobox"
                aria-autocomplete="list"
              />
              {sugerenciaAbierta && sugerencias.length > 0 && (
                <div id="history-search-suggestions" className="autocomplete-suggestions" role="listbox" aria-label="Sugerencias del historial">
                  {sugerencias.map((opcion) => (
                    <button
                      type="button"
                      key={opcion.id}
                      className="autocomplete-suggestion"
                      role="option"
                      aria-selected={seleccionExacta?.id === opcion.id}
                      onMouseDown={(evento) => evento.preventDefault()}
                      onClick={() => seleccionarSugerencia(opcion)}
                    >
                      {opcion.texto}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <p className="toolbar__count list-count">
          {filasFiltradas.length} {filasFiltradas.length === 1 ? "resultado" : "resultados"}
        </p>

        {cargando ? (
          <IndicadorCarga etiqueta="Cargando historial" />
        ) : pestana === "contacts" ? (
          <TablaDatos
            etiqueta="Gestiones registradas"
            claveFila={(fila) => `c-${(fila as ContactoHistorial).id}`}
            filas={filasFiltradas as ContactoHistorial[]}
            mensajeVacio="No hay gestiones en el rango seleccionado."
            columnas={[
              { clave: "code", encabezado: "Código", renderizar: (fila) => `#${fila.id}` },
              {
                clave: "agent",
                encabezado: "Agente",
                renderizar: (fila) => (
                  <IdentidadAgente nombre={fila.agente} documento={fila.idAgente} foto={fila.fotoAgente} />
                ),
              },
              {
                clave: "client",
                encabezado: "Contacto",
                renderizar: (fila) => (
                  <div className="time-agent-cell">
                    <strong>#{fila.idCliente}</strong>
                    {fila.nombreCliente && <small>{fila.nombreCliente}</small>}
                  </div>
                ),
              },
              { clave: "campaign", encabezado: "Campaña", renderizar: (fila) => fila.campana },
              { clave: "type", encabezado: "Tipificación", renderizar: (fila) => fila.tipificacion },
              { clave: "status", encabezado: "Estado", renderizar: (fila) => <Insignia tono="info">{fila.estado}</Insignia> },
              { clave: "observation", encabezado: "Observaciones", renderizar: (fila) => fila.observacion || "—" },
              { clave: "duration", encabezado: "Tiempo", renderizar: (fila) => formatearDuracion(fila.duracion) },
            ]}
          />
        ) : (
          <TablaDatos
            etiqueta="Casos registrados"
            claveFila={(fila) => `c-${(fila as CasoHistorial).id}`}
            filas={filasFiltradas as CasoHistorial[]}
            mensajeVacio="No hay casos en el rango seleccionado."
            columnas={[
              { clave: "code", encabezado: "Código", renderizar: (fila) => `#${fila.id}` },
              {
                clave: "agent",
                encabezado: "Agente",
                renderizar: (fila) => (
                  <IdentidadAgente nombre={fila.agente} documento={fila.idAgente} foto={fila.fotoAgente} />
                ),
              },
              {
                clave: "client",
                encabezado: "Contacto",
                renderizar: (fila) => (
                  <div className="time-agent-cell">
                    <strong>#{fila.idCliente}</strong>
                    {fila.nombreCliente && <small>{fila.nombreCliente}</small>}
                  </div>
                ),
              },
              { clave: "campaign", encabezado: "Campaña", renderizar: (fila) => fila.campana },
              { clave: "start", encabezado: "Fecha inicio", renderizar: (fila) => formatearFecha(fila.fechaInicio) },
              { clave: "end", encabezado: "Fecha cierre", renderizar: (fila) => fila.fechaFin ? formatearFecha(fila.fechaFin) : "En seguimiento" },
              {
                clave: "status",
                encabezado: "Caso cerrado",
                renderizar: (fila) => <Insignia tono={fila.casoCerrado ? "success" : "warning"}>{fila.casoCerrado ? "Sí" : "No"}</Insignia>,
              },
              {
                clave: "actions",
                encabezado: "Acciones",
                renderizar: (fila) => (
                  <Boton
                    variante="ghost"
                    icono="eye"
                    className="button--icon-only"
                    aria-label={`Ver trazabilidad del caso ${fila.id}`}
                    title="Ver trazabilidad"
                    onClick={() => void abrirTrazabilidad(fila.id)}
                  />
                ),
              },
            ]}
          />
        )}
      </Tarjeta>

      <Modal abierto={trazabilidadAbierta} titulo={`Trazabilidad del caso ${casoTrazabilidad ? `#${casoTrazabilidad}` : ""}`} alCerrar={() => setTrazabilidadAbierta(false)} ancho>
        <TablaDatos
          etiqueta="Trazabilidad del caso"
          claveFila={(fila) => fila.id}
          filas={filasTrazabilidad}
          mensajeVacio="El caso no tiene interacciones registradas."
          columnas={[
            { clave: "date", encabezado: "Fecha", renderizar: (fila) => formatearFecha(fila.fecha) },
            { clave: "time", encabezado: "Hora", renderizar: (fila) => `${fila.horaInicio} - ${fila.horaFin}` },
            { clave: "agent", encabezado: "Agente", renderizar: (fila) => <IdentidadAgente nombre={fila.agente} documento={fila.documentoAgente} foto={fila.fotoAgente} /> },
            { clave: "type", encabezado: "Tipificación", renderizar: (fila) => fila.tipificacion },
            { clave: "status", encabezado: "Estado", renderizar: (fila) => <Insignia tono="info">{fila.estado}</Insignia> },
            { clave: "observation", encabezado: "Observación", renderizar: (fila) => fila.observacion },
          ]}
        />
      </Modal>
    </>
  );
}
