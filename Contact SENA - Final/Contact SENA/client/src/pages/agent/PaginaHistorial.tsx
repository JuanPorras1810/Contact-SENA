// Dependencias del módulo
import { useCallback, useEffect, useState } from "react";
import type { CasoHistorial, ContactoHistorial, FilaTrazabilidad } from "shared";
import { useAutenticacion } from "../../context/ContextoAutenticacion";
import { Insignia } from "../../components/ui/Insignia";
import { Boton } from "../../components/ui/Boton";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { CampoTexto } from "../../components/ui/CampoFormulario";
import { Modal } from "../../components/ui/Modal";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { api } from "../../lib/api";
import { formatearFecha, formatearDuracion } from "../../lib/formato";
import { mensajeError } from "../../lib/validacion";

// Vista del historial del agente
type PestanaHistorial = "contacts" | "cases";

// Página de historial del agente
export function PaginaHistorial() {
  const { usuario } = useAutenticacion();
  const [pestana, setPestana] = useState<PestanaHistorial>("contacts");
  const [contactos, setContactos] = useState<ContactoHistorial[]>([]);
  const [casos, setCasos] = useState<CasoHistorial[]>([]);
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trazabilidadAbierta, setTrazabilidadAbierta] = useState(false);
  const [filasTrazabilidad, setFilasTrazabilidad] = useState<FilaTrazabilidad[]>([]);
  const [casoTrazabilidad, setCasoObjetivo] = useState<number | null>(null);

  // Consulta el historial propio
  const cargar = useCallback(
    async (filtros: { inicio: string; fin: string }): Promise<void> => {
      if (!usuario) return;
      setCargando(true);
      try {
        const carga = await api.get<{ contactos: ContactoHistorial[]; casos: CasoHistorial[] }>("/api/historial/agente", {
          idAgente: usuario.id,
          inicio: filtros.inicio,
          fin: filtros.fin,
        });
        setContactos(carga.contactos);
        setCasos(carga.casos);
        setError(null);
      } catch (fallo) {
        setError(mensajeError(fallo));
      } finally {
        setCargando(false);
      }
    },
    [usuario],
  );

  // Carga inicial
  useEffect(() => {
    void cargar({ inicio: "", fin: "" });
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
      <EncabezadoPagina titulo="Mi historial" descripcion="Revisa tus gestiones y casos registrados." />
      {error && <p className="alert alert--error">{error}</p>}
      <Tarjeta>
        <div className="filters">
          <CampoTexto etiqueta="Desde" id="agent-history-start" type="date" valor={inicio} onChange={(evento) => setInicio(evento.target.value)} />
          <CampoTexto etiqueta="Hasta" id="agent-history-end" type="date" valor={fin} onChange={(evento) => setFin(evento.target.value)} />
          <Boton variante="secondary" icono="search" onClick={() => void cargar({ inicio, fin })}>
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
        <Tarjeta titulo="Mis gestiones">
          <TablaDatos
            etiqueta="Mis gestiones"
            claveFila={(fila) => fila.id}
            filas={contactos}
            mensajeVacio="No hay gestiones en el rango seleccionado."
            columnas={[
              { clave: "date", encabezado: "Fecha", renderizar: (fila) => formatearFecha(fila.fecha) },
              { clave: "client", encabezado: "Contacto", renderizar: (fila) => fila.nombreCliente ?? `#${fila.idCliente}` },
              { clave: "campaign", encabezado: "Campaña", renderizar: (fila) => fila.campana },
              { clave: "type", encabezado: "Tipificación", renderizar: (fila) => fila.tipificacion },
              { clave: "status", encabezado: "Estado", renderizar: (fila) => <Insignia tono="info">{fila.estado}</Insignia> },
              { clave: "duration", encabezado: "Duración", renderizar: (fila) => formatearDuracion(fila.duracion) },
              { clave: "observation", encabezado: "Observación", renderizar: (fila) => fila.observacion },
            ]}
          />
        </Tarjeta>
      ) : (
        <Tarjeta titulo="Mis casos">
          <TablaDatos
            etiqueta="Mis casos"
            claveFila={(fila) => fila.id}
            filas={casos}
            mensajeVacio="No hay casos en el rango seleccionado."
            columnas={[
              { clave: "id", encabezado: "Caso", renderizar: (fila) => `#${fila.id}` },
              { clave: "client", encabezado: "Contacto", renderizar: (fila) => fila.nombreCliente ?? `#${fila.idCliente}` },
              { clave: "campaign", encabezado: "Campaña", renderizar: (fila) => fila.campana },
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
            { clave: "type", encabezado: "Tipificación", renderizar: (fila) => fila.tipificacion },
            { clave: "status", encabezado: "Estado", renderizar: (fila) => <Insignia tono="info">{fila.estado}</Insignia> },
            { clave: "observation", encabezado: "Observación", renderizar: (fila) => fila.observacion },
          ]}
        />
      </Modal>
    </>
  );
}
