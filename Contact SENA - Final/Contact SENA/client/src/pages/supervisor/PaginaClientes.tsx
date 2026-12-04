// Dependencias del módulo
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import {
  EsquemaCrearCliente,
  type FilaCliente,
  type Geografia,
  type CatalogosOperativos,
} from "shared";
import { Boton } from "../../components/ui/Boton";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { Icono, type NombreIcono } from "../../components/ui/Icono";
import { limpiarDocumento, soloDigitos } from "../../lib/formato";
import { CampoSeleccion, CampoTexto, CampoAreaTexto } from "../../components/ui/CampoFormulario";
import { Modal } from "../../components/ui/Modal";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { ErrorApi, api } from "../../lib/api";
import { mensajeError, validar } from "../../lib/validacion";

// Formulario de contacto
interface FormularioCliente {
  idCampana: string;
  idTipoDocumento: string;
  documento: string;
  nombre: string;
  correo: string;
  telefono: string;
  telefonoAlternativo: string;
  direccion: string;
  idDepartamento: string;
  idMunicipio: string;
  idBarrio: string;
  observacion: string;
}

// Dato con icono de la ficha del contacto
interface DatoDetalleContacto {
  etiqueta: string;
  valor: string;
  icono: NombreIcono;
}

// Sección de la ficha del contacto
interface SeccionDetalleContacto {
  titulo: string;
  tono: "blue" | "green";
  datos: DatoDetalleContacto[];
}

// Formulario vacío de contacto
const formularioVacio: FormularioCliente = {
  idCampana: "",
  idTipoDocumento: "",
  documento: "",
  nombre: "",
  correo: "",
  telefono: "",
  telefonoAlternativo: "",
  direccion: "",
  idDepartamento: "",
  idMunicipio: "",
  idBarrio: "",
  observacion: "",
};

// Columnas de la plantilla de importación en orden
const columnasPlantilla = [
  "campaña",
  "tipo_documento",
  "numero_documento",
  "nombre_completo",
  "correo",
  "telefono",
  "telefono_alternativo",
  "direccion",
  "observaciones",
] as const;

// Fila de ejemplo para guiar el llenado de la plantilla
const filaEjemplo = [
  "Campaña Ventas 1",
  "Cédula de Ciudadanía",
  "1098765432",
  "Cliente de ejemplo",
  "correo@ejemplo.com",
  "3001112233",
  "6075556677",
  "Calle 10 # 20-30",
  "Cliente de prueba",
] as const;

// Genera y descarga una plantilla Excel con encabezados formateados
const descargarPlantillaExcel = (): void => {
  const encabezados = columnasPlantilla
    .map((columna) => `<th>${columna}</th>`)
    .join("");
  const ejemplo = filaEjemplo.map((valor) => `<td>${valor}</td>`).join("");
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"><style>table{border-collapse:collapse;font-family:'Segoe UI',Arial,sans-serif}th{background:#1e69ff;color:#fff;font-weight:700;padding:8px 10px;border:1px solid #b6c3d5;text-align:left}td{padding:6px 10px;border:1px solid #e2e8f0}tr.example td{background:#f1f5f9;color:#64748b}</style></head><body><table><tr>${encabezados}</tr><tr class="example">${ejemplo}</tr></table></body></html>`;
  const blob = new Blob([`\uFEFF${html}`], { type: "application/vnd.ms-excel" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = "plantilla_contactos.xls";
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
};

// Página de contactos del supervisor
export function PaginaClientes() {
  const [filas, setFilas] = useState<FilaCliente[]>([]);
  const [geografia, setGeografia] = useState<Geografia | null>(null);
  const [catalogos, setCatalogos] = useState<CatalogosOperativos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  // Controla las sugerencias del buscador y la selección exacta de contacto
  const [sugerenciaAbierta, setSugerenciaAbierta] = useState(false);
  const [clienteSeleccionadoId, setClienteSeleccionadoId] = useState<number | null>(null);
  const refBuscador = useRef<HTMLDivElement>(null);
  // Contacto activo en la ficha de información
  const [detalleCliente, setDetalleCliente] = useState<FilaCliente | null>(null);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [editando, setEditando] = useState<FilaCliente | null>(null);
  const [formulario, setFormulario] = useState<FormularioCliente>(formularioVacio);
  const [erroresFormulario, setErroresFormulario] = useState<string[]>([]);
  const [erroresCampos, setErroresCampos] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [importacionAbierta, setImportacionAbierta] = useState(false);
  const [archivoImportacion, setArchivoImportacion] = useState<File | null>(null);
  const [erroresImportacion, setErroresImportacion] = useState<string[]>([]);
  const [importando, setImportando] = useState(false);
  const [mensajeImportacion, setMensajeImportacion] = useState<string | null>(null);
  // Resalta la zona de carga mientras se arrastra un archivo
  const [arrastrando, setArrastrando] = useState(false);
  const refArchivo = useRef<HTMLInputElement>(null);

  // Carga contactos, catálogos y geografía
  const cargar = useCallback(async (): Promise<void> => {
    try {
      const [clientes, geografia, operativos] = await Promise.all([
        api.get<{ datos: FilaCliente[] }>("/api/clientes"),
        api.get<Geografia>("/api/catalogos/geografia"),
        api.get<CatalogosOperativos>("/api/catalogos/operativos"),
      ]);
      setFilas(clientes.datos);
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

  // Cierra las sugerencias al hacer clic fuera o pulsar Escape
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

  // Abre la ficha completa del contacto seleccionado
  const abrirDetalle = (fila: FilaCliente): void => setDetalleCliente(fila);

  // Abre el formulario de creación o edición
  const abrirFormulario = (fila?: FilaCliente): void => {
    setEditando(fila ?? null);
    setErroresFormulario([]);
    setErroresCampos({});
    setFormulario(
      fila
        ? {
            idCampana: String(fila.idCampana),
            idTipoDocumento: fila.idTipoDocumento ? String(fila.idTipoDocumento) : "",
            documento: fila.documento ?? "",
            nombre: fila.nombre ?? "",
            correo: fila.correo ?? "",
            telefono: fila.telefono,
            telefonoAlternativo: fila.telefonoAlternativo ?? "",
            direccion: fila.direccion ?? "",
            idDepartamento: fila.idDepartamento ? String(fila.idDepartamento) : "",
            idMunicipio: fila.idMunicipio ? String(fila.idMunicipio) : "",
            idBarrio: fila.idBarrio ? String(fila.idBarrio) : "",
            observacion: fila.observacion ?? "",
          }
        : formularioVacio,
    );
    setFormularioAbierto(true);
  };

  // Actualiza un campo del formulario y limpia su error
  const actualizar = (clave: keyof FormularioCliente, valor: string): void => {
    setFormulario((actual) => ({ ...actual, [clave]: valor }));
    setErroresCampos((actual) => {
      if (!actual[clave]) return actual;
      const copia = { ...actual };
      delete copia[clave];
      return copia;
    });
  };

  // Crea o actualiza un contacto
  const guardar = async (): Promise<void> => {
    const carga = {
      idCampana: Number(formulario.idCampana),
      idTipoDocumento: formulario.idTipoDocumento ? Number(formulario.idTipoDocumento) : null,
      idBarrio: formulario.idBarrio ? Number(formulario.idBarrio) : null,
      documento: formulario.documento,
      nombre: formulario.nombre,
      correo: formulario.correo,
      telefono: formulario.telefono,
      telefonoAlternativo: formulario.telefonoAlternativo,
      direccion: formulario.direccion,
      observacion: formulario.observacion,
    };
    // Valida los datos del contacto
    const resultado = validar(EsquemaCrearCliente, carga);
    if (!resultado.correcto) {
      setErroresCampos(resultado.porCampo);
      setErroresFormulario([]);
      return;
    }
    setGuardando(true);
    setErroresFormulario([]);
    setErroresCampos({});
    try {
      if (editando) await api.patch(`/api/clientes/${editando.id}`, resultado.datos);
      else await api.post("/api/clientes", resultado.datos);
      setFormularioAbierto(false);
      await cargar();
    } catch (fallo) {
      setErroresFormulario([mensajeError(fallo)]);
    } finally {
      setGuardando(false);
    }
  };

  // Importa contactos desde un archivo CSV
  const importarCsv = async (): Promise<void> => {
    if (!archivoImportacion) {
      setErroresImportacion(["Selecciona un archivo CSV."]);
      return;
    }
    // Construye el formulario de importación
    const body = new FormData();
    body.append("file", archivoImportacion);
    setImportando(true);
    setErroresImportacion([]);
    setMensajeImportacion(null);
    try {
      const carga = await api.subir<{ datos: { importados: number } }>("/api/clientes/importar-csv", body);
      setMensajeImportacion(`Se importaron ${carga.datos.importados} contactos correctamente.`);
      setArchivoImportacion(null);
      if (refArchivo.current) refArchivo.current.value = "";
      await cargar();
    } catch (fallo) {
      if (fallo instanceof ErrorApi) {
        setErroresImportacion(fallo.errores.length > 0 ? fallo.errores : [fallo.message]);
      } else {
        setErroresImportacion([mensajeError(fallo)]);
      }
    } finally {
      setImportando(false);
    }
  };

  // Valida y guarda el archivo CSV elegido o arrastrado
  const seleccionarArchivo = (archivo: File | null): void => {
    setMensajeImportacion(null);
    if (!archivo) {
      setArchivoImportacion(null);
      return;
    }
    if (!archivo.name.toLowerCase().endsWith(".csv")) {
      setArchivoImportacion(null);
      setErroresImportacion(["El archivo debe tener formato CSV."]);
      return;
    }
    setErroresImportacion([]);
    setArchivoImportacion(archivo);
  };

  // Abre el modal de carga masiva con el estado limpio
  const abrirImportacion = (): void => {
    setArchivoImportacion(null);
    setErroresImportacion([]);
    setMensajeImportacion(null);
    setImportacionAbierta(true);
  };

  // Cierra el modal y descarta el arrastre activo
  const cerrarImportacion = (): void => {
    setImportacionAbierta(false);
    setArrastrando(false);
  };

  // Quita el archivo seleccionado y limpia el campo nativo
  const quitarArchivo = (): void => {
    setArchivoImportacion(null);
    setErroresImportacion([]);
    setMensajeImportacion(null);
    if (refArchivo.current) refArchivo.current.value = "";
  };

  // Muestra el peso del archivo en KB o MB
  const formatearPeso = (bytes: number): string =>
    bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

  // Resalta la zona mientras se arrastra un archivo encima
  const alArrastrarSobre = (evento: DragEvent<HTMLLabelElement>): void => {
    evento.preventDefault();
    setArrastrando(true);
  };

  // Quita el resaltado al salir de la zona
  const alSalirArrastre = (): void => setArrastrando(false);

  // Toma el archivo soltado y lo valida
  const alSoltarArchivo = (evento: DragEvent<HTMLLabelElement>): void => {
    evento.preventDefault();
    setArrastrando(false);
    seleccionarArchivo(evento.dataTransfer.files?.[0] ?? null);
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

  // Filtra contactos y conserva la selección exacta cuando se elige una sugerencia
  const filtrados = useMemo(
    () =>
      clienteSeleccionadoId !== null
        ? filas.filter((fila) => fila.id === clienteSeleccionadoId)
        : filas.filter((fila) =>
            `${fila.id} ${fila.documento ?? ""} ${fila.nombre ?? ""} ${fila.telefono} ${fila.telefonoAlternativo ?? ""} ${fila.campana}`
              .toLowerCase()
              .includes(termino),
          ),
    [filas, termino, clienteSeleccionadoId],
  );

  // Sugiere contactos por código o nombre
  const sugerencias = useMemo(
    () => filas.filter((fila) => `${fila.id} ${fila.nombre ?? ""}`.toLowerCase().includes(termino)).slice(0, 8),
    [filas, termino],
  );

  // Selecciona un contacto sugerido de forma exacta
  const seleccionarSugerencia = (fila: FilaCliente): void => {
    setBusqueda(`#${fila.id} · ${fila.nombre ?? "Sin nombre"}`);
    setClienteSeleccionadoId(fila.id);
    setSugerenciaAbierta(false);
  };

  // Prepara los datos de la ficha del contacto agrupados por sección
  const seccionesDetalle: SeccionDetalleContacto[] = detalleCliente
    ? [
        {
          titulo: "Identificación y contacto",
          tono: "blue",
          datos: [
            {
              etiqueta: "Tipo de documento",
              valor: catalogos?.tiposDocumento.find((elemento) => elemento.id === detalleCliente.idTipoDocumento)?.nombre ?? "No especificado",
              icono: "document",
            },
            { etiqueta: "Documento", valor: detalleCliente.documento || "No registrado", icono: "idCard" },
            { etiqueta: "Correo electrónico", valor: detalleCliente.correo || "No registrado", icono: "mail" },
            { etiqueta: "Teléfono principal", valor: detalleCliente.telefono || "No registrado", icono: "phone" },
            { etiqueta: "Teléfono alternativo", valor: detalleCliente.telefonoAlternativo || "No registrado", icono: "phone" },
          ],
        },
        {
          titulo: "Ubicación",
          tono: "green",
          datos: [
            {
              etiqueta: "Departamento",
              valor: geografia?.departamentos.find((elemento) => elemento.id === detalleCliente.idDepartamento)?.nombre ?? "No registrado",
              icono: "map",
            },
            {
              etiqueta: "Municipio",
              valor: geografia?.municipios.find((elemento) => elemento.id === detalleCliente.idMunicipio)?.nombre ?? "No registrado",
              icono: "home",
            },
            {
              etiqueta: "Barrio",
              valor: geografia?.barrios.find((elemento) => elemento.id === detalleCliente.idBarrio)?.nombre ?? "No registrado",
              icono: "building",
            },
            { etiqueta: "Dirección", valor: detalleCliente.direccion || "No registrada", icono: "location" },
          ],
        },
      ]
    : [];

  if (cargando) return <IndicadorCarga etiqueta="Cargando contactos" />;

  return (
    <>
      <EncabezadoPagina
        titulo="Contactos"
        descripcion="Base de datos de contactos asignada a las campañas."
      />
      {error && <p className="alert alert--error">{error}</p>}
      <div className="contact-actions">
        <Boton variante="secondary" icono="download" onClick={descargarPlantillaExcel}>
          Descargar Plantilla Excel
        </Boton>
        <Boton variante="secondary" className="button--success" icono="upload" onClick={abrirImportacion}>
          Carga Masiva CSV
        </Boton>
        <Boton className="contact-actions__new" icono="plus" onClick={() => abrirFormulario()}>
          Nuevo contacto
        </Boton>
      </div>
      <Tarjeta>
        <div className="toolbar">
          <div className="search-box" ref={refBuscador}>
            <Icono nombre="search" className="search-box__icon" />
            <input
              className="input search-box__input"
              name="busquedaContacto"
              autoComplete="off"
              placeholder="Buscar contacto por código o nombre…"
              value={busqueda}
              onChange={(evento) => {
                setClienteSeleccionadoId(null);
                setBusqueda(evento.target.value);
              }}
              onFocus={() => setSugerenciaAbierta(true)}
              aria-label="Buscar contacto por código o nombre"
              aria-expanded={sugerenciaAbierta && sugerencias.length > 0}
              aria-controls="contact-search-suggestions"
              role="combobox"
              aria-autocomplete="list"
            />
            {sugerenciaAbierta && sugerencias.length > 0 && (
              <div id="contact-search-suggestions" className="autocomplete-suggestions" role="listbox" aria-label="Contactos sugeridos">
                {sugerencias.map((fila) => (
                  <button
                    type="button"
                    key={fila.id}
                    className="autocomplete-suggestion"
                    role="option"
                    aria-selected={clienteSeleccionadoId === fila.id}
                    onMouseDown={(evento) => evento.preventDefault()}
                    onClick={() => seleccionarSugerencia(fila)}
                  >
                    <strong>#{fila.id}</strong> · {fila.nombre ?? "Sin nombre"}
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="toolbar__count">{filtrados.length} contactos</p>
        </div>
        <TablaDatos
          etiqueta="Contactos"
          claveFila={(fila) => fila.id}
          filas={filtrados}
          mensajeVacio="No hay contactos que coincidan con la búsqueda."
          columnas={[
            // Orden solicitado para la tabla de contactos
            { clave: "id", encabezado: "Código", renderizar: (fila) => `#${fila.id}` },
            {
              clave: "name",
              encabezado: "Contacto",
              renderizar: (fila) => (
                <div className="stack">
                  <strong>{fila.nombre ?? "Sin nombre"}</strong>
                  <small className="muted">{fila.telefono}{fila.telefonoAlternativo ? ` / ${fila.telefonoAlternativo}` : ""}</small>
                </div>
              ),
            },
            { clave: "campaign", encabezado: "Campaña", renderizar: (fila) => fila.campana },
            { clave: "address", encabezado: "Dirección", renderizar: (fila) => fila.direccion ?? "—" },
            {
              clave: "actions",
              encabezado: "Acciones",
              renderizar: (fila) => (
                <div className="row-actions">
                  <Boton
                    variante="ghost"
                    icono="eye"
                    className="button--icon-only"
                    aria-label={`Ver información de ${fila.nombre ?? `contacto ${fila.id}`}`}
                    title="Ver información del contacto"
                    onClick={() => abrirDetalle(fila)}
                  />
                  <Boton
                    variante="ghost"
                    icono="edit"
                    className="button--icon-only"
                    aria-label={`Editar ${fila.nombre ?? `contacto ${fila.id}`}`}
                    title="Editar contacto"
                    onClick={() => abrirFormulario(fila)}
                  />
                </div>
              ),
            },
          ]}
        />
      </Tarjeta>

      <Modal
        abierto={detalleCliente !== null}
        titulo="Información del contacto"
        alCerrar={() => setDetalleCliente(null)}
      >
        {detalleCliente && (
          <>
            <div className="contact-profile">
              <span className="contact-profile__avatar" aria-hidden="true">
                <Icono nombre="profile" />
              </span>
              <div className="contact-profile__heading">
                <h3>{detalleCliente.nombre || "Sin nombre"}</h3>
                <p>
                  Código #{detalleCliente.id} · {detalleCliente.campana}
                </p>
              </div>
            </div>

            <div className="advisor-detail">
              {seccionesDetalle.map((seccion) => (
                <section
                  key={seccion.titulo}
                  className={`advisor-detail__section advisor-detail__section--${seccion.tono}`}
                >
                  <h4 className="advisor-detail__title">{seccion.titulo}</h4>
                  <ul className="advisor-detail__list">
                    {seccion.datos.map((dato) => (
                      <li key={dato.etiqueta} className="advisor-detail__item">
                        <span className="advisor-detail__icon" aria-hidden="true">
                          <Icono nombre={dato.icono} />
                        </span>
                        <div className="advisor-detail__copy">
                          <span className="advisor-detail__label">{dato.etiqueta}</span>
                          <p className="advisor-detail__value">{dato.valor}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}

              {/* Observaciones del contacto a todo el ancho */}
              <section className="advisor-detail__observations advisor-detail__section--green">
                <div className="advisor-detail__item">
                  <span className="advisor-detail__icon" aria-hidden="true">
                    <Icono nombre="document" />
                  </span>
                  <div className="advisor-detail__copy">
                    <span className="advisor-detail__label">Observaciones</span>
                    <p className="advisor-detail__value">{detalleCliente.observacion || "Sin observaciones"}</p>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
      </Modal>

      <Modal
        abierto={formularioAbierto}
        titulo={editando ? `Editar contacto · #${editando.id}` : "Nuevo contacto"}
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
          <CampoSeleccion
            etiqueta="Campaña"
            id="client-campaign"
            valor={formulario.idCampana}
            onChange={(evento) => actualizar("idCampana", evento.target.value)}
            opciones={(catalogos?.campanas ?? []).map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
            marcador="Selecciona una campaña"
            error={erroresCampos.idCampana}
            obligatorio
          />
          <CampoSeleccion
            etiqueta="Tipo de documento"
            id="client-document-type"
            valor={formulario.idTipoDocumento}
            onChange={(evento) => actualizar("idTipoDocumento", evento.target.value)}
            opciones={(catalogos?.tiposDocumento ?? []).map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
            marcador="Selecciona"
            error={erroresCampos.idTipoDocumento}
          />
          <CampoTexto
            etiqueta="Número de documento"
            id="client-document"
            valor={formulario.documento}
            onChange={(evento) => actualizar("documento", limpiarDocumento(evento.target.value))}
            maxLength={11}
            error={erroresCampos.documento}
            ayuda="Máximo 11 caracteres, sin espacios."
          />
          <CampoTexto
            etiqueta="Nombre completo"
            id="client-name"
            valor={formulario.nombre}
            onChange={(evento) => actualizar("nombre", evento.target.value)}
            maxLength={60}
            error={erroresCampos.nombre}
          />
          <CampoTexto
            etiqueta="Teléfono principal"
            id="client-phone"
            valor={formulario.telefono}
            onChange={(evento) => actualizar("telefono", soloDigitos(evento.target.value))}
            inputMode="numeric"
            pattern="\d{10}"
            minLength={10}
            maxLength={10}
            title="Debe tener 10 dígitos numéricos"
            ayuda="10 dígitos numéricos."
            error={erroresCampos.telefono}
            obligatorio
          />
          <CampoTexto
            etiqueta="Teléfono alternativo"
            id="client-phone-alt"
            valor={formulario.telefonoAlternativo}
            onChange={(evento) => actualizar("telefonoAlternativo", soloDigitos(evento.target.value))}
            inputMode="numeric"
            pattern="\d{10}"
            minLength={10}
            maxLength={10}
            title="Debe tener 10 dígitos numéricos"
            ayuda="10 dígitos numéricos."
            error={erroresCampos.telefonoAlternativo}
          />
          <CampoTexto
            etiqueta="Correo electrónico"
            id="client-email"
            type="email"
            valor={formulario.correo}
            onChange={(evento) => actualizar("correo", evento.target.value)}
            maxLength={100}
            error={erroresCampos.correo}
          />
          <CampoTexto
            etiqueta="Dirección"
            id="client-address"
            valor={formulario.direccion}
            onChange={(evento) => actualizar("direccion", evento.target.value)}
            maxLength={60}
            error={erroresCampos.direccion}
          />
          <CampoSeleccion
            etiqueta="Departamento"
            id="client-department"
            valor={formulario.idDepartamento}
            onChange={(evento) => {
              setFormulario({ ...formulario, idDepartamento: evento.target.value, idMunicipio: "", idBarrio: "" });
              setErroresCampos((actual) => {
                const copia = { ...actual };
                delete copia.idBarrio;
                return copia;
              });
            }}
            opciones={departamentos.map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
            marcador="Selecciona"
          />
          <CampoSeleccion
            etiqueta="Municipio"
            id="client-municipality"
            valor={formulario.idMunicipio}
            onChange={(evento) => {
              setFormulario({ ...formulario, idMunicipio: evento.target.value, idBarrio: "" });
              setErroresCampos((actual) => {
                const copia = { ...actual };
                delete copia.idBarrio;
                return copia;
              });
            }}
            opciones={municipios.map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
            marcador="Selecciona"
          />
          <CampoSeleccion
            etiqueta="Barrio"
            id="client-neighborhood"
            valor={formulario.idBarrio}
            onChange={(evento) => actualizar("idBarrio", evento.target.value)}
            opciones={barrios.map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
            marcador="Selecciona"
            error={erroresCampos.idBarrio}
          />
          <CampoAreaTexto
            etiqueta="Observaciones"
            id="client-observation"
            valor={formulario.observacion}
            onChange={(evento) => actualizar("observacion", evento.target.value)}
            maxLength={300}
            error={erroresCampos.observacion}
            className="field--full"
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
        abierto={importacionAbierta}
        titulo="Carga masiva de contactos"
        alCerrar={cerrarImportacion}
        pie={
          <>
            <Boton variante="secondary" onClick={cerrarImportacion}>
              Cerrar
            </Boton>
            <Boton onClick={() => void importarCsv()} cargando={importando} disabled={!archivoImportacion} icono="upload">
              Importar
            </Boton>
          </>
        }
      >
        <div className="upload-files">
          {/* Zona para elegir o arrastrar el archivo CSV desde el equipo */}
          <label
            className={`upload-dropzone${arrastrando ? " upload-dropzone--active" : ""}`}
            htmlFor="client-csv"
            onDragOver={alArrastrarSobre}
            onDragLeave={alSalirArrastre}
            onDrop={alSoltarArchivo}
          >
            <span className="upload-dropzone__icon" aria-hidden="true">
              <Icono nombre="upload" />
            </span>
            <strong className="upload-dropzone__title">Selecciona tu archivo CSV</strong>
            <span className="upload-dropzone__hint">Haz clic para elegirlo desde tu equipo o arrástralo aquí</span>
            <span className="upload-dropzone__action">Elegir archivo</span>
            <input
              ref={refArchivo}
              id="client-csv"
              className="visually-hidden"
              type="file"
              accept=".csv,text/csv"
              onChange={(evento) => seleccionarArchivo(evento.target.files?.[0] ?? null)}
            />
          </label>

          {/* Ficha del archivo elegido con opción de quitarlo */}
          {archivoImportacion ? (
            <div className="upload-file">
              <span className="upload-file__icon" aria-hidden="true">
                <Icono nombre="folder" />
              </span>
              <div className="upload-file__info">
                <strong className="upload-file__name">{archivoImportacion.name}</strong>
                <span className="upload-file__size">{formatearPeso(archivoImportacion.size)}</span>
              </div>
              <button type="button" className="upload-file__remove" aria-label="Quitar archivo" onClick={quitarArchivo}>
                <Icono nombre="close" />
              </button>
            </div>
          ) : (
            <p className="upload-files__hint">Formato permitido: .csv</p>
          )}

          {mensajeImportacion && <p className="alert alert--success">{mensajeImportacion}</p>}
          {erroresImportacion.length > 0 && (
            <ul className="form-errors" role="alert">
              {erroresImportacion.map((mensaje) => (
                <li key={mensaje}>{mensaje}</li>
              ))}
            </ul>
          )}
        </div>
      </Modal>
    </>
  );
}
