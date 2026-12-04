// Dependencias del módulo
import { useCallback, useEffect, useState } from "react";
import type { FilaTiempo } from "shared";
import { useAutenticacion } from "../../context/ContextoAutenticacion";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { CampoTexto } from "../../components/ui/CampoFormulario";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { api } from "../../lib/api";
import { formatearFecha, formatearDuracion, hoy } from "../../lib/formato";
import { mensajeError } from "../../lib/validacion";

// Página de tiempos del agente autenticado
export function PaginaTiempos() {
  const { usuario } = useAutenticacion();
  const [filas, setFilas] = useState<FilaTiempo[]>([]);
  const [inicio, setInicio] = useState(() => `${hoy().slice(0, 8)}01`);
  const [fin, setFin] = useState(hoy);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Consulta únicamente las jornadas del agente autenticado
  const cargar = useCallback(
    async (filtros: { inicio: string; fin: string }, silencioso = false): Promise<void> => {
      if (!usuario) return;
      if (!silencioso) setCargando(true);
      try {
        const carga = await api.get<{ datos: FilaTiempo[] }>("/api/tiempos/agente", {
          idAgente: usuario.id,
          inicio: filtros.inicio,
          fin: filtros.fin,
        });
        setFilas(carga.datos);
        setError(null);
      } catch (fallo) {
        setError(mensajeError(fallo));
      } finally {
        if (!silencioso) setCargando(false);
      }
    },
    [usuario],
  );

  // Recarga el registro automáticamente al cambiar el rango de fechas
  useEffect(() => {
    void cargar({ inicio, fin });
  }, [cargar, inicio, fin]);

  // Refresca en silencio para ver la pausa en curso sin recargar la tabla
  useEffect(() => {
    const temporizador = window.setInterval(() => {
      void cargar({ inicio, fin }, true);
    }, 15000);
    return () => window.clearInterval(temporizador);
  }, [cargar, inicio, fin]);

  return (
    <>
      <EncabezadoPagina titulo="Registro de tiempos" descripcion="Tus jornadas, pausas y duración total." />
      {error && <p className="alert alert--error">{error}</p>}

      {/* Contenedor único para filtros, contador y tabla de tiempos */}
      <Tarjeta className="times-panel">
        <div className="filters times-filters">
          <CampoTexto
            etiqueta="Fecha inicio"
            id="agent-times-start"
            nombre="fechaInicioTiempos"
            type="date"
            valor={inicio}
            onChange={(evento) => setInicio(evento.target.value)}
          />
          <CampoTexto
            etiqueta="Fecha fin"
            id="agent-times-end"
            nombre="fechaFinTiempos"
            type="date"
            valor={fin}
            onChange={(evento) => setFin(evento.target.value)}
          />
        </div>
        <p className="toolbar__count list-count">
          {filas.length} {filas.length === 1 ? "registro" : "registros"}
        </p>
        {cargando ? (
          <IndicadorCarga etiqueta="Cargando tiempos" />
        ) : (
          <TablaDatos
            etiqueta="Registro de tiempos"
            claveFila={(fila) => fila.codigo}
            filas={filas}
            mensajeVacio="No hay registros de tiempo para mostrar."
            columnas={[
              { clave: "date", encabezado: "Fecha", renderizar: (fila) => formatearFecha(fila.fecha) },
              { clave: "start", encabezado: "Inicio", renderizar: (fila) => fila.horaInicio ?? "—" },
              { clave: "end", encabezado: "Cierre", renderizar: (fila) => fila.horaFin ?? <span className="session-open">En sesión</span> },
              { clave: "total", encabezado: "Tiempo total", renderizar: (fila) => formatearDuracion(fila.tiempoTotal) },
              { clave: "pause", encabezado: "Tiempo de pausas", renderizar: (fila) => formatearDuracion(fila.tiempoPausa) },
            ]}
          />
        )}
      </Tarjeta>
    </>
  );
}
