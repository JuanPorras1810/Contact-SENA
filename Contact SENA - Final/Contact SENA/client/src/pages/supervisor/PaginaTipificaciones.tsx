// Dependencias del módulo
import { useCallback, useEffect, useRef, useState } from "react";
import { EsquemaTipificacion, type FilaTipificacion } from "shared";
import { Insignia } from "../../components/ui/Insignia";
import { Boton } from "../../components/ui/Boton";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { Icono } from "../../components/ui/Icono";
import { CampoSeleccion, CampoTexto } from "../../components/ui/CampoFormulario";
import { Modal } from "../../components/ui/Modal";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { api } from "../../lib/api";
import { mensajeError, validar } from "../../lib/validacion";
import { tonoEstado } from "../../lib/formato";

// Formulario de tipificación
interface FormularioTipificacion {
  nombre: string;
  idEstado: string;
}

// Página de administración de tipificaciones
export function PaginaTipificaciones() {
  const [filas, setFilas] = useState<FilaTipificacion[]>([]);
  const [estados, setEstados] = useState<Array<{ id: number; nombre: string }>>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  // Controla las sugerencias y la selección exacta por código
  const [sugerenciaAbierta, setSugerenciaAbierta] = useState(false);
  const [tipificacionSeleccionadaId, setTipificacionSeleccionadaId] = useState<number | null>(null);
  const refBuscador = useRef<HTMLDivElement>(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState<FilaTipificacion | null>(null);
  const [formulario, setFormulario] = useState<FormularioTipificacion>({ nombre: "", idEstado: "" });
  const [erroresFormulario, setErroresFormulario] = useState<string[]>([]);
  const [erroresCampos, setErroresCampos] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  // Carga tipificaciones y estados de caso
  const cargar = useCallback(async (): Promise<void> => {
    try {
      const [tipifications, estadosCaso] = await Promise.all([
        api.get<{ datos: FilaTipificacion[] }>("/api/tipificaciones"),
        api.get<{ datos: Array<{ id: number; nombre: string }> }>("/api/tipificaciones/estados"),
      ]);
      setFilas(tipifications.datos);
      setEstados(estadosCaso.datos);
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

  // Abre el formulario de creación o edición
  const abrirFormulario = (fila?: FilaTipificacion): void => {
    setEditando(fila ?? null);
    setFormulario(fila ? { nombre: fila.nombre, idEstado: String(fila.idEstado) } : { nombre: "", idEstado: "" });
    setErroresFormulario([]);
    setErroresCampos({});
    setModalAbierto(true);
  };

  // Guarda una tipificación validando los datos
  const guardar = async (): Promise<void> => {
    const resultado = validar(EsquemaTipificacion, { nombre: formulario.nombre, idEstado: formulario.idEstado });
    if (!resultado.correcto) {
      setErroresCampos(resultado.porCampo);
      setErroresFormulario([]);
      return;
    }
    setGuardando(true);
    setErroresFormulario([]);
    setErroresCampos({});
    try {
      if (editando) await api.put(`/api/tipificaciones/${editando.id}`, resultado.datos);
      else await api.post("/api/tipificaciones", resultado.datos);
      setModalAbierto(false);
      await cargar();
    } catch (fallo) {
      setErroresFormulario([mensajeError(fallo)]);
    } finally {
      setGuardando(false);
    }
  };

  // Normaliza el término del buscador
  const termino = busqueda.trim().toLowerCase();

  // Filtra tipificaciones por código o nombre y respeta la selección exacta
  const filtrados = tipificacionSeleccionadaId !== null
    ? filas.filter((fila) => fila.id === tipificacionSeleccionadaId)
    : filas.filter((fila) => `${fila.id} ${fila.nombre}`.toLowerCase().includes(termino));

  // Sugiere hasta ocho tipificaciones por código o nombre
  const sugerencias = filas
    .filter((fila) => `${fila.id} ${fila.nombre}`.toLowerCase().includes(termino))
    .slice(0, 8);

  // Selecciona una sugerencia exacta
  const seleccionarSugerencia = (fila: FilaTipificacion): void => {
    setBusqueda(`#${fila.id} · ${fila.nombre}`);
    setTipificacionSeleccionadaId(fila.id);
    setSugerenciaAbierta(false);
  };

  if (cargando) return <IndicadorCarga etiqueta="Cargando tipificaciones" />;

  return (
    <>
      <EncabezadoPagina
        titulo="Tipificaciones"
        descripcion="Define los resultados posibles de una gestión y su efecto sobre el caso."
      />
      {error && <p className="alert alert--error">{error}</p>}
      <div className="module-actions">
        <Boton icono="plus" onClick={() => abrirFormulario()}>
          Nueva tipificación
        </Boton>
      </div>
      <Tarjeta>
        <div className="toolbar">
          <div className="search-box" ref={refBuscador}>
            <Icono nombre="search" className="search-box__icon" />
            <input
              className="input search-box__input"
              name="busquedaTipificacion"
              autoComplete="off"
              placeholder="Buscar tipificación por código o nombre…"
              value={busqueda}
              onChange={(evento) => {
                setTipificacionSeleccionadaId(null);
                setBusqueda(evento.target.value);
              }}
              onFocus={() => setSugerenciaAbierta(true)}
              aria-label="Buscar tipificación por código o nombre"
              aria-expanded={sugerenciaAbierta && sugerencias.length > 0}
              aria-controls="tipificaciones-search-suggestions"
              role="combobox"
              aria-autocomplete="list"
            />
            {sugerenciaAbierta && sugerencias.length > 0 && (
              <div id="tipificaciones-search-suggestions" className="autocomplete-suggestions" role="listbox" aria-label="Tipificaciones sugeridas">
                {sugerencias.map((fila) => (
                  <button
                    type="button"
                    key={fila.id}
                    className="autocomplete-suggestion"
                    role="option"
                    aria-selected={tipificacionSeleccionadaId === fila.id}
                    onMouseDown={(evento) => evento.preventDefault()}
                    onClick={() => seleccionarSugerencia(fila)}
                  >
                    <strong>#{fila.id}</strong> · {fila.nombre}
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="toolbar__count">{filtrados.length} registros</p>
        </div>
        <TablaDatos
          className="tabla-tipificaciones"
          etiqueta="Tipificaciones"
          claveFila={(fila) => fila.id}
          filas={filtrados}
          mensajeVacio="No hay tipificaciones que coincidan."
          columnas={[
            // Código visible como primera columna
            { clave: "code", encabezado: "Código", className: "tipificaciones__codigo", renderizar: (fila) => `#${fila.id}` },
            { clave: "name", encabezado: "Tipificación", className: "tipificaciones__nombre", renderizar: (fila) => fila.nombre },
            {
              clave: "status",
              encabezado: "Estado",
              className: "tipificaciones__estado",
              renderizar: (fila) => <Insignia tono={tonoEstado(fila.estado)}>{fila.estado}</Insignia>,
            },
            { clave: "usage", encabezado: "Usos", className: "tipificaciones__usos", renderizar: (fila) => Number(fila.conteoUso) },
            {
              clave: "actions",
              encabezado: "Acciones",
              className: "tipificaciones__acciones",
              renderizar: (fila) => (
                <Boton
                  variante="ghost"
                  icono="edit"
                  className="button--icon-only"
                  aria-label="Editar tipificación"
                  title="Editar tipificación"
                  onClick={() => abrirFormulario(fila)}
                />
              ),
            },
          ]}
        />
      </Tarjeta>

      <Modal
        abierto={modalAbierto}
        titulo={editando ? "Editar tipificación" : "Nueva tipificación"}
        alCerrar={() => setModalAbierto(false)}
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
            etiqueta="Nombre"
            id="tipification-name"
            valor={formulario.nombre}
            onChange={(evento) => {
              setFormulario({ ...formulario, nombre: evento.target.value });
              setErroresCampos((actual) => {
                const copia = { ...actual };
                delete copia.nombre;
                return copia;
              });
            }}
            maxLength={100}
            error={erroresCampos.nombre}
            className="field--full"
            obligatorio
          />
          <CampoSeleccion
            etiqueta="Estado del caso"
            id="tipification-status"
            valor={formulario.idEstado}
            onChange={(evento) => {
              setFormulario({ ...formulario, idEstado: evento.target.value });
              setErroresCampos((actual) => {
                const copia = { ...actual };
                delete copia.idEstado;
                return copia;
              });
            }}
            opciones={estados.map((estado) => ({ valor: String(estado.id), etiqueta: estado.nombre }))}
            marcador="Selecciona un estado"
            error={erroresCampos.idEstado}
            className="field--full"
            obligatorio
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
    </>
  );
}
