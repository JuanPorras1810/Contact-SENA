// Dependencias del módulo
import { useCallback, useEffect, useState } from "react";
import type { FilaAsesor, CasoHistorial, ContactoHistorial, FilaTrazabilidad } from "shared";
import { Insignia } from "../../components/ui/Insignia";
import { Boton } from "../../components/ui/Boton";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { CampoSeleccion, CampoTexto } from "../../components/ui/CampoFormulario";
import { Modal } from "../../components/ui/Modal";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { api } from "../../lib/api";
import { formatearFecha, formatearDuracion } from "../../lib/formato";
import { mensajeError } from "../../lib/validacion";

// Vista del historial
type PestanaHistorial = "contacts" | "cases";

// Página de historial global del supervisor
export function PaginaHistorial() {
  const [pestana, setPestana] = useState<PestanaHistorial>("contacts");
  const [contactos, setContactos] = useState<ContactoHistorial[]>([]);
  const [casos, setCasos] = useState<CasoHistorial[]>([]);
  const [asesores, setAsesores] = useState<FilaAsesor[]>([]);
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");
  const [idAgente, setIdAgente] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trazabilidadAbierta, setTrazabilidadAbierta] = useState(false);
  const [filasTrazabilidad, setFilasTrazabilidad] = useState<FilaTrazabilidad[]>([]);
  const [casoTrazabilidad, setCasoObjetivo] = useState<number | null>(null);

  // Consulta el historial con los filtros aplicados
  const cargar = useCallback(async (filtros: { inicio: string; fin: string; idAgente: string }): Promise<void> => {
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

  // Carga inicial de asesores e historial
  useEffect(() => {
    let activo = true;
    api
      .get<{ datos: FilaAsesor[] }>("/api/asesores")
      .then((carga) => {
        if (activo) setAsesores(carga.datos);
      })
      .catch((fallo: unknown) => {
        if (activo) setError(mensajeError(fallo));
      });
    void cargar({ inicio: "", fin: "", idAgente: "" });
    return () => {
      activo = false;
    };
  }, [cargar]);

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

  return (
    <>
      <EncabezadoPagina titulo="Historial" descripcion="Consulta las gestiones y casos de todos los agentes." />
      {error && <p className="alert alert--error">{error}</p>}
      <Tarjeta>
        <div className="filters">
          <CampoTexto etiqueta="Desde" id="history-start" type="date" valor={inicio} onChange={(evento) => setInicio(evento.target.value)} />
          <CampoTexto etiqueta="Hasta" id="history-end" type="date" valor={fin} onChange={(evento) => setFin(evento.target.value)} />
          <CampoSeleccion
            etiqueta="Agente"
            id="history-agent"
            valor={idAgente}
            onChange={(evento) => setIdAgente(evento.target.value)}
            opciones={[{ valor: "", etiqueta: "Todos los agentes" }, ...asesores.map((elemento) => ({ valor: elemento.id, etiqueta: elemento.nombre }))]}
          />
          <Boton variante="secondary" icono="search" onClick={() => void cargar({ inicio, fin, idAgente })}>
            Consultar
          </Boton>
        </div>
        <div className="tabs" role="tablist" aria-label="Tipo de historial">
          <button
            type="button"
            role="tab"
            aria-selected={pestana === "contacts"}
            className={`tab${pestana === "contacts" ? " tab--active" : ""}`}
            onClick={() => setPestana("contacts")}
          >
            Gestiones ({contactos.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={pestana === "cases"}
            className={`tab${pestana === "cases" ? " tab--active" : ""}`}
            onClick={() => setPestana("cases")}
          >
            Casos ({casos.length})
          </button>
        </div>
      </Tarjeta>

      {cargando ? (
        <IndicadorCarga etiqueta="Cargando historial" />
      ) : pestana === "contacts" ? (
        <Tarjeta titulo="Gestiones registradas">
          <TablaDatos
            etiqueta="Gestiones registradas"
            claveFila={(fila) => fila.id}
            filas={contactos}
            mensajeVacio="No hay gestiones en el rango seleccionado."
            columnas={[
              { clave: "date", encabezado: "Fecha", renderizar: (fila) => formatearFecha(fila.fecha) },
              { clave: "client", encabezado: "Contacto", renderizar: (fila) => fila.nombreCliente ?? `#${fila.idCliente}` },
              { clave: "campaign", encabezado: "Campaña", renderizar: (fila) => fila.campana },
              { clave: "agent", encabezado: "Agente", renderizar: (fila) => fila.agente },
              { clave: "type", encabezado: "Tipificación", renderizar: (fila) => fila.tipificacion },
              { clave: "status", encabezado: "Estado", renderizar: (fila) => <Insignia tono="info">{fila.estado}</Insignia> },
              { clave: "duration", encabezado: "Duración", renderizar: (fila) => formatearDuracion(fila.duracion) },
            ]}
          />
        </Tarjeta>
      ) : (
        <Tarjeta titulo="Casos registrados">
          <TablaDatos
            etiqueta="Casos registrados"
            claveFila={(fila) => fila.id}
            filas={casos}
            mensajeVacio="No hay casos en el rango seleccionado."
            columnas={[
              { clave: "id", encabezado: "Caso", renderizar: (fila) => `#${fila.id}` },
              { clave: "client", encabezado: "Contacto", renderizar: (fila) => fila.nombreCliente ?? `#${fila.idCliente}` },
              { clave: "campaign", encabezado: "Campaña", renderizar: (fila) => fila.campana },
              { clave: "agent", encabezado: "Agente", renderizar: (fila) => fila.agente },
              { clave: "start", encabezado: "Apertura", renderizar: (fila) => formatearFecha(fila.fechaInicio) },
              { clave: "end", encabezado: "Cierre", renderizar: (fila) => formatearFecha(fila.fechaFin) },
              {
                clave: "status",
                encabezado: "Estado",
                renderizar: (fila) => <Insignia tono={fila.casoCerrado ? "success" : "warning"}>{fila.casoCerrado ? "Cerrado" : "Abierto"}</Insignia>,
              },
              {
                clave: "actions",
                encabezado: "Acciones",
                renderizar: (fila) => (
                  <Boton variante="ghost" icono="eye" onClick={() => void abrirTrazabilidad(fila.id)}>
                    Trazabilidad
                  </Boton>
                ),
              },
            ]}
          />
        </Tarjeta>
      )}

      <Modal abierto={trazabilidadAbierta} titulo={`Trazabilidad del caso ${casoTrazabilidad ? `#${casoTrazabilidad}` : ""}`} alCerrar={() => setTrazabilidadAbierta(false)} ancho>
        <TablaDatos
          etiqueta="Trazabilidad del caso"
          claveFila={(fila) => fila.id}
          filas={filasTrazabilidad}
          mensajeVacio="El caso no tiene interacciones registradas."
          columnas={[
            { clave: "date", encabezado: "Fecha", renderizar: (fila) => formatearFecha(fila.fecha) },
            { clave: "time", encabezado: "Hora", renderizar: (fila) => `${fila.horaInicio} - ${fila.horaFin}` },
            { clave: "agent", encabezado: "Agente", renderizar: (fila) => fila.agente },
            { clave: "type", encabezado: "Tipificación", renderizar: (fila) => fila.tipificacion },
            { clave: "status", encabezado: "Estado", renderizar: (fila) => <Insignia tono="info">{fila.estado}</Insignia> },
            { clave: "observation", encabezado: "Observación", renderizar: (fila) => fila.observacion },
          ]}
        />
      </Modal>
    </>
  );
}
