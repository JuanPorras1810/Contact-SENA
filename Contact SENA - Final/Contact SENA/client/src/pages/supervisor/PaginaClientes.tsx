// Dependencias del módulo
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  EsquemaCrearCliente,
  type FilaCliente,
  type Geografia,
  type CatalogosOperativos,
} from "shared";
import { Boton } from "../../components/ui/Boton";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { Icono } from "../../components/ui/Icono";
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
  const [guardando, setGuardando] = useState(false);
  const [importacionAbierta, setImportacionAbierta] = useState(false);
  const [archivoImportacion, setArchivoImportacion] = useState<File | null>(null);
  const [erroresImportacion, setErroresImportacion] = useState<string[]>([]);
  const [importando, setImportando] = useState(false);
  const [mensajeImportacion, setMensajeImportacion] = useState<string | null>(null);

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

  // Actualiza un campo del formulario
  const actualizar = (clave: keyof FormularioCliente, valor: string): void => setFormulario({ ...formulario, [clave]: valor });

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
      setErroresFormulario(resultado.errores);
      return;
    }
    setGuardando(true);
    setErroresFormulario([]);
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

  // Prepara todos los datos del contacto para su ficha
  const informacionDetalle = detalleCliente
    ? [
        { etiqueta: "Código", valor: String(detalleCliente.id) },
        { etiqueta: "Tipo de documento", valor: catalogos?.tiposDocumento.find((elemento) => elemento.id === detalleCliente.idTipoDocumento)?.nombre ?? "No especificado" },
        { etiqueta: "Documento", valor: detalleCliente.documento || "No registrado" },
        { etiqueta: "Nombre completo", valor: detalleCliente.nombre || "No registrado" },
        { etiqueta: "Correo electrónico", valor: detalleCliente.correo || "No registrado" },
        { etiqueta: "Teléfono principal", valor: detalleCliente.telefono || "No registrado" },
        { etiqueta: "Teléfono alternativo", valor: detalleCliente.telefonoAlternativo || "No registrado" },
        { etiqueta: "Dirección", valor: detalleCliente.direccion || "No registrada" },
        { etiqueta: "Barrio", valor: geografia?.barrios.find((elemento) => elemento.id === detalleCliente.idBarrio)?.nombre ?? "No registrado" },
        { etiqueta: "Municipio", valor: geografia?.municipios.find((elemento) => elemento.id === detalleCliente.idMunicipio)?.nombre ?? "No registrado" },
        { etiqueta: "Departamento", valor: geografia?.departamentos.find((elemento) => elemento.id === detalleCliente.idDepartamento)?.nombre ?? "No registrado" },
        { etiqueta: "Campaña", valor: `#${detalleCliente.idCampana} · ${detalleCliente.campana}` },
        { etiqueta: "Observaciones", valor: detalleCliente.observacion || "Sin observaciones" },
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
        <a className="button button--secondary" href="/templates/clientes/plantilla_clientes.csv" download>
          <Icono nombre="download" className="button__icon" />
          Descargar Plantilla CSV
        </a>
        <Boton variante="secondary" className="button--success" icono="upload" onClick={() => setImportacionAbierta(true)}>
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
            { clave: "document", encabezado: "Documento", renderizar: (fila) => fila.documento ?? "—" },
            { clave: "campaign", encabezado: "Campaña", renderizar: (fila) => fila.campana },
            { clave: "email", encabezado: "Correo", renderizar: (fila) => fila.correo ?? "—" },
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
          <div className="detail-grid contact-detail-grid">
            {informacionDetalle.map((elemento) => (
              <div key={elemento.etiqueta}>
                <span className="detail-label">{elemento.etiqueta}</span>
                <p>{elemento.valor}</p>
              </div>
            ))}
          </div>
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
            obligatorio
          />
          <CampoSeleccion
            etiqueta="Tipo de documento"
            id="client-document-type"
            valor={formulario.idTipoDocumento}
            onChange={(evento) => actualizar("idTipoDocumento", evento.target.value)}
            opciones={(catalogos?.tiposDocumento ?? []).map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
            marcador="Selecciona"
          />
          <CampoTexto
            etiqueta="Número de documento"
            id="client-document"
            valor={formulario.documento}
            onChange={(evento) => actualizar("documento", evento.target.value)}
            maxLength={11}
          />
          <CampoTexto
            etiqueta="Nombre completo"
            id="client-name"
            valor={formulario.nombre}
            onChange={(evento) => actualizar("nombre", evento.target.value)}
            maxLength={60}
          />
          <CampoTexto
            etiqueta="Teléfono principal"
            id="client-phone"
            valor={formulario.telefono}
            onChange={(evento) => actualizar("telefono", evento.target.value)}
            inputMode="numeric"
            maxLength={10}
            obligatorio
          />
          <CampoTexto
            etiqueta="Teléfono alternativo"
            id="client-phone-alt"
            valor={formulario.telefonoAlternativo}
            onChange={(evento) => actualizar("telefonoAlternativo", evento.target.value)}
            inputMode="numeric"
            maxLength={10}
          />
          <CampoTexto
            etiqueta="Correo electrónico"
            id="client-email"
            type="email"
            valor={formulario.correo}
            onChange={(evento) => actualizar("correo", evento.target.value)}
            maxLength={100}
          />
          <CampoTexto
            etiqueta="Dirección"
            id="client-address"
            valor={formulario.direccion}
            onChange={(evento) => actualizar("direccion", evento.target.value)}
            maxLength={60}
          />
          <CampoSeleccion
            etiqueta="Departamento"
            id="client-department"
            valor={formulario.idDepartamento}
            onChange={(evento) => setFormulario({ ...formulario, idDepartamento: evento.target.value, idMunicipio: "", idBarrio: "" })}
            opciones={departamentos.map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
            marcador="Selecciona"
          />
          <CampoSeleccion
            etiqueta="Municipio"
            id="client-municipality"
            valor={formulario.idMunicipio}
            onChange={(evento) => setFormulario({ ...formulario, idMunicipio: evento.target.value, idBarrio: "" })}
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
          />
          <CampoAreaTexto
            etiqueta="Observaciones"
            id="client-observation"
            valor={formulario.observacion}
            onChange={(evento) => actualizar("observacion", evento.target.value)}
            maxLength={300}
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
        titulo="Importar contactos desde CSV"
        alCerrar={() => setImportacionAbierta(false)}
        pie={
          <>
            <Boton variante="secondary" onClick={() => setImportacionAbierta(false)}>
              Cerrar
            </Boton>
            <Boton onClick={() => void importarCsv()} cargando={importando} icono="upload">
              Importar
            </Boton>
          </>
        }
      >
        <div className="stack stack--gap">
          <p>
            El archivo debe incluir las columnas <strong>campaña</strong>, <strong>telefono</strong>,{" "}
            <strong>tipo_documento</strong>, <strong>numero_documento</strong>, <strong>nombre_completo</strong>,{" "}
            <strong>correo</strong>, <strong>direccion</strong> y <strong>observaciones</strong>.
          </p>
          <div className="field">
            <label className="field__label" htmlFor="client-csv">
              Archivo CSV
            </label>
            <input
              id="client-csv"
              className="input input--file"
              type="file"
              accept=".csv,text/csv"
              onChange={(evento) => setArchivoImportacion(evento.target.files?.[0] ?? null)}
            />
            {archivoImportacion && <p className="field__hint">Archivo seleccionado: {archivoImportacion.name}</p>}
          </div>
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
