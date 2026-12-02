// Dependencias del módulo
import { useCallback, useEffect, useState } from "react";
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

// Página de administración de campañas
export function PaginaCampanas() {
  const [filas, setFilas] = useState<FilaCampana[]>([]);
  const [tipifications, setTipificaciones] = useState<FilaTipificacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState<FilaCampana | null>(null);
  const [formulario, setFormulario] = useState<FormularioCampana>({ nombre: "", fechaInicio: "", fechaFin: "", idsTipificacion: [], archivo: null });
  const [erroresFormulario, setErroresFormulario] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [detalleAbierto, setDetalleAbierto] = useState(false);
  const [filasDetalle, setFilasDetalle] = useState<TipificacionCampana[]>([]);
  const [tituloDetalle, setTituloDetalle] = useState("");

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

  // Abre el formulario de creación o edición
  const abrirFormulario = async (fila?: FilaCampana): Promise<void> => {
    setEditando(fila ?? null);
    setErroresFormulario([]);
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
      setFormulario({ nombre: "", fechaInicio: "", fechaFin: "", idsTipificacion: [], archivo: null });
    }
    setModalAbierto(true);
  };

  // Alterna una tipificación seleccionada
  const alternarTipificacion = (id: number): void => {
    setFormulario({
      ...formulario,
      idsTipificacion: formulario.idsTipificacion.includes(id)
        ? formulario.idsTipificacion.filter((elemento) => elemento !== id)
        : [...formulario.idsTipificacion, id],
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
      setErroresFormulario(resultado.errores);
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

  // Filtra campañas por nombre
  const filtrados = filas.filter((fila) => fila.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()));

  if (cargando) return <IndicadorCarga etiqueta="Cargando campañas" />;

  return (
    <>
      <EncabezadoPagina
        titulo="Campañas"
        descripcion="Administra vigencias, tipificaciones y documentos de cada campaña."
        acciones={
          <Boton icono="plus" onClick={() => void abrirFormulario()}>
            Nueva campaña
          </Boton>
        }
      />
      {error && <p className="alert alert--error">{error}</p>}
      <Tarjeta>
        <div className="toolbar">
          <div className="search-box">
            <Icono nombre="search" className="search-box__icon" />
            <input
              className="input search-box__input"
              placeholder="Buscar campaña"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              aria-label="Buscar campaña"
            />
          </div>
          <p className="toolbar__count">{filtrados.length} campañas</p>
        </div>
        <TablaDatos
          etiqueta="Campañas"
          claveFila={(fila) => fila.id}
          filas={filtrados}
          mensajeVacio="No hay campañas registradas."
          columnas={[
            { clave: "name", encabezado: "Campaña", renderizar: (fila) => fila.nombre },
            { clave: "start", encabezado: "Inicio", renderizar: (fila) => formatearFecha(fila.fechaInicio) },
            { clave: "end", encabezado: "Fin", renderizar: (fila) => formatearFecha(fila.fechaFin) },
            { clave: "tipifications", encabezado: "Tipificaciones", renderizar: (fila) => Number(fila.conteoTipificaciones) },
            {
              clave: "file",
              encabezado: "Documento",
              renderizar: (fila) =>
                fila.urlArchivo ? (
                  <a className="link" href={fila.urlArchivo} target="_blank" rel="noreferrer">
                    Ver PDF
                  </a>
                ) : (
                  <span className="muted">Sin PDF</span>
                ),
            },
            {
              clave: "actions",
              encabezado: "Acciones",
              renderizar: (fila) => (
                <div className="row-actions">
                  <Boton variante="ghost" icono="eye" onClick={() => void abrirDetalle(fila)}>
                    Detalle
                  </Boton>
                  <Boton
                    variante="ghost"
                    icono="edit"
                    className="button--icon-only"
                    aria-label="Editar campaña"
                    title="Editar campaña"
                    onClick={() => void abrirFormulario(fila)}
                  />
                </div>
              ),
            },
          ]}
        />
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
            onChange={(evento) => setFormulario({ ...formulario, nombre: evento.target.value })}
            maxLength={500}
            className="field--full"
            obligatorio
          />
          <CampoTexto
            etiqueta="Fecha inicial"
            id="campaign-start"
            type="date"
            valor={formulario.fechaInicio}
            onChange={(evento) => setFormulario({ ...formulario, fechaInicio: evento.target.value })}
            obligatorio
          />
          <CampoTexto
            etiqueta="Fecha final"
            id="campaign-end"
            type="date"
            valor={formulario.fechaFin}
            onChange={(evento) => setFormulario({ ...formulario, fechaFin: evento.target.value })}
            obligatorio
          />
          <div className="field field--full">
            <span className="field__label">Tipificaciones de la campaña</span>
            <div className="checkbox-grid">
              {tipifications.map((elemento) => (
                <label key={elemento.id} className="checkbox">
                  <input
                    type="checkbox"
                    checked={formulario.idsTipificacion.includes(elemento.id)}
                    onChange={() => alternarTipificacion(elemento.id)}
                  />
                  <span>{elemento.nombre}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="field field--full">
            <label className="field__label" htmlFor="campaign-file">
              Documento PDF (opcional)
            </label>
            <input
              id="campaign-file"
              className="input input--file"
              type="file"
              accept="application/pdf"
              onChange={(evento) => setFormulario({ ...formulario, archivo: evento.target.files?.[0] ?? null })}
            />
            {formulario.archivo && <p className="field__hint">Archivo seleccionado: {formulario.archivo.name}</p>}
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
