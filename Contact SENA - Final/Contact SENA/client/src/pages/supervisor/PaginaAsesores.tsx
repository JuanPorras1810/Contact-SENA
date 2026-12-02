// Dependencias del módulo
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  EsquemaCrearAsesor,
  EsquemaActualizarAsesor,
  type FilaAsesor,
  type Geografia,
  type CatalogosOperativos,
} from "shared";
import { Boton } from "../../components/ui/Boton";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { Icono } from "../../components/ui/Icono";
import { CampoSeleccion, CampoTexto } from "../../components/ui/CampoFormulario";
import { Modal } from "../../components/ui/Modal";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { api } from "../../lib/api";
import { iniciales } from "../../lib/formato";
import { mensajeError, validar } from "../../lib/validacion";

// Formulario de asesor
interface FormularioAsesor {
  id: string;
  idTipoDocumento: string;
  idDepartamento: string;
  idMunicipio: string;
  idBarrio: string;
  nombre: string;
  correo: string;
  direccion: string;
  telefono: string;
  telefonoAlternativo: string;
  contrasena: string;
  foto: string;
}

// Formulario vacío de asesor
const formularioVacio: FormularioAsesor = {
  id: "",
  idTipoDocumento: "",
  idDepartamento: "",
  idMunicipio: "",
  idBarrio: "",
  nombre: "",
  correo: "",
  direccion: "",
  telefono: "",
  telefonoAlternativo: "",
  contrasena: "",
  foto: "",
};

// Página de asesores y asignaciones
export function PaginaAsesores() {
  const [filas, setFilas] = useState<FilaAsesor[]>([]);
  const [geografia, setGeografia] = useState<Geografia | null>(null);
  const [catalogos, setCatalogos] = useState<CatalogosOperativos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [sugerenciaAbierta, setSugerenciaAbierta] = useState(false);
  const refBuscadorDirectorio = useRef<HTMLDivElement>(null);
  const refBuscadorAsignacion = useRef<HTMLDivElement>(null);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  // Agente seleccionado para consultar su ficha completa
  const [detalleAgente, setDetalleAgente] = useState<FilaAsesor | null>(null);
  const [editando, setEditando] = useState<FilaAsesor | null>(null);
  const [formulario, setFormulario] = useState<FormularioAsesor>(formularioVacio);
  const [erroresFormulario, setErroresFormulario] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [modo, setModo] = useState<"directorio" | "asignaciones">("directorio");
  const [asignacionAbierta, setAsignacionAbierta] = useState(false);
  const [asignacionId, setAsignacionId] = useState<number | null>(null);
  const [asignarAgenteId, setAsignarAgenteId] = useState("");
  const [asignarCampana, setAsignarCampana] = useState("");
  const [guardandoAsignacion, setGuardandoAsignacion] = useState(false);
  // Criterio del buscador de asignaciones: código de asignación, agente o campaña
  const [criterioAsignacion, setCriterioAsignacion] = useState<"codigo" | "agente" | "campana">("codigo");
  // Selección exacta por id al elegir una sugerencia de asignación
  const [seleccionExacta, setSeleccionExacta] = useState<{ tipo: "codigo" | "agente" | "campana"; id: string | number } | null>(null);

  // Carga asesores, catálogos y geografía
  const cargar = useCallback(async (): Promise<void> => {
    try {
      const [asesores, geografia, operativos] = await Promise.all([
        api.get<{ datos: FilaAsesor[] }>("/api/asesores"),
        api.get<Geografia>("/api/catalogos/geografia"),
        api.get<CatalogosOperativos>("/api/catalogos/operativos"),
      ]);
      setFilas(asesores.datos);
      setGeografia(geografia);
      setCatalogos(operativos);
      setError(null);
    } catch (fallo) {
      setError(mensajeError(fallo));
    } finally {
      setCargando(false);
    }
  }, []);

  // Carga inicial
  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Cierra las sugerencias al hacer clic fuera o con Escape
  useEffect(() => {
    if (!sugerenciaAbierta) return;
    // Cierra al pulsar fuera de los buscadores
    const alPulsar = (evento: MouseEvent): void => {
      const objetivo = evento.target as Node;
      const dentro = refBuscadorDirectorio.current?.contains(objetivo) || refBuscadorAsignacion.current?.contains(objetivo);
      if (!dentro) setSugerenciaAbierta(false);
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

  // Abre la ficha informativa del agente
  const abrirDetalleAgente = (fila: FilaAsesor): void => setDetalleAgente(fila);

  // Abre el formulario de creación o edición
  const abrirFormulario = (fila?: FilaAsesor): void => {
    setEditando(fila ?? null);
    setErroresFormulario([]);
    setFormulario(
      fila
        ? {
            id: fila.id,
            idTipoDocumento: String(fila.idTipoDocumento),
            idDepartamento: String(fila.idDepartamento ?? ""),
            idMunicipio: String(fila.idMunicipio ?? ""),
            idBarrio: String(fila.idBarrio),
            nombre: fila.nombre,
            correo: fila.correo,
            direccion: fila.direccion,
            telefono: fila.telefono,
            telefonoAlternativo: fila.telefonoAlternativo ?? "",
            contrasena: "",
            foto: fila.foto ?? "",
          }
        : formularioVacio,
    );
    setFormularioAbierto(true);
  };

  // Actualiza un campo del formulario
  const actualizar = (clave: keyof FormularioAsesor, valor: string): void => setFormulario({ ...formulario, [clave]: valor });

  // Crea o actualiza un asesor
  const guardar = async (): Promise<void> => {
    const carga = {
      id: formulario.id.trim(),
      idTipoDocumento: Number(formulario.idTipoDocumento),
      idBarrio: Number(formulario.idBarrio),
      nombre: formulario.nombre,
      correo: formulario.correo,
      direccion: formulario.direccion,
      telefono: formulario.telefono,
      telefonoAlternativo: formulario.telefonoAlternativo,
      contrasena: formulario.contrasena,
      foto: formulario.foto,
    };
    // Elige el esquema según el modo del formulario
    const esquema = editando ? EsquemaActualizarAsesor : EsquemaCrearAsesor;
    const resultado = validar(esquema, editando ? { ...carga, id: undefined, contrasena: formulario.contrasena || undefined } : carga);
    if (!resultado.correcto) {
      setErroresFormulario(resultado.errores);
      return;
    }
    setGuardando(true);
    setErroresFormulario([]);
    try {
      if (editando) await api.patch(`/api/asesores/${editando.id}`, resultado.datos);
      else await api.post("/api/asesores", resultado.datos);
      setFormularioAbierto(false);
      await cargar();
    } catch (fallo) {
      setErroresFormulario([mensajeError(fallo)]);
    } finally {
      setGuardando(false);
    }
  };

  // Abre la asignación de campaña en modo edición
  const abrirAsignacion = (fila: FilaAsesor): void => {
    setAsignacionId(fila.idAsignacion ?? null);
    setAsignarAgenteId(fila.id);
    setAsignarCampana(fila.idCampana ? String(fila.idCampana) : "");
    setAsignacionAbierta(true);
  };

  // Abre la asignación de campaña en modo nuevo
  const abrirNuevaAsignacion = (): void => {
    setAsignacionId(null);
    setAsignarAgenteId("");
    setAsignarCampana("");
    setAsignacionAbierta(true);
  };

  // Guarda la asignación del asesor
  const guardarAsignacion = async (): Promise<void> => {
    if (!asignarAgenteId || !asignarCampana) return;
    setGuardandoAsignacion(true);
    try {
      const body = { idAgente: asignarAgenteId, idCampana: Number(asignarCampana) };
      if (asignacionId !== null) await api.patch(`/api/panel/asignaciones/${asignacionId}`, body);
      else await api.post("/api/panel/asignaciones", body);
      setAsignacionAbierta(false);
      await cargar();
    } catch (fallo) {
      setError(mensajeError(fallo));
    } finally {
      setGuardandoAsignacion(false);
    }
  };

  // Departamentos disponibles
  const departamentos = geografia?.departamentos ?? [];
  const municipios = (geografia?.municipios ?? []).filter(
    (elemento) => !formulario.idDepartamento || elemento.idDepartamento === Number(formulario.idDepartamento),
  );
  // Barrios del municipio seleccionado
  const barrios = (geografia?.barrios ?? []).filter(
    (elemento) => !formulario.idMunicipio || elemento.idMunicipio === Number(formulario.idMunicipio),
  );
  // Normaliza el término de búsqueda
  const termino = busqueda.trim().toLowerCase();

  // Filtra asesores por documento, nombre, correo o teléfono
  const filtrados = useMemo(
    () => filas.filter((fila) => `${fila.id} ${fila.nombre} ${fila.correo} ${fila.telefono}`.toLowerCase().includes(termino)),
    [filas, termino],
  );

  // Filtra asignaciones por código de asignación, agente (documento o nombre) o campaña (código o nombre)
  const asignacionesFiltradas = useMemo(() => {
    if (seleccionExacta) {
      return filas.filter((fila) => {
        if (seleccionExacta.tipo === "codigo") return String(fila.idAsignacion) === String(seleccionExacta.id);
        if (seleccionExacta.tipo === "agente") return String(fila.id) === String(seleccionExacta.id);
        return String(fila.idCampana) === String(seleccionExacta.id);
      });
    }
    return filas.filter((fila) => {
      if (criterioAsignacion === "codigo") {
        return String(fila.idAsignacion ?? "").toLowerCase().includes(termino);
      }
      if (criterioAsignacion === "agente") {
        return `${fila.id} ${fila.nombre}`.toLowerCase().includes(termino);
      }
      return `${fila.idCampana ?? ""} ${fila.campana ?? ""}`.toLowerCase().includes(termino);
    });
  }, [filas, termino, criterioAsignacion, seleccionExacta]);

  // Sugerencias del buscador del directorio (documento o nombre)
  const sugerenciasDirectorio = useMemo(() => {
    return filas.filter((fila) => `${fila.id} ${fila.nombre}`.toLowerCase().includes(termino)).slice(0, 8);
  }, [filas, termino]);

  // Sugerencias del buscador de asignaciones según el criterio elegido
  const sugerenciasAsignacion = useMemo(() => {
    const opciones = new Map<string, { id: string | number; texto: string }>();
    filas.forEach((fila) => {
      if (criterioAsignacion === "codigo") {
        const id = fila.idAsignacion ?? null;
        if (id == null) return;
        const clave = String(id);
        if ((!termino || clave.toLowerCase().includes(termino)) && !opciones.has(clave)) {
          opciones.set(clave, { id, texto: `#${id} · ${fila.nombre} — ${fila.campana ?? "Sin campaña"}` });
        }
        return;
      }
      if (criterioAsignacion === "agente") {
        const id = String(fila.id);
        const nombre = fila.nombre ?? "";
        if ((!termino || `${id} ${nombre}`.toLowerCase().includes(termino)) && !opciones.has(id)) {
          opciones.set(id, { id, texto: `${id} - ${nombre}` });
        }
        return;
      }
      const id = String(fila.idCampana ?? "");
      const nombre = fila.campana ?? "";
      if (id && nombre && (!termino || `${id} ${nombre}`.toLowerCase().includes(termino)) && !opciones.has(id)) {
        opciones.set(id, { id, texto: `${id} - ${nombre}` });
      }
    });
    return Array.from(opciones.values()).slice(0, 8);
  }, [filas, termino, criterioAsignacion]);

  // Placeholder del buscador de asignaciones según el criterio
  const placeholderAsignacion = criterioAsignacion === "codigo"
    ? "Buscar por código de asignación…"
    : criterioAsignacion === "agente"
      ? "Buscar agente por documento o nombre…"
      : "Buscar campaña por código o nombre…";

  // Selecciona una sugerencia del buscador del directorio
  const seleccionarSugerenciaDirectorio = (fila: FilaAsesor): void => {
    setBusqueda(fila.nombre);
    setSugerenciaAbierta(false);
  };

  // Selecciona una sugerencia de asignación por id exacto (como en V6)
  const seleccionarSugerenciaAsignacion = (opcion: { id: string | number; texto: string }): void => {
    setBusqueda(opcion.texto);
    setSeleccionExacta({ tipo: criterioAsignacion, id: opcion.id });
    setSugerenciaAbierta(false);
  };

  // Prepara todos los datos disponibles para la ficha del agente
  const informacionDetalle = detalleAgente
    ? [
        { etiqueta: "Tipo de documento", valor: catalogos?.tiposDocumento.find((elemento) => elemento.id === detalleAgente.idTipoDocumento)?.nombre ?? `ID ${detalleAgente.idTipoDocumento}` },
        { etiqueta: "Correo electrónico", valor: detalleAgente.correo || "No registrado" },
        { etiqueta: "Teléfono principal", valor: detalleAgente.telefono || "No registrado" },
        { etiqueta: "Teléfono alternativo", valor: detalleAgente.telefonoAlternativo || "No registrado" },
        { etiqueta: "Dirección", valor: detalleAgente.direccion || "No registrada" },
        { etiqueta: "Barrio", valor: geografia?.barrios.find((elemento) => elemento.id === detalleAgente.idBarrio)?.nombre ?? `ID ${detalleAgente.idBarrio}` },
        { etiqueta: "Municipio", valor: geografia?.municipios.find((elemento) => elemento.id === detalleAgente.idMunicipio)?.nombre ?? "No registrado" },
        { etiqueta: "Departamento", valor: geografia?.departamentos.find((elemento) => elemento.id === detalleAgente.idDepartamento)?.nombre ?? "No registrado" },
      ]
    : [];

  if (cargando) return <IndicadorCarga etiqueta="Cargando asesores" />;

  return (
    <>
      <EncabezadoPagina
        titulo="Asesores"
        descripcion="Administración del directorio de agentes activos y control de asignaciones a las campañas operativas."
      />
      {error && <p className="alert alert--error">{error}</p>}

      <div className="tabs" role="tablist" aria-label="Vista de asesores">
        <button
          type="button"
          role="tab"
          aria-selected={modo === "directorio"}
          className={`tab${modo === "directorio" ? " tab--active" : ""}`}
          onClick={() => setModo("directorio")}
        >
          Directorio de Agentes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={modo === "asignaciones"}
          className={`tab${modo === "asignaciones" ? " tab--active" : ""}`}
          onClick={() => setModo("asignaciones")}
        >
          Asignación de Campañas
        </button>
      </div>

      {modo === "directorio" ? (
        <>
          <div className="module-actions">
            <Boton icono="plus" onClick={() => abrirFormulario()}>
              Nuevo asesor
            </Boton>
          </div>
          <Tarjeta>
            <div className="toolbar">
              <div className="search-box" ref={refBuscadorDirectorio}>
                <Icono nombre="search" className="search-box__icon" />
                <input
                  className="input search-box__input"
                  placeholder="Buscar por documento, nombre o correo"
                  value={busqueda}
                  onChange={(evento) => setBusqueda(evento.target.value)}
                  onFocus={() => setSugerenciaAbierta(true)}
                  aria-label="Buscar asesor"
                />
                {sugerenciaAbierta && sugerenciasDirectorio.length > 0 && (
                  <div className="autocomplete-suggestions" role="listbox" aria-label="Sugerencias">
                    {sugerenciasDirectorio.map((fila) => (
                      <button
                        type="button"
                        key={fila.id}
                        className="autocomplete-suggestion"
                        role="option"
                        onMouseDown={(evento) => evento.preventDefault()}
                        onClick={() => seleccionarSugerenciaDirectorio(fila)}
                      >
                        <strong>{fila.nombre}</strong> · Doc. {fila.id}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <p className="toolbar__count">{filtrados.length} asesores</p>
            </div>
          <TablaDatos
            etiqueta="Asesores"
            claveFila={(fila) => `${fila.id}-${fila.idAsignacion ?? "sin"}`}
            filas={filtrados}
            mensajeVacio="No hay asesores registrados."
            columnas={[
              {
                clave: "advisor",
                encabezado: "Asesor",
                renderizar: (fila) => (
                  <div className="identity">
                    <span className="avatar avatar--sm">{iniciales(fila.nombre)}</span>
                    <div>
                      <strong>{fila.nombre}</strong>
                      <small>Doc. {fila.id}</small>
                    </div>
                  </div>
                ),
              },
              {
                clave: "contact",
                encabezado: "Contacto",
                renderizar: (fila) => (
                  <div className="stack">
                    <span>{fila.correo}</span>
                    <small className="muted">{fila.telefono}</small>
                  </div>
                ),
              },
              { clave: "address", encabezado: "Dirección", renderizar: (fila) => fila.direccion },
              {
                clave: "campaign",
                encabezado: "Campaña",
                renderizar: (fila) => fila.campana ?? <span className="muted">Sin asignar</span>,
              },
              {
                clave: "actions",
                encabezado: "Acciones",
                renderizar: (fila) => (
                  <div className="row-actions">
                    <Boton
                      variante="ghost"
                      icono="eye"
                      className="button--icon-only"
                      aria-label={`Ver información de ${fila.nombre}`}
                      title={`Ver información de ${fila.nombre}`}
                      onClick={() => abrirDetalleAgente(fila)}
                    />
                    <Boton
                      variante="ghost"
                      icono="edit"
                      className="button--icon-only"
                      aria-label="Editar asesor"
                      title="Editar asesor"
                      onClick={() => abrirFormulario(fila)}
                    />
                  </div>
                ),
              },
            ]}
          />
        </Tarjeta>
        </>
      ) : (
        <>
          <div className="module-actions">
            <Boton icono="plus" onClick={abrirNuevaAsignacion}>
              Asignar campaña
            </Boton>
          </div>
          <Tarjeta>
            <div className="toolbar">
              <div className="buscar-categoria">
                <label className="visually-hidden" htmlFor="criterio-asignacion">
                  Criterio de búsqueda
                </label>
                <select
                  id="criterio-asignacion"
                  name="criterioAsignacion"
                  className="input input--select buscar-categoria__select"
                  aria-label="Criterio de búsqueda"
                  value={criterioAsignacion}
                  onChange={(evento) => {
                    const siguiente = evento.target.value as "codigo" | "agente" | "campana";
                    setCriterioAsignacion(siguiente);
                    setBusqueda("");
                    setSeleccionExacta(null);
                  }}
                >
                  <option value="codigo">Código</option>
                  <option value="agente">Agente</option>
                  <option value="campana">Campaña</option>
                </select>
                <div className="search-box search-box--categoria" ref={refBuscadorAsignacion}>
                  <Icono nombre="search" className="search-box__icon" />
                  <input
                    className="input search-box__input"
                    name="busquedaAsignacion"
                    autoComplete="off"
                    placeholder={placeholderAsignacion}
                    value={busqueda}
                    onChange={(evento) => {
                      setSeleccionExacta(null);
                      setBusqueda(evento.target.value);
                    }}
                    onFocus={() => setSugerenciaAbierta(true)}
                    aria-label="Buscar asignación"
                  />
                  {sugerenciaAbierta && sugerenciasAsignacion.length > 0 && (
                    <div className="autocomplete-suggestions" role="listbox" aria-label="Sugerencias">
                      {sugerenciasAsignacion.map((opcion) => (
                        <button
                          type="button"
                          key={String(opcion.id)}
                          className="autocomplete-suggestion"
                          role="option"
                          onMouseDown={(evento) => evento.preventDefault()}
                          onClick={() => seleccionarSugerenciaAsignacion(opcion)}
                        >
                          {opcion.texto}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <p className="toolbar__count">{asignacionesFiltradas.length} agentes</p>
            </div>
          <TablaDatos
            etiqueta="Asignaciones de campaña"
            claveFila={(fila) => `${fila.id}-${fila.idAsignacion ?? "sin"}`}
            filas={asignacionesFiltradas}
            mensajeVacio="No hay agentes para asignar."
            columnas={[
              { clave: "num", encabezado: "#", renderizar: (fila) => fila.idAsignacion ?? "—" },
              {
                clave: "advisor",
                encabezado: "Agente",
                renderizar: (fila) => (
                  <div className="identity">
                    <span className="avatar avatar--sm">{iniciales(fila.nombre)}</span>
                    <div>
                      <strong>{fila.nombre}</strong>
                      <small>Doc. {fila.id}</small>
                    </div>
                  </div>
                ),
              },
              {
                clave: "campaign",
                encabezado: "Campaña Asignada",
                renderizar: (fila) => fila.campana ?? <span className="muted">Sin asignar</span>,
              },
              {
                clave: "actions",
                encabezado: "Acciones",
                renderizar: (fila) => (
                  <Boton
                    variante="ghost"
                    icono={fila.idCampana ? "edit" : "folder"}
                    className={fila.idCampana ? "button--icon-only" : undefined}
                    aria-label={fila.idCampana ? "Editar asignación de campaña" : "Asignar campaña"}
                    title={fila.idCampana ? "Editar asignación de campaña" : "Asignar campaña"}
                    onClick={() => abrirAsignacion(fila)}
                  >
                    {fila.idCampana ? undefined : "Asignar"}
                  </Boton>
                ),
              },
            ]}
          />
        </Tarjeta>
        </>
      )}

      <Modal
        abierto={detalleAgente !== null}
        titulo="Información del agente"
        alCerrar={() => setDetalleAgente(null)}
      >
        {detalleAgente && (
          <>
            <div className="advisor-profile">
              <div className="advisor-profile__photo">
                {detalleAgente.foto ? (
                  <img
                    src={detalleAgente.foto}
                    alt={`Foto de perfil de ${detalleAgente.nombre}`}
                    width={112}
                    height={112}
                  />
                ) : (
                  <span aria-hidden="true">{iniciales(detalleAgente.nombre)}</span>
                )}
              </div>
              <div className="advisor-profile__heading">
                <h3>{detalleAgente.nombre}</h3>
                <p>Documento {detalleAgente.id}</p>
              </div>
            </div>
            <div className="detail-grid advisor-detail-grid">
              {informacionDetalle.map((elemento) => (
                <div key={elemento.etiqueta}>
                  <span className="detail-label">{elemento.etiqueta}</span>
                  <p>{elemento.valor}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </Modal>

      <Modal
        abierto={formularioAbierto}
        titulo={editando ? `Editar asesor · ${editando.nombre}` : "Nuevo asesor"}
        alCerrar={() => setFormularioAbierto(false)}
        ancho
        pie={
          <>
            <Boton variante="secondary" onClick={() => setFormularioAbierto(false)}>
              Cancelar
            </Boton>
            <Boton onClick={() => void guardar()} cargando={guardando} icono="check">
              Guardar
            </Boton>
          </>
        }
      >
        <div className="form-grid">
          <CampoTexto
            etiqueta="Documento de identidad"
            id="advisor-id"
            valor={formulario.id}
            onChange={(evento) => actualizar("id", evento.target.value)}
            maxLength={11}
            disabled={Boolean(editando)}
            obligatorio
          />
          <CampoSeleccion
            etiqueta="Tipo de documento"
            id="advisor-document-type"
            valor={formulario.idTipoDocumento}
            onChange={(evento) => actualizar("idTipoDocumento", evento.target.value)}
            opciones={(catalogos?.tiposDocumento ?? []).map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
            marcador="Selecciona"
            obligatorio
          />
          <CampoTexto
            etiqueta="Nombre completo"
            id="advisor-name"
            valor={formulario.nombre}
            onChange={(evento) => actualizar("nombre", evento.target.value)}
            maxLength={60}
            obligatorio
          />
          <CampoTexto
            etiqueta="Correo electrónico"
            id="advisor-email"
            type="email"
            valor={formulario.correo}
            onChange={(evento) => actualizar("correo", evento.target.value)}
            maxLength={100}
            obligatorio
          />
          <CampoTexto
            etiqueta="Teléfono principal"
            id="advisor-phone"
            valor={formulario.telefono}
            onChange={(evento) => actualizar("telefono", evento.target.value)}
            inputMode="numeric"
            maxLength={10}
            obligatorio
          />
          <CampoTexto
            etiqueta="Teléfono alternativo"
            id="advisor-phone-alt"
            valor={formulario.telefonoAlternativo}
            onChange={(evento) => actualizar("telefonoAlternativo", evento.target.value)}
            inputMode="numeric"
            maxLength={10}
          />
          <CampoSeleccion
            etiqueta="Departamento"
            id="advisor-department"
            valor={formulario.idDepartamento}
            onChange={(evento) => setFormulario({ ...formulario, idDepartamento: evento.target.value, idMunicipio: "", idBarrio: "" })}
            opciones={departamentos.map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
            marcador="Selecciona"
          />
          <CampoSeleccion
            etiqueta="Municipio"
            id="advisor-municipality"
            valor={formulario.idMunicipio}
            onChange={(evento) => setFormulario({ ...formulario, idMunicipio: evento.target.value, idBarrio: "" })}
            opciones={municipios.map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
            marcador="Selecciona"
          />
          <CampoSeleccion
            etiqueta="Barrio"
            id="advisor-neighborhood"
            valor={formulario.idBarrio}
            onChange={(evento) => actualizar("idBarrio", evento.target.value)}
            opciones={barrios.map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
            marcador="Selecciona"
            obligatorio
          />
          <CampoTexto
            etiqueta={editando ? "Nueva contraseña (opcional)" : "Contraseña"}
            id="advisor-password"
            type="password"
            valor={formulario.contrasena}
            onChange={(evento) => actualizar("contrasena", evento.target.value)}
            maxLength={60}
            obligatorio={!editando}
          />
          <CampoTexto
            etiqueta="Dirección"
            id="advisor-address"
            valor={formulario.direccion}
            onChange={(evento) => actualizar("direccion", evento.target.value)}
            maxLength={60}
            obligatorio
          />
          <CampoTexto
            etiqueta="Foto (URL)"
            id="advisor-photo"
            valor={formulario.foto}
            onChange={(evento) => actualizar("foto", evento.target.value)}
            maxLength={500}
          />
          {erroresFormulario.length > 0 && (
            <ul className="form-errors" role="alert">
              {erroresFormulario.map((mensaje) => (
                <li key={mensaje}>{mensaje}</li>
              ))}
            </ul>
          )}
        </div>
      </Modal>

      <Modal
        abierto={asignacionAbierta}
        titulo={asignacionId !== null ? "Editar asignación de campaña" : "Nueva asignación a campaña"}
        alCerrar={() => setAsignacionAbierta(false)}
        pie={
          <>
            <Boton variante="secondary" onClick={() => setAsignacionAbierta(false)}>
              Cancelar
            </Boton>
            <Boton onClick={() => void guardarAsignacion()} cargando={guardandoAsignacion} icono="check">
              Guardar asignación
            </Boton>
          </>
        }
      >
        <div className="form-grid">
          <CampoSeleccion
            etiqueta="Agente"
            id="assignment-agent"
            valor={asignarAgenteId}
            onChange={(evento) => setAsignarAgenteId(evento.target.value)}
            opciones={filas.map((elemento) => ({ valor: elemento.id, etiqueta: `${elemento.id} - ${elemento.nombre}` }))}
            marcador="Selecciona un agente"
            obligatorio
          />
          <CampoSeleccion
            etiqueta="Campaña"
            id="advisor-campaign"
            valor={asignarCampana}
            onChange={(evento) => setAsignarCampana(evento.target.value)}
            opciones={(catalogos?.campanas ?? []).map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
            marcador="Selecciona una campaña"
            obligatorio
          />
        </div>
      </Modal>
    </>
  );
}
