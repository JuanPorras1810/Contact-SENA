// Dependencias del módulo
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { EsquemaRangoFechasCampana, type FilaCampana, type TipificacionCampana, type FilaTipificacion } from "shared";
import { Boton } from "../../components/ui/Boton";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { Icono } from "../../components/ui/Icono";
import { CampoTexto } from "../../components/ui/CampoFormulario";
import { Modal } from "../../components/ui/Modal";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { api } from "../../lib/api";
import { formatearFecha } from "../../lib/formato";
import { mensajeError, validar } from "../../lib/validacion";

// Formulario de campaña
interface FormularioCampana {
  nombre: string;
  fechaInicio: string;
  fechaFin: string;
  idsTipificacion: number[];
  archivo: File | null;
}

// Calcula el avance temporal de una campaña en porcentaje
function calcularProgresoCampana(fechaInicio: string, fechaFin: string): number {
  const ahora = Date.now();
  const inicio = new Date(`${fechaInicio.slice(0, 10)}T00:00:00`);
  const finExclusivo = new Date(`${fechaFin.slice(0, 10)}T00:00:00`);
  finExclusivo.setDate(finExclusivo.getDate() + 1);
  if (ahora <= inicio.getTime()) return 0;
  if (ahora >= finExclusivo.getTime()) return 100;
  return Math.round(((ahora - inicio.getTime()) / (finExclusivo.getTime() - inicio.getTime())) * 100);
}

// Resume los días restantes o vencidos de una campaña
function calcularVigenciaRestante(fechaFin: string): { texto: string; alerta: boolean } {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const fin = new Date(`${fechaFin.slice(0, 10)}T00:00:00`);
  const dias = Math.ceil((fin.getTime() - hoy.getTime()) / 86_400_000);
  if (dias < 0) return { texto: `Vencida hace ${Math.abs(dias)} ${Math.abs(dias) === 1 ? "día" : "días"}`, alerta: true };
  if (dias === 0) return { texto: "Vence hoy", alerta: true };
  return { texto: `${dias} ${dias === 1 ? "día" : "días"} restantes`, alerta: dias <= 7 };
}

// Tipificaciones asignadas por defecto a una campaña nueva
const tipificacionesPredeterminadas = ["Contacto efectivo", "Volver a llamar", "Buzón de mensajes", "Número equivocado"];

// Normaliza nombres para comparar sin mayúsculas ni tildes
const normalizarNombreTipificacion = (valor: string): string =>
  valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

// Obtiene los ids de las tipificaciones predeterminadas disponibles
const idsTipificacionesPredeterminadas = (disponibles: FilaTipificacion[]): number[] => {
  const buscados = new Set(tipificacionesPredeterminadas.map(normalizarNombreTipificacion));
  return disponibles.filter((elemento) => buscados.has(normalizarNombreTipificacion(elemento.nombre))).map((elemento) => elemento.id);
};

// Clase visual según el estado de la tipificación
const claseEstadoTipificacion = (idEstado: number): string =>
  idEstado === 1 ? "effective" : idEstado === 2 ? "progress" : "unmanaged";

// Página de administración de campañas
export function PaginaCampanas() {
  const [filas, setFilas] = useState<FilaCampana[]>([]);
  const [tipifications, setTipificaciones] = useState<FilaTipificacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  // Controla el autocompletado y la selección exacta por código
  const [sugerenciaAbierta, setSugerenciaAbierta] = useState(false);
  const [campanaSeleccionadaId, setCampanaSeleccionadaId] = useState<number | null>(null);
  const refBuscadorCampana = useRef<HTMLDivElement>(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState<FilaCampana | null>(null);
  const [formulario, setFormulario] = useState<FormularioCampana>({ nombre: "", fechaInicio: "", fechaFin: "", idsTipificacion: [], archivo: null });
  const [erroresFormulario, setErroresFormulario] = useState<string[]>([]);
  const [erroresCampos, setErroresCampos] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [detalleAbierto, setDetalleAbierto] = useState(false);
  const [filasDetalle, setFilasDetalle] = useState<TipificacionCampana[]>([]);
  const [tituloDetalle, setTituloDetalle] = useState("");
  // Controla el modal de asignación de tipificaciones y el arrastre
  const [asignacionTipificacionesAbierta, setAsignacionTipificacionesAbierta] = useState(false);
  const [tipificacionArrastrada, setTipificacionArrastrada] = useState<number | null>(null);
  const [zonaArrastre, setZonaArrastre] = useState<"disponibles" | "asignadas" | null>(null);
  // Resalta la zona del PDF mientras se arrastra un archivo
  const [pdfArrastrando, setPdfArrastrando] = useState(false);

  // Carga campañas y tipificaciones disponibles
  const cargar = useCallback(async (): Promise<void> => {
    try {
      const [campanas, disponibles] = await Promise.all([
        api.get<{ datos: FilaCampana[] }>("/api/campanas"),
        api.get<{ datos: FilaTipificacion[] }>("/api/tipificaciones"),
      ]);
      setFilas(campanas.datos);
      setTipificaciones(disponibles.datos);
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

  // Cierra las sugerencias al hacer clic fuera o pulsar Escape
  useEffect(() => {
    if (!sugerenciaAbierta) return;
    // Cierra al pulsar fuera del buscador
    const alPulsar = (evento: MouseEvent): void => {
      if (!refBuscadorCampana.current?.contains(evento.target as Node)) setSugerenciaAbierta(false);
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

  // Abre el formulario de creación o edición
  const abrirFormulario = async (fila?: FilaCampana): Promise<void> => {
    setEditando(fila ?? null);
    setErroresFormulario([]);
    setErroresCampos({});
    if (fila) {
      try {
        const carga = await api.get<{ datos: TipificacionCampana[] }>(`/api/campanas/${fila.id}/tipificaciones`);
        setFormulario({
          nombre: fila.nombre,
          fechaInicio: String(fila.fechaInicio).slice(0, 10),
          fechaFin: String(fila.fechaFin).slice(0, 10),
          idsTipificacion: carga.datos.map((elemento) => elemento.id),
          archivo: null,
        });
      } catch (fallo) {
        setError(mensajeError(fallo));
        return;
      }
    } else {
      setFormulario({
        nombre: "",
        fechaInicio: "",
        fechaFin: "",
        idsTipificacion: idsTipificacionesPredeterminadas(tipifications),
        archivo: null,
      });
    }
    setModalAbierto(true);
  };

  // Mueve una tipificación entre disponibles y asignadas
  const moverTipificacion = (id: number, destino: "disponibles" | "asignadas"): void => {
    setFormulario((actual) => ({
      ...actual,
      idsTipificacion:
        destino === "asignadas"
          ? actual.idsTipificacion.includes(id)
            ? actual.idsTipificacion
            : [...actual.idsTipificacion, id]
          : actual.idsTipificacion.filter((elemento) => elemento !== id),
    }));
  };

  // Permite soltar una tarjeta sobre la columna activa
  const permitirSoltar = (evento: DragEvent<HTMLDivElement>, zona: "disponibles" | "asignadas"): void => {
    evento.preventDefault();
    evento.dataTransfer.dropEffect = "move";
    setZonaArrastre(zona);
  };

  // Procesa la tarjeta soltada en una columna
  const soltarTipificacion = (evento: DragEvent<HTMLDivElement>, zona: "disponibles" | "asignadas"): void => {
    evento.preventDefault();
    const id = Number(evento.dataTransfer.getData("text/plain")) || tipificacionArrastrada;
    if (id) moverTipificacion(id, zona);
    setTipificacionArrastrada(null);
    setZonaArrastre(null);
  };

  // Valida y guarda el PDF elegido o arrastrado
  const seleccionarPdf = (archivo: File | null): void => {
    if (!archivo) {
      setFormulario((actual) => ({ ...actual, archivo: null }));
      return;
    }
    if (!archivo.name.toLowerCase().endsWith(".pdf")) {
      setErroresFormulario(["El documento debe ser un archivo PDF."]);
      return;
    }
    setErroresFormulario([]);
    setFormulario((actual) => ({ ...actual, archivo }));
  };

  // Permite soltar el PDF sobre la zona de carga
  const soltarPdf = (evento: DragEvent<HTMLLabelElement>): void => {
    evento.preventDefault();
    setPdfArrastrando(false);
    seleccionarPdf(evento.dataTransfer.files?.[0] ?? null);
  };

  // Limpia el error de un campo al editarlo
  const limpiarErrorCampo = (clave: string): void => {
    setErroresCampos((actual) => {
      if (!actual[clave]) return actual;
      const copia = { ...actual };
      delete copia[clave];
      return copia;
    });
  };

  // Crea o actualiza una campaña con su PDF opcional
  const guardar = async (): Promise<void> => {
    const resultado = validar(EsquemaRangoFechasCampana, {
      nombre: formulario.nombre,
      fechaInicio: formulario.fechaInicio,
      fechaFin: formulario.fechaFin,
    });
    if (!resultado.correcto) {
      setErroresCampos(resultado.porCampo);
      setErroresFormulario([]);
      return;
    }
    if (formulario.idsTipificacion.length === 0) {
      setErroresFormulario(["Asigna al menos una tipificación a la campaña."]);
      return;
    }
    // Construye el formulario con el PDF
    const body = new FormData();
    body.append("name", resultado.datos.nombre);
    body.append("startDate", resultado.datos.fechaInicio);
    body.append("endDate", resultado.datos.fechaFin);
    body.append("typifications", JSON.stringify(formulario.idsTipificacion));
    if (formulario.archivo) body.append("file", formulario.archivo);
    setGuardando(true);
    setErroresFormulario([]);
    setErroresCampos({});
    try {
      if (editando) await api.subir(`/api/campanas/${editando.id}`, body, "PATCH");
      else await api.subir("/api/campanas", body);
      setModalAbierto(false);
      await cargar();
    } catch (fallo) {
      setErroresFormulario([mensajeError(fallo)]);
    } finally {
      setGuardando(false);
    }
  };

  // Consulta las tipificaciones de una campaña
  const abrirDetalle = async (fila: FilaCampana): Promise<void> => {
    try {
      const carga = await api.get<{ datos: TipificacionCampana[] }>(`/api/campanas/${fila.id}/tipificaciones`);
      setFilasDetalle(carga.datos);
      setTituloDetalle(fila.nombre);
      setDetalleAbierto(true);
    } catch (fallo) {
      setError(mensajeError(fallo));
    }
  };

  // Normaliza el texto del buscador
  const termino = busqueda.trim().toLowerCase();

  // Filtra campañas por código o nombre y respeta la selección exacta
  const filtrados = campanaSeleccionadaId !== null
    ? filas.filter((fila) => fila.id === campanaSeleccionadaId)
    : filas.filter((fila) => `${fila.id} ${fila.nombre}`.toLowerCase().includes(termino));

  // Sugiere hasta ocho campañas por código o nombre
  const sugerencias = filas
    .filter((fila) => `${fila.id} ${fila.nombre}`.toLowerCase().includes(termino))
    .slice(0, 8);

  // Selecciona una campaña sugerida de forma exacta
  const seleccionarSugerencia = (fila: FilaCampana): void => {
    setBusqueda(`#${fila.id} · ${fila.nombre}`);
    setCampanaSeleccionadaId(fila.id);
    setSugerenciaAbierta(false);
  };

  // Separa las tipificaciones disponibles y las asignadas a la campaña
  const tipificacionesDisponibles = tipifications.filter((elemento) => !formulario.idsTipificacion.includes(elemento.id));
  const tipificacionesAsignadas = tipifications.filter((elemento) => formulario.idsTipificacion.includes(elemento.id));
  // Texto del contador de tipificaciones seleccionadas
  const textoTipificaciones = `${formulario.idsTipificacion.length} ${formulario.idsTipificacion.length === 1 ? "tipificación seleccionada" : "tipificaciones seleccionadas"}`;

  // Tarjeta arrastrable de una tipificación
  const tarjetaTipificacion = (elemento: FilaTipificacion, zona: "disponibles" | "asignadas", indice: number) => (
    <div
      key={elemento.id}
      className={`typification-chip typification-chip--color-${(indice % 6) + 1}${tipificacionArrastrada === elemento.id ? " typification-chip--dragging" : ""}`}
      draggable
      onDragStart={(evento) => {
        evento.dataTransfer.setData("text/plain", String(elemento.id));
        evento.dataTransfer.effectAllowed = "move";
        setTipificacionArrastrada(elemento.id);
      }}
      onDragEnd={() => {
        setTipificacionArrastrada(null);
        setZonaArrastre(null);
      }}
    >
      <span className="typification-chip__name">{elemento.nombre}</span>
      <span className={`typification-chip__status typification-chip__status--${claseEstadoTipificacion(elemento.idEstado)}`}>
        {elemento.estado}
      </span>
      <button
        type="button"
        className={`typification-chip__action typification-chip__action--${zona === "disponibles" ? "assign" : "remove"}`}
        aria-label={`${zona === "disponibles" ? "Asignar" : "Quitar"} ${elemento.nombre}`}
        onClick={() => moverTipificacion(elemento.id, zona === "disponibles" ? "asignadas" : "disponibles")}
      >
        {zona === "disponibles" ? "+" : "×"}
      </button>
    </div>
  );

  if (cargando) return <IndicadorCarga etiqueta="Cargando campañas" />;

  return (
    <>
      <EncabezadoPagina
        titulo="Campañas"
        descripcion="Administra vigencias, tipificaciones y documentos de cada campaña."
      />
      {error && <p className="alert alert--error">{error}</p>}
      <div className="module-actions">
        <Boton icono="plus" onClick={() => void abrirFormulario()}>
          Nueva campaña
        </Boton>
      </div>
      {/* Contenedor blanco del buscador y la colección de tarjetas */}
      <Tarjeta className="campaigns-panel">
      <div className="campaign-toolbar">
        <div className="search-box" ref={refBuscadorCampana}>
          <Icono nombre="search" className="search-box__icon" />
          <input
            className="input search-box__input"
            name="busquedaCampana"
            autoComplete="off"
            placeholder="Buscar campaña por código o nombre…"
            value={busqueda}
            onChange={(evento) => {
              setCampanaSeleccionadaId(null);
              setBusqueda(evento.target.value);
            }}
            onFocus={() => setSugerenciaAbierta(true)}
            aria-label="Buscar campaña por código o nombre"
            aria-expanded={sugerenciaAbierta && sugerencias.length > 0}
            aria-controls="campanas-search-suggestions"
            role="combobox"
            aria-autocomplete="list"
          />
          {sugerenciaAbierta && sugerencias.length > 0 && (
            <div id="campanas-search-suggestions" className="autocomplete-suggestions" role="listbox" aria-label="Campañas sugeridas">
              {sugerencias.map((fila) => (
                <button
                  type="button"
                  key={fila.id}
                  className="autocomplete-suggestion"
                  role="option"
                  aria-selected={campanaSeleccionadaId === fila.id}
                  onMouseDown={(evento) => evento.preventDefault()}
                  onClick={() => seleccionarSugerencia(fila)}
                >
                  <strong>#{fila.id}</strong> · {fila.nombre}
                </button>
              ))}
            </div>
          )}
        </div>
        <p className="toolbar__count campaign-toolbar__count">
          {filtrados.length} {filtrados.length === 1 ? "campaña" : "campañas"}
        </p>
      </div>
      <section className="campaigns-section" aria-label="Campañas disponibles">
        {filtrados.length === 0 ? (
          <p className="campaigns-empty">No hay campañas registradas.</p>
        ) : (
          <div className="campaigns-grid">
            {filtrados.map((fila) => {
              const progreso = calcularProgresoCampana(fila.fechaInicio, fila.fechaFin);
              const vigencia = calcularVigenciaRestante(fila.fechaFin);
              return (
                <article key={fila.id} className="campaign-card">
                  <div className="campaign-card-top">
                    <div className="campaign-identity">
                      <span className="campaign-icon" aria-hidden="true">
                        <Icono nombre="chart" />
                      </span>
                      <div className="campaign-identity-copy">
                        <div className="campaign-kicker-row">
                          <span className="campaign-eyebrow">Campaña operativa</span>
                          <span className="campaign-code">#{fila.id}</span>
                        </div>
                        <h3>{fila.nombre}</h3>
                      </div>
                    </div>
                    <Boton
                      variante="ghost"
                      icono="edit"
                      className="button--icon-only campaign-more"
                      aria-label={`Editar campaña ${fila.nombre}`}
                      title={`Editar campaña ${fila.nombre}`}
                      onClick={() => void abrirFormulario(fila)}
                    />
                  </div>
                  <div className="campaign-date-box">
                    <div className="campaign-dates">
                      <Icono nombre="clock" />
                      <span>{formatearFecha(fila.fechaInicio)}</span>
                      <span className="campaign-date-arrow" aria-hidden="true">→</span>
                      <span>{formatearFecha(fila.fechaFin)}</span>
                    </div>
                    <span className={`campaign-days-remaining${vigencia.alerta ? " campaign-days-remaining--warning" : ""}`}>
                      {vigencia.texto}
                    </span>
                  </div>
                  <div className="campaign-progress-meta">
                    <span>Avance del periodo</span>
                    <strong>{progreso}%</strong>
                  </div>
                  <progress
                    className="campaign-progress-bar"
                    max={100}
                    value={progreso}
                    aria-label={`Avance del periodo de ${fila.nombre}`}
                  >
                    {progreso}%
                  </progress>
                  <div className="campaign-card-footer">
                    <button
                      type="button"
                      className="campaign-tipifications"
                      aria-label={`Ver ${fila.conteoTipificaciones} tipificaciones de ${fila.nombre}`}
                      onClick={() => void abrirDetalle(fila)}
                    >
                      <Icono nombre="tag" />
                      <span><strong>{fila.conteoTipificaciones}</strong> {fila.conteoTipificaciones === 1 ? "tipificación" : "tipificaciones"}</span>
                    </button>
                    {fila.urlArchivo ? (
                      <a className="campaign-pdf campaign-pdf-active" href={fila.urlArchivo} target="_blank" rel="noreferrer">
                        Guía PDF
                      </a>
                    ) : (
                      <span className="campaign-pdf campaign-pdf-empty">Sin PDF</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      </Tarjeta>

      <Modal
        abierto={modalAbierto}
        titulo={editando ? "Editar campaña" : "Nueva campaña"}
        alCerrar={() => setModalAbierto(false)}
        ancho
        pie={
          <>
            <Boton variante="secondary" onClick={() => setModalAbierto(false)}>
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
            etiqueta="Nombre de la campaña"
            id="campaign-name"
            valor={formulario.nombre}
            onChange={(evento) => {
              setFormulario({ ...formulario, nombre: evento.target.value });
              limpiarErrorCampo("nombre");
            }}
            maxLength={500}
            error={erroresCampos.nombre}
            className="field--full"
            obligatorio
          />
          <CampoTexto
            etiqueta="Fecha inicial"
            id="campaign-start"
            type="date"
            valor={formulario.fechaInicio}
            onChange={(evento) => {
              setFormulario({ ...formulario, fechaInicio: evento.target.value });
              limpiarErrorCampo("fechaInicio");
            }}
            error={erroresCampos.fechaInicio}
            obligatorio
          />
          <CampoTexto
            etiqueta="Fecha final"
            id="campaign-end"
            type="date"
            valor={formulario.fechaFin}
            onChange={(evento) => {
              setFormulario({ ...formulario, fechaFin: evento.target.value });
              limpiarErrorCampo("fechaFin");
            }}
            error={erroresCampos.fechaFin}
            obligatorio
          />
          <div className="field field--full">
            <div className="typifications-summary">
              <div>
                <span className="typifications-summary__title">Tipificaciones</span>
                <p className="typifications-summary__copy">
                  {formulario.idsTipificacion.length === 0 ? "Aún no has seleccionado tipificaciones" : textoTipificaciones}
                </p>
              </div>
              <Boton variante="secondary" icono="plus" onClick={() => setAsignacionTipificacionesAbierta(true)}>
                Asignar tipificaciones
              </Boton>
            </div>
          </div>
          <div className="field field--full">
            <span className="field__label">Documento PDF (opcional)</span>
            {/* Zona para arrastrar o seleccionar el PDF de la campaña */}
            <label
              className={`campaign-file-dropzone${pdfArrastrando ? " campaign-file-dropzone--active" : ""}`}
              htmlFor="campaign-file"
              onDragOver={(evento) => {
                evento.preventDefault();
                setPdfArrastrando(true);
              }}
              onDragLeave={() => setPdfArrastrando(false)}
              onDrop={soltarPdf}
            >
              <span className="campaign-file-dropzone__icon" aria-hidden="true">
                <Icono nombre="upload" />
              </span>
              <strong>{formulario.archivo ? formulario.archivo.name : "Arrastra y suelta tu archivo PDF aquí"}</strong>
              <small>{formulario.archivo ? "Haz clic para reemplazarlo" : "Formato .pdf · Tamaño máximo 10 MB"}</small>
              <span className="campaign-file-dropzone__action">Seleccionar archivo</span>
              <input
                id="campaign-file"
                className="visually-hidden"
                type="file"
                accept="application/pdf"
                onChange={(evento) => seleccionarPdf(evento.target.files?.[0] ?? null)}
              />
            </label>
          </div>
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
        abierto={asignacionTipificacionesAbierta}
        titulo="Asignar tipificaciones"
        alCerrar={() => setAsignacionTipificacionesAbierta(false)}
        ancho
        pie={
          <>
            <span className="typifications-assignment__count">{textoTipificaciones}</span>
            <Boton onClick={() => setAsignacionTipificacionesAbierta(false)}>Listo</Boton>
          </>
        }
      >
        <p className="typifications-help">
          Arrastra las tarjetas o usa <strong>+</strong> y <strong>×</strong> para moverlas. La campaña necesita al menos una tipificación.
        </p>
        <div className="typifications-assignment">
          {/* Columna de tipificaciones que aún no pertenecen a la campaña */}
          <section className="typification-column typification-column--available">
            <header className="typification-column__header">
              <span>Disponibles</span>
              <span className="typification-column__count">{tipificacionesDisponibles.length}</span>
            </header>
            <div
              className={`typification-dropzone${zonaArrastre === "disponibles" ? " typification-dropzone--active" : ""}`}
              onDragOver={(evento) => permitirSoltar(evento, "disponibles")}
              onDragLeave={() => setZonaArrastre(null)}
              onDrop={(evento) => soltarTipificacion(evento, "disponibles")}
            >
              {tipificacionesDisponibles.length === 0 ? (
                <p className="typification-dropzone__empty">Todas las tipificaciones están asignadas.</p>
              ) : (
                tipificacionesDisponibles.map((elemento, indice) => tarjetaTipificacion(elemento, "disponibles", indice))
              )}
            </div>
          </section>

          {/* Columna de tipificaciones ya asignadas a la campaña */}
          <section className="typification-column typification-column--assigned">
            <header className="typification-column__header">
              <span>Asignadas a la campaña</span>
              <span className="typification-column__count">{tipificacionesAsignadas.length}</span>
            </header>
            <div
              className={`typification-dropzone${zonaArrastre === "asignadas" ? " typification-dropzone--active" : ""}`}
              onDragOver={(evento) => permitirSoltar(evento, "asignadas")}
              onDragLeave={() => setZonaArrastre(null)}
              onDrop={(evento) => soltarTipificacion(evento, "asignadas")}
            >
              {tipificacionesAsignadas.length === 0 ? (
                <p className="typification-dropzone__empty">Aún no hay tipificaciones asignadas.</p>
              ) : (
                tipificacionesAsignadas.map((elemento, indice) => tarjetaTipificacion(elemento, "asignadas", indice))
              )}
            </div>
          </section>
        </div>
      </Modal>

      <Modal abierto={detalleAbierto} titulo={`Tipificaciones · ${tituloDetalle}`} alCerrar={() => setDetalleAbierto(false)}>
        <TablaDatos
          etiqueta="Tipificaciones de la campaña"
          claveFila={(fila) => fila.id}
          filas={filasDetalle}
          mensajeVacio="La campaña no tiene tipificaciones asignadas."
          columnas={[
            { clave: "name", encabezado: "Tipificación", renderizar: (fila) => fila.nombre },
            { clave: "status", encabezado: "Estado", renderizar: (fila) => fila.estado },
          ]}
        />
      </Modal>
    </>
  );
}
