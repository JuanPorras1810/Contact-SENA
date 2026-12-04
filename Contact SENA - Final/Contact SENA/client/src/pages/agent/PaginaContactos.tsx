// Dependencias del módulo
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  EsquemaCrearInteraccion,
  EsquemaSeguimiento,
  type CasoAgente,
  type ClienteAsignado,
  type InteraccionHoy,
  type FilaTrazabilidad,
} from "shared";
import { useAutenticacion } from "../../context/ContextoAutenticacion";
import { Insignia } from "../../components/ui/Insignia";
import { Boton } from "../../components/ui/Boton";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { CampoSeleccion, CampoTexto, CampoAreaTexto } from "../../components/ui/CampoFormulario";
import { Modal } from "../../components/ui/Modal";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { IdentidadAgente } from "../../components/ui/IdentidadAgente";
import { api } from "../../lib/api";
import { formatearFecha, formatearFechaHora, formatearDuracion, formatearSegundos, tonoEstado, hoy } from "../../lib/formato";
import { mensajeError, validar } from "../../lib/validacion";

// Tipificación disponible para una campaña
interface OpcionTipificacion {
  id: number;
  nombre: string;
  estado: string;
}

// Formulario de primer contacto
interface FormularioContacto {
  idTipificacion: string;
  motivo: string;
  observacion: string;
  fechaRellamada: string;
}

// Formulario de seguimiento
interface FormularioSeguimiento {
  idTipificacion: string;
  motivo: string;
  observacion: string;
  fechaRellamada: string;
}

// Formulario vacío
const formularioVacio: FormularioContacto = { idTipificacion: "", motivo: "", observacion: "", fechaRellamada: "" };

// Convierte un valor datetime-local a formato MySQL
const aFechaHoraSql = (valor: string): string | undefined => {
  if (!valor) return undefined;
  return `${valor.replace("T", " ")}${valor.length === 16 ? ":00" : ""}`;
};

// Calcula la hora y duración de una llamada finalizada
const tiemposLlamada = (iniciadoEn: number, finalizadoEn: number): { horaInicio: string; horaFin: string; duracion: string } => {
  const segundos = Math.max(0, Math.floor((finalizadoEn - iniciadoEn) / 1000));
  return {
    horaInicio: new Date(iniciadoEn).toTimeString().slice(0, 8),
    horaFin: new Date(finalizadoEn).toTimeString().slice(0, 8),
    duracion: formatearDuracion(`${Math.floor(segundos / 3600)}:${Math.floor((segundos % 3600) / 60)}:${segundos % 60}`),
  };
};

// Propiedades del simulador de llamada
interface PropiedadesLlamadaSimulada {
  telefonoPrincipal: string;
  telefonoAlternativo: string | null;
  seleccion: "principal" | "secundario";
  alSeleccionar: (valor: "principal" | "secundario") => void;
  iniciadaEn: number | null;
  finalizadaEn: number | null;
  segundos: number;
  alIniciar: () => void;
  alFinalizar: () => void;
}

// Simulador de llamada con selección de línea, cronómetro y estado
function LlamadaSimulada({
  telefonoPrincipal,
  telefonoAlternativo,
  seleccion,
  alSeleccionar,
  iniciadaEn,
  finalizadaEn,
  segundos,
  alIniciar,
  alFinalizar,
}: PropiedadesLlamadaSimulada) {
  // Determina el número de la línea seleccionada
  const numeroSeleccionado = seleccion === "secundario" && telefonoAlternativo ? telefonoAlternativo : telefonoPrincipal;
  // Describe el estado actual de la llamada
  const estado = !iniciadaEn
    ? `Listo para marcar al ${numeroSeleccionado}`
    : !finalizadaEn
      ? `Llamando al ${numeroSeleccionado}...`
      : `Llamada finalizada (${numeroSeleccionado})`;

  return (
    <div className="call-panel">
      <div className="call-phones" role="group" aria-label="Seleccionar línea para llamar">
        <button
          type="button"
          className={`call-phone${seleccion === "principal" ? " call-phone--active" : ""}`}
          aria-pressed={seleccion === "principal"}
          onClick={() => alSeleccionar("principal")}
          disabled={Boolean(iniciadaEn)}
        >
          <span className="call-phone__label">Línea principal</span>
          <strong className="call-phone__number">{telefonoPrincipal}</strong>
        </button>
        <button
          type="button"
          className={`call-phone${seleccion === "secundario" ? " call-phone--active" : ""}`}
          aria-pressed={seleccion === "secundario"}
          onClick={() => alSeleccionar("secundario")}
          disabled={!telefonoAlternativo || Boolean(iniciadaEn)}
        >
          <span className="call-phone__label">Línea secundaria</span>
          <strong className="call-phone__number">{telefonoAlternativo ?? "No registrado"}</strong>
        </button>
      </div>
      <div className="call-actions">
        {!iniciadaEn ? (
          <Boton icono="phone" onClick={alIniciar}>
            Hacer llamada
          </Boton>
        ) : !finalizadaEn ? (
          <Boton variante="danger" icono="pause" onClick={alFinalizar}>
            Finalizar llamada
          </Boton>
        ) : null}
        <span className="call-status" aria-live="polite">
          {estado}
        </span>
        <strong className="call-timer">{formatearSegundos(segundos)}</strong>
      </div>
    </div>
  );
}

// Normaliza texto para búsquedas sin tildes ni mayúsculas
const normalizar = (valor: string): string => valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");

// Página de contactos del agente
export function PaginaContactos() {
  const { usuario } = useAutenticacion();
  const [asignados, setAsignados] = useState<ClienteAsignado[]>([]);
  const [casos, setCasos] = useState<CasoAgente[]>([]);
  const [filasHoy, setFilasHoy] = useState<InteraccionHoy[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [tipoBusqueda, setTipoBusqueda] = useState<"id" | "client" | "campaign">("id");
  const [busqueda, setBusqueda] = useState("");

  const [contacto, setContacto] = useState<ClienteAsignado | null>(null);
  const [catalogosContacto, setCatalogosContacto] = useState<OpcionTipificacion[]>([]);
  const [formularioContacto, setFormularioContacto] = useState<FormularioContacto>(formularioVacio);
  const [erroresContacto, setErroresContacto] = useState<string[]>([]);
  const [guardandoContacto, setGuardandoContacto] = useState(false);

  const [casoActivo, setCasoActivo] = useState<CasoAgente | null>(null);
  const [catalogosCaso, setCatalogosCaso] = useState<OpcionTipificacion[]>([]);
  const [formularioCaso, setFormularioCaso] = useState<FormularioSeguimiento>(formularioVacio);
  const [erroresCaso, setErroresCaso] = useState<string[]>([]);
  const [guardandoCaso, setGuardandoCaso] = useState(false);

  const [trazabilidadAbierta, setTrazabilidadAbierta] = useState(false);
  const [tituloTrazabilidad, setTituloTrazabilidad] = useState("");
  const [filasTrazabilidad, setFilasTrazabilidad] = useState<FilaTrazabilidad[]>([]);

  const [notificacionesAbiertas, setNotificacionesAbiertas] = useState(false);
  const [telefonoSeleccionado, setTelefonoSeleccionado] = useState<"principal" | "secundario">("principal");
  const [llamadaIniciadaEn, setLlamadaIniciadaEn] = useState<number | null>(null);
  const [llamadaFinalizadaEn, setLlamadaFinalizadaEn] = useState<number | null>(null);
  const [segundosLlamada, setSegundosLlamada] = useState(0);

  // Carga contactos asignados, casos y gestiones de hoy
  const cargar = useCallback(async (): Promise<void> => {
    if (!usuario) return;
    try {
      const [datosAsignados, datosCasos, datosHoy] = await Promise.all([
        api.get<{ datos: ClienteAsignado[] }>("/api/clientes/asignados", { idAgente: usuario.id }),
        api.get<{ datos: CasoAgente[] }>("/api/interacciones/casos"),
        api.get<{ datos: InteraccionHoy[] }>("/api/interacciones/hoy"),
      ]);
      setAsignados(datosAsignados.datos);
      setCasos(datosCasos.datos);
      setFilasHoy(datosHoy.datos);
      setError(null);
    } catch (fallo) {
      setError(mensajeError(fallo));
    } finally {
      setCargando(false);
    }
  }, [usuario]);

  // Carga inicial y refresco periódico de casos
  useEffect(() => {
    void cargar();
    // Programa el refresco automático
    const temporizador = window.setInterval(() => void cargar(), 30000);
    return () => window.clearInterval(temporizador);
  }, [cargar]);

  // Actualiza el cronómetro mientras la llamada está en curso
  useEffect(() => {
    if (!llamadaIniciadaEn || llamadaFinalizadaEn) return;
    const intervalo = window.setInterval(
      () => setSegundosLlamada(Math.floor((Date.now() - llamadaIniciadaEn) / 1000)),
      1000,
    );
    return () => window.clearInterval(intervalo);
  }, [llamadaIniciadaEn, llamadaFinalizadaEn]);

  // Reinicia el simulador al abrir un formulario
  const reiniciarLlamada = (): void => {
    setTelefonoSeleccionado("principal");
    setLlamadaIniciadaEn(null);
    setLlamadaFinalizadaEn(null);
    setSegundosLlamada(0);
  };

  // Inicia el cronómetro de la llamada
  const iniciarLlamada = (): void => {
    setLlamadaIniciadaEn(Date.now());
    setLlamadaFinalizadaEn(null);
    setSegundosLlamada(0);
  };

  // Detiene el cronómetro de la llamada
  const finalizarLlamada = (): void => {
    if (!llamadaIniciadaEn) return;
    const fin = Date.now();
    setLlamadaFinalizadaEn(fin);
    setSegundosLlamada(Math.floor((fin - llamadaIniciadaEn) / 1000));
  };

  // Carga las tipificaciones de una campaña
  const cargarTipificaciones = async (idCampana: number): Promise<OpcionTipificacion[]> => {
    const carga = await api.get<{ tipificaciones: OpcionTipificacion[] }>("/api/interacciones/catalogos", { idCampana });
    return carga.tipificaciones;
  };

  // Abre el formulario de primer contacto
  const abrirContacto = async (elemento: ClienteAsignado): Promise<void> => {
    setContacto(elemento);
    setFormularioContacto(formularioVacio);
    setErroresContacto([]);
    reiniciarLlamada();
    try {
      setCatalogosContacto(await cargarTipificaciones(elemento.idCampana));
    } catch (fallo) {
      setErroresContacto([mensajeError(fallo)]);
    }
  };

  // Registra la gestión de primer contacto
  const guardarContacto = async (): Promise<void> => {
    if (!contacto || !usuario || !llamadaIniciadaEn || !llamadaFinalizadaEn) return;
    // Calcula los tiempos de la llamada
    const tiempos = tiemposLlamada(llamadaIniciadaEn, llamadaFinalizadaEn);
    const body = {
      idAsignacion: contacto.idAsignacion,
      idAgente: usuario.id,
      idTipificacion: Number(formularioContacto.idTipificacion),
      motivo: formularioContacto.motivo,
      observacion: formularioContacto.observacion,
      fecha: hoy(),
      horaInicio: tiempos.horaInicio,
      horaFin: tiempos.horaFin,
      duracion: tiempos.duracion,
      fechaRellamada: aFechaHoraSql(formularioContacto.fechaRellamada),
    };
    // Valida la gestión antes de enviarla
    const resultado = validar(EsquemaCrearInteraccion, body);
    if (!resultado.correcto) {
      setErroresContacto(resultado.errores);
      return;
    }
    setGuardandoContacto(true);
    setErroresContacto([]);
    try {
      await api.post("/api/interacciones", resultado.datos);
      setContacto(null);
      setAviso("Gestión registrada correctamente.");
      await cargar();
    } catch (fallo) {
      setErroresContacto([mensajeError(fallo)]);
    } finally {
      setGuardandoContacto(false);
    }
  };

  // Abre el seguimiento de un caso
  const abrirSeguimiento = async (elemento: CasoAgente): Promise<void> => {
    setCasoActivo(elemento);
    setFormularioCaso(formularioVacio);
    setErroresCaso([]);
    reiniciarLlamada();
    try {
      setCatalogosCaso(await cargarTipificaciones(elemento.idCampana));
    } catch (fallo) {
      setErroresCaso([mensajeError(fallo)]);
    }
  };

  // Registra el seguimiento del caso
  const guardarSeguimiento = async (): Promise<void> => {
    if (!casoActivo || !llamadaIniciadaEn || !llamadaFinalizadaEn) return;
    // Calcula los tiempos del seguimiento
    const tiempos = tiemposLlamada(llamadaIniciadaEn, llamadaFinalizadaEn);
    const body = {
      idTipificacion: Number(formularioCaso.idTipificacion),
      motivo: formularioCaso.motivo,
      observacion: formularioCaso.observacion,
      fecha: hoy(),
      horaInicio: tiempos.horaInicio,
      horaFin: tiempos.horaFin,
      duracion: tiempos.duracion,
      fechaRellamada: aFechaHoraSql(formularioCaso.fechaRellamada),
    };
    // Valida el seguimiento antes de enviarlo
    const resultado = validar(EsquemaSeguimiento, body);
    if (!resultado.correcto) {
      setErroresCaso(resultado.errores);
      return;
    }
    setGuardandoCaso(true);
    setErroresCaso([]);
    try {
      await api.post(`/api/interacciones/casos/${casoActivo.id}/seguimiento`, resultado.datos);
      setCasoActivo(null);
      setAviso("Seguimiento registrado correctamente.");
      await cargar();
    } catch (fallo) {
      setErroresCaso([mensajeError(fallo)]);
    } finally {
      setGuardandoCaso(false);
    }
  };

  // Abre la trazabilidad de un cliente
  const abrirTrazabilidad = async (idCliente: number, etiqueta: string): Promise<void> => {
    setTituloTrazabilidad(etiqueta);
    setTrazabilidadAbierta(true);
    try {
      const carga = await api.get<{ datos: FilaTrazabilidad[] }>(`/api/interacciones/cliente/${idCliente}/trazabilidad`);
      setFilasTrazabilidad(carga.datos);
    } catch (fallo) {
      setError(mensajeError(fallo));
      setFilasTrazabilidad([]);
    }
  };

  // Normaliza el término de búsqueda
  const termino = busqueda.trim().toLocaleLowerCase("es");

  // Filtra los contactos asignados según el criterio activo
  const filtrados = useMemo(() => {
    if (!termino) return asignados;
    return asignados.filter((elemento) => {
      if (tipoBusqueda === "id") return normalizar(String(elemento.id)).includes(normalizar(termino));
      if (tipoBusqueda === "campaign") return normalizar(elemento.campana).includes(normalizar(termino));
      return normalizar(elemento.nombre ?? "").includes(normalizar(termino));
    });
  }, [asignados, termino, tipoBusqueda]);

  // Convierte tipificaciones en opciones de lista
  const opcionesTipificacion = (elementos: OpcionTipificacion[]) =>
    elementos.map((elemento) => ({ valor: String(elemento.id), etiqueta: `${elemento.nombre} · ${elemento.estado}` }));

  // Casos abiertos cuya rellamada ya está programada o vencida
  const casosListos = casos.filter((elemento) => {
    if (elemento.cerrado || !elemento.fechaRellamada) return false;
    const fecha = new Date(elemento.fechaRellamada.replace(" ", "T")).getTime();
    return Number.isFinite(fecha) && fecha <= Date.now();
  });

  if (cargando) return <IndicadorCarga etiqueta="Cargando contactos asignados" />;

  return (
    <>
      <EncabezadoPagina
        titulo="Contactos asignados"
        descripcion="Gestiona tus contactos pendientes y el seguimiento de casos abiertos."
        acciones={
          <Boton variante="secondary" icono="history" onClick={() => void cargar()}>
            Actualizar
          </Boton>
        }
      />
      {error && <p className="alert alert--error">{error}</p>}
      {aviso && <p className="alert alert--success">{aviso}</p>}

      {/* Avisos de casos listos para rellamar */}
      <div className="notification-bar">
        <Boton
          variante="secondary"
          icono="bell"
          aria-expanded={notificacionesAbiertas}
          onClick={() => setNotificacionesAbiertas(!notificacionesAbiertas)}
        >
          Rellamadas ({casosListos.length})
        </Boton>
        {notificacionesAbiertas && (
          <div className="notification-panel" role="region" aria-label="Casos listos para rellamar">
            <p className="notification-panel__title">Casos listos para rellamar</p>
            {casosListos.length === 0 ? (
              <p className="notification-panel__empty">No hay casos listos para rellamar.</p>
            ) : (
              casosListos.map((elemento) => (
                <button
                  key={elemento.id}
                  type="button"
                  className="notification-item"
                  onClick={() => {
                    setNotificacionesAbiertas(false);
                    void abrirSeguimiento(elemento);
                  }}
                >
                  <strong>{elemento.nombreCliente ?? `#${elemento.idCliente}`}</strong>
                  <span>
                    {elemento.telefono} · {elemento.campana} · {formatearFechaHora(elemento.fechaRellamada)}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <Tarjeta titulo="Contactos pendientes" subtitulo={`${filtrados.length} asignaciones activas`}>
        <div className="toolbar">
          <div className="filters filters--inline">
            <CampoSeleccion
              etiqueta="Buscar por"
              id="contact-search-type"
              valor={tipoBusqueda}
              onChange={(evento) => setTipoBusqueda(evento.target.value as "id" | "client" | "campaign")}
              opciones={[
                { valor: "id", etiqueta: "Código" },
                { valor: "client", etiqueta: "Contacto" },
                { valor: "campaign", etiqueta: "Campaña" },
              ]}
            />
            <CampoTexto
              etiqueta="Término de búsqueda"
              id="contact-search"
              valor={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              marcador="Escribe para filtrar"
            />
          </div>
        </div>
        <TablaDatos
          etiqueta="Contactos pendientes"
          claveFila={(fila) => fila.idAsignacion}
          filas={filtrados}
          mensajeVacio="No tienes contactos pendientes por gestionar."
          columnas={[
            { clave: "id", encabezado: "Código", renderizar: (fila) => `#${fila.id}` },
            {
              clave: "contact",
              encabezado: "Contacto",
              renderizar: (fila) => (
                <div className="stack">
                  <strong>{fila.nombre ?? "Sin nombre"}</strong>
                  <small className="muted">{fila.telefono}{fila.telefonoAlternativo ? ` / ${fila.telefonoAlternativo}` : ""}</small>
                </div>
              ),
            },
            { clave: "campaign", encabezado: "Campaña", renderizar: (fila) => fila.campana },
            { clave: "typification", encabezado: "Tipificación", renderizar: (fila) => fila.tipificacion ?? "—" },
            { clave: "observation", encabezado: "Observaciones", renderizar: (fila) => fila.observacion ?? "—" },
            { clave: "duration", encabezado: "Tiempo", renderizar: (fila) => formatearDuracion(fila.duracion) },
            {
              clave: "status",
              encabezado: "Estado",
              renderizar: (fila) => <Insignia tono={fila.atendido ? "success" : "warning"}>{fila.atendido ? "Gestionado" : "Pendiente"}</Insignia>,
            },
            {
              clave: "actions",
              encabezado: "Acciones",
              renderizar: (fila) => (
                <div className="row-actions">
                  <Boton variante="primary" icono="phone" onClick={() => void abrirContacto(fila)}>
                    Gestionar
                  </Boton>
                  <Boton variante="ghost" icono="eye" onClick={() => void abrirTrazabilidad(fila.id, fila.nombre ?? `#${fila.id}`)}>
                    Trazabilidad
                  </Boton>
                </div>
              ),
            },
          ]}
        />
      </Tarjeta>

      <Tarjeta titulo="Casos en seguimiento" subtitulo={`${casos.length} casos abiertos`}>
        <TablaDatos
          etiqueta="Casos en seguimiento"
          claveFila={(fila) => fila.id}
          filas={casos}
          mensajeVacio="No tienes casos abiertos."
          columnas={[
            { clave: "id", encabezado: "Caso", renderizar: (fila) => `#${fila.id}` },
            {
              clave: "client",
              encabezado: "Contacto",
              renderizar: (fila) => (
                <div className="stack">
                  <strong>{fila.nombreCliente ?? `#${fila.idCliente}`}</strong>
                  <small className="muted">{fila.telefono}</small>
                </div>
              ),
            },
            { clave: "campaign", encabezado: "Campaña", renderizar: (fila) => fila.campana },
            { clave: "followup", encabezado: "Rellamada", renderizar: (fila) => formatearFechaHora(fila.fechaRellamada) },
            { clave: "observation", encabezado: "Última observación", renderizar: (fila) => fila.observacion },
            {
              clave: "actions",
              encabezado: "Acciones",
              renderizar: (fila) => (
                <div className="row-actions">
                  <Boton variante="secondary" icono="history" onClick={() => void abrirSeguimiento(fila)}>
                    Seguimiento
                  </Boton>
                  <Boton variante="ghost" icono="eye" onClick={() => void abrirTrazabilidad(fila.idCliente, fila.nombreCliente ?? `#${fila.idCliente}`)}>
                    Trazabilidad
                  </Boton>
                </div>
              ),
            },
          ]}
        />
      </Tarjeta>

      <Tarjeta titulo="Gestiones de hoy" subtitulo={`${filasHoy.length} interacciones`}>
        <TablaDatos
          etiqueta="Gestiones de hoy"
          claveFila={(fila) => fila.id}
          filas={filasHoy}
          mensajeVacio="Aún no has registrado gestiones hoy."
          columnas={[
            { clave: "id", encabezado: "Código", renderizar: (fila) => `#${fila.id}` },
            { clave: "client", encabezado: "Contacto", renderizar: (fila) => fila.nombreCliente ?? `#${fila.idCliente}` },
            { clave: "campaign", encabezado: "Campaña", renderizar: (fila) => fila.campana },
            { clave: "typification", encabezado: "Tipificación", renderizar: (fila) => fila.tipificacion },
            { clave: "observation", encabezado: "Observación", renderizar: (fila) => fila.observacion },
            { clave: "duration", encabezado: "Duración", renderizar: (fila) => formatearDuracion(fila.duracion) },
            {
              clave: "status",
              encabezado: "Estado",
              renderizar: (fila) => <Insignia tono={tonoEstado(fila.estado)}>{fila.estado}</Insignia>,
            },
            {
              clave: "actions",
              encabezado: "Acciones",
              renderizar: (fila) => (
                <Boton variante="ghost" icono="eye" onClick={() => void abrirTrazabilidad(fila.idCliente, fila.nombreCliente ?? `#${fila.idCliente}`)}>
                  Trazabilidad
                </Boton>
              ),
            },
          ]}
        />
      </Tarjeta>

      <Modal
        abierto={contacto !== null}
        titulo={`Gestión de contacto · ${contacto?.nombre ?? ""}`}
        alCerrar={() => setContacto(null)}
        ancho
        pie={
          <>
            <Boton variante="secondary" onClick={() => setContacto(null)}>
              Cancelar
            </Boton>
            <Boton onClick={() => void guardarContacto()} cargando={guardandoContacto} icono="check" disabled={!llamadaIniciadaEn || !llamadaFinalizadaEn}>
              Guardar gestión
            </Boton>
          </>
        }
      >
        {contacto && (
          <div className="stack stack--gap">
            <div className="detail-grid">
              <div>
                <span className="detail-label">Contacto</span>
                <p>{contacto.nombre ?? `#${contacto.id}`}</p>
              </div>
              <div>
                <span className="detail-label">Teléfono</span>
                <p>{contacto.telefono}{contacto.telefonoAlternativo ? ` / ${contacto.telefonoAlternativo}` : ""}</p>
              </div>
              <div>
                <span className="detail-label">Campaña</span>
                <p>{contacto.campana}</p>
              </div>
              <div>
                <span className="detail-label">Ubicación</span>
                <p>{[contacto.barrio, contacto.municipio, contacto.departamento].filter(Boolean).join(", ") || "Sin registro"}</p>
              </div>
              <div>
                <span className="detail-label">Dirección</span>
                <p>{contacto.direccion ?? "Sin registro"}</p>
              </div>
              <div>
                <span className="detail-label">Observaciones</span>
                <p>{contacto.observacion ?? "Sin observaciones"}</p>
              </div>
            </div>
            {/* Protocolo PDF de la campaña */}
            {contacto.pdfCampana && (
              <a
                className="button button--secondary pdf-link"
                href={contacto.pdfCampana}
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir protocolo PDF
              </a>
            )}
            {/* Simulador de llamada con selección de línea y cronómetro */}
            <LlamadaSimulada
              telefonoPrincipal={contacto.telefono}
              telefonoAlternativo={contacto.telefonoAlternativo}
              seleccion={telefonoSeleccionado}
              alSeleccionar={setTelefonoSeleccionado}
              iniciadaEn={llamadaIniciadaEn}
              finalizadaEn={llamadaFinalizadaEn}
              segundos={segundosLlamada}
              alIniciar={iniciarLlamada}
              alFinalizar={finalizarLlamada}
            />
            {/* Resumen de tiempos registrados para la llamada */}
            <div className="detail-grid">
              <div>
                <span className="detail-label">Inicio</span>
                <p>{llamadaIniciadaEn ? new Date(llamadaIniciadaEn).toTimeString().slice(0, 8) : "—"}</p>
              </div>
              <div>
                <span className="detail-label">Fin</span>
                <p>{llamadaFinalizadaEn ? new Date(llamadaFinalizadaEn).toTimeString().slice(0, 8) : "—"}</p>
              </div>
              <div>
                <span className="detail-label">Duración</span>
                <p>{formatearSegundos(segundosLlamada)}</p>
              </div>
            </div>
            <div className="form-grid">
              <CampoSeleccion
                etiqueta="Tipificación"
                id="contact-typification"
                valor={formularioContacto.idTipificacion}
                onChange={(evento) => setFormularioContacto({ ...formularioContacto, idTipificacion: evento.target.value })}
                opciones={opcionesTipificacion(catalogosContacto)}
                marcador="Selecciona una tipificación"
                className="field--full"
                obligatorio
              />
              <CampoTexto
                etiqueta="Motivo"
                id="contact-reason"
                valor={formularioContacto.motivo}
                onChange={(evento) => setFormularioContacto({ ...formularioContacto, motivo: evento.target.value })}
                maxLength={500}
                className="field--full"
                obligatorio
              />
              <CampoAreaTexto
                etiqueta="Observación"
                id="contact-observation"
                valor={formularioContacto.observacion}
                onChange={(evento) => setFormularioContacto({ ...formularioContacto, observacion: evento.target.value })}
                maxLength={300}
                className="field--full"
                obligatorio
              />
              <CampoTexto
                etiqueta="Fecha y hora de rellamada"
                id="contact-followup"
                type="datetime-local"
                valor={formularioContacto.fechaRellamada}
                onChange={(evento) => setFormularioContacto({ ...formularioContacto, fechaRellamada: evento.target.value })}
                ayuda="Obligatoria cuando la tipificación deja el caso en proceso."
                className="field--full"
              />
              {erroresContacto.length > 0 && (
                <ul className="form-errors" role="alert">
                  {erroresContacto.map((mensaje) => (
                    <li key={mensaje}>{mensaje}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        abierto={casoActivo !== null}
        titulo={`Seguimiento del caso ${casoActivo ? `#${casoActivo.id}` : ""}`}
        alCerrar={() => setCasoActivo(null)}
        ancho
        pie={
          <>
            <Boton variante="secondary" onClick={() => setCasoActivo(null)}>
              Cancelar
            </Boton>
            <Boton onClick={() => void guardarSeguimiento()} cargando={guardandoCaso} icono="check" disabled={!llamadaIniciadaEn || !llamadaFinalizadaEn}>
              Guardar seguimiento
            </Boton>
          </>
        }
      >
        {casoActivo && (
          <div className="stack stack--gap">
            <div className="detail-grid">
              <div>
                <span className="detail-label">Contacto</span>
                <p>{casoActivo.nombreCliente ?? `#${casoActivo.idCliente}`}</p>
              </div>
              <div>
                <span className="detail-label">Teléfono</span>
                <p>{casoActivo.telefono}{casoActivo.telefonoAlternativo ? ` / ${casoActivo.telefonoAlternativo}` : ""}</p>
              </div>
              <div>
                <span className="detail-label">Campaña</span>
                <p>{casoActivo.campana}</p>
              </div>
              <div>
                <span className="detail-label">Rellamada programada</span>
                <p>{formatearFechaHora(casoActivo.fechaRellamada)}</p>
              </div>
            </div>
            {/* Protocolo PDF de la campaña */}
            {casoActivo.pdfCampana && (
              <a
                className="button button--secondary pdf-link"
                href={casoActivo.pdfCampana}
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir protocolo PDF
              </a>
            )}
            {/* Simulador de llamada con selección de línea y cronómetro */}
            <LlamadaSimulada
              telefonoPrincipal={casoActivo.telefono}
              telefonoAlternativo={casoActivo.telefonoAlternativo}
              seleccion={telefonoSeleccionado}
              alSeleccionar={setTelefonoSeleccionado}
              iniciadaEn={llamadaIniciadaEn}
              finalizadaEn={llamadaFinalizadaEn}
              segundos={segundosLlamada}
              alIniciar={iniciarLlamada}
              alFinalizar={finalizarLlamada}
            />
            {/* Resumen de tiempos registrados para la llamada */}
            <div className="detail-grid">
              <div>
                <span className="detail-label">Inicio</span>
                <p>{llamadaIniciadaEn ? new Date(llamadaIniciadaEn).toTimeString().slice(0, 8) : "—"}</p>
              </div>
              <div>
                <span className="detail-label">Fin</span>
                <p>{llamadaFinalizadaEn ? new Date(llamadaFinalizadaEn).toTimeString().slice(0, 8) : "—"}</p>
              </div>
              <div>
                <span className="detail-label">Duración</span>
                <p>{formatearSegundos(segundosLlamada)}</p>
              </div>
            </div>
            <div className="form-grid">
              <CampoSeleccion
                etiqueta="Tipificación"
                id="case-typification"
                valor={formularioCaso.idTipificacion}
                onChange={(evento) => setFormularioCaso({ ...formularioCaso, idTipificacion: evento.target.value })}
                opciones={opcionesTipificacion(catalogosCaso)}
                marcador="Selecciona una tipificación"
                className="field--full"
                obligatorio
              />
              <CampoTexto
                etiqueta="Motivo"
                id="case-reason"
                valor={formularioCaso.motivo}
                onChange={(evento) => setFormularioCaso({ ...formularioCaso, motivo: evento.target.value })}
                maxLength={500}
                className="field--full"
              />
              <CampoAreaTexto
                etiqueta="Observación"
                id="case-observation"
                valor={formularioCaso.observacion}
                onChange={(evento) => setFormularioCaso({ ...formularioCaso, observacion: evento.target.value })}
                maxLength={300}
                className="field--full"
                obligatorio
              />
              <CampoTexto
                etiqueta="Fecha y hora de rellamada"
                id="case-followup"
                type="datetime-local"
                valor={formularioCaso.fechaRellamada}
                onChange={(evento) => setFormularioCaso({ ...formularioCaso, fechaRellamada: evento.target.value })}
                ayuda="Obligatoria cuando el caso continúa en proceso."
                className="field--full"
              />
              {erroresCaso.length > 0 && (
                <ul className="form-errors" role="alert">
                  {erroresCaso.map((mensaje) => (
                    <li key={mensaje}>{mensaje}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal abierto={trazabilidadAbierta} titulo={`Trazabilidad · ${tituloTrazabilidad}`} alCerrar={() => setTrazabilidadAbierta(false)} ancho>
        <TablaDatos
          etiqueta="Trazabilidad del contacto"
          claveFila={(fila) => fila.id}
          filas={filasTrazabilidad}
          mensajeVacio="No hay interacciones registradas para este contacto."
          columnas={[
            { clave: "date", encabezado: "Fecha", renderizar: (fila) => formatearFecha(fila.fecha) },
            { clave: "time", encabezado: "Hora", renderizar: (fila) => `${fila.horaInicio} - ${fila.horaFin}` },
            { clave: "type", encabezado: "Tipificación", renderizar: (fila) => fila.tipificacion },
            { clave: "status", encabezado: "Estado", renderizar: (fila) => <Insignia tono={tonoEstado(fila.estado)}>{fila.estado}</Insignia> },
            { clave: "observation", encabezado: "Observación", renderizar: (fila) => fila.observacion },
            { clave: "agent", encabezado: "Agente", renderizar: (fila) => <IdentidadAgente nombre={fila.agente} documento={fila.documentoAgente} foto={fila.fotoAgente} /> },
          ]}
        />
      </Modal>
    </>
  );
}
