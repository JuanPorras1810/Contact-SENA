// Dependencias del módulo
import { useCallback, useEffect, useState } from "react";
import type { FilaAsesor, FilaTiempo } from "shared";
import { Insignia } from "../../components/ui/Insignia";
import { Boton } from "../../components/ui/Boton";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { CampoSeleccion, CampoTexto } from "../../components/ui/CampoFormulario";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { api } from "../../lib/api";
import { formatearFecha, formatearDuracion } from "../../lib/formato";
import { mensajeError } from "../../lib/validacion";

// Modo de consulta de tiempos
type ModoTiempo = "agentes" | "propio";

// Página de tiempos del supervisor
export function PaginaTiempos() {
  const [modo, setModo] = useState<ModoTiempo>("agentes");
  const [filas, setFilas] = useState<FilaTiempo[]>([]);
  const [asesores, setAsesores] = useState<FilaAsesor[]>([]);
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [idAgente, setIdAgente] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Consulta el registro de tiempos
  const cargar = useCallback(
    async (modoActual: ModoTiempo, filtros: { inicio: string; fin: string; busqueda: string; idAgente: string }): Promise<void> => {
      setCargando(true);
      try {
        const path = modoActual === "propio" ? "/api/tiempos/propio" : "/api/tiempos/supervisor";
        const carga = await api.get<{ datos: FilaTiempo[] }>(path, filtros);
        setFilas(carga.datos);
        setError(null);
      } catch (fallo) {
        setError(mensajeError(fallo));
      } finally {
        setCargando(false);
      }
    },
    [],
  );

  // Carga inicial de asesores y tiempos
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
    void cargar("agentes", { inicio: "", fin: "", busqueda: "", idAgente: "" });
    return () => {
      activo = false;
    };
  }, [cargar]);

  // Aplica los filtros seleccionados
  const apply = (): void => {
    void cargar(modo, { inicio, fin, busqueda, idAgente });
  };

  // Cambia entre tiempos de agentes y propios
  const cambiarModo = (siguiente: ModoTiempo): void => {
    setModo(siguiente);
    void cargar(siguiente, { inicio, fin, busqueda, idAgente });
  };

  return (
    <>
      <EncabezadoPagina titulo="Registro de tiempos" descripcion="Jornadas, pausas y duración total por usuario." />
      {error && <p className="alert alert--error">{error}</p>}
      <Tarjeta>
        <div className="tabs" role="tablist" aria-label="Tipo de registro">
          <button
            type="button"
            role="tab"
            aria-selected={modo === "agentes"}
            className={`tab${modo === "agentes" ? " tab--active" : ""}`}
            onClick={() => cambiarModo("agentes")}
          >
            Agentes
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modo === "propio"}
            className={`tab${modo === "propio" ? " tab--active" : ""}`}
            onClick={() => cambiarModo("propio")}
          >
            Mi jornada
          </button>
        </div>
        <div className="filters">
          <CampoTexto etiqueta="Desde" id="times-start" type="date" valor={inicio} onChange={(evento) => setInicio(evento.target.value)} />
          <CampoTexto etiqueta="Hasta" id="times-end" type="date" valor={fin} onChange={(evento) => setFin(evento.target.value)} />
          {modo === "agentes" && (
            <CampoSeleccion
              etiqueta="Agente"
              id="times-agent"
              valor={idAgente}
              onChange={(evento) => setIdAgente(evento.target.value)}
              opciones={[{ valor: "all", etiqueta: "Todos los agentes" }, ...asesores.map((elemento) => ({ valor: elemento.id, etiqueta: elemento.nombre }))]}
            />
          )}
          <CampoTexto
            etiqueta="Buscar"
            id="times-search"
            valor={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
            marcador="Nombre o documento"
          />
          <Boton variante="secondary" icono="search" onClick={apply}>
            Consultar
          </Boton>
        </div>
      </Tarjeta>

      {cargando ? (
        <IndicadorCarga etiqueta="Cargando tiempos" />
      ) : (
        <Tarjeta titulo="Jornadas registradas" subtitulo={`${filas.length} registros`}>
          <TablaDatos
            etiqueta="Registro de tiempos"
            claveFila={(fila) => fila.codigo}
            filas={filas}
            mensajeVacio="No hay jornadas en el rango seleccionado."
            columnas={[
              { clave: "date", encabezado: "Fecha", renderizar: (fila) => formatearFecha(fila.fecha) },
              { clave: "user", encabezado: "Usuario", renderizar: (fila) => `${fila.nombre} · ${fila.idUsuario}` },
              { clave: "start", encabezado: "Inicio", renderizar: (fila) => fila.horaInicio ?? "—" },
              { clave: "end", encabezado: "Fin", renderizar: (fila) => fila.horaFin ?? "—" },
              { clave: "total", encabezado: "Tiempo total", renderizar: (fila) => formatearDuracion(fila.tiempoTotal) },
              { clave: "pause", encabezado: "Pausas", renderizar: (fila) => formatearDuracion(fila.tiempoPausa) },
              {
                clave: "status",
                encabezado: "Estado",
                renderizar: (fila) => <Insignia tono={fila.activo ? "success" : "neutral"}>{fila.activo ? "Activa" : "Cerrada"}</Insignia>,
              },
            ]}
          />
        </Tarjeta>
      )}
    </>
  );
}
