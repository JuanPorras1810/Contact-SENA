// Dependencias del módulo
import { useCallback, useEffect, useState } from "react";
import type { FilaTiempo } from "shared";
import { useAutenticacion } from "../../context/ContextoAutenticacion";
import { Insignia } from "../../components/ui/Insignia";
import { Boton } from "../../components/ui/Boton";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { CampoTexto } from "../../components/ui/CampoFormulario";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { api } from "../../lib/api";
import { formatearFecha, formatearDuracion } from "../../lib/formato";
import { mensajeError } from "../../lib/validacion";

// Página de tiempos del agente
export function PaginaTiempos() {
  const { usuario } = useAutenticacion();
  const [filas, setFilas] = useState<FilaTiempo[]>([]);
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Consulta las jornadas del agente autenticado
  const cargar = useCallback(
    async (filtros: { inicio: string; fin: string }): Promise<void> => {
      if (!usuario) return;
      setCargando(true);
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
        setCargando(false);
      }
    },
    [usuario],
  );

  // Carga inicial
  useEffect(() => {
    void cargar({ inicio: "", fin: "" });
  }, [cargar]);

  return (
    <>
      <EncabezadoPagina titulo="Mis tiempos" descripcion="Consulta la duración de tus jornadas y pausas." />
      {error && <p className="alert alert--error">{error}</p>}
      <Tarjeta>
        <div className="filters">
          <CampoTexto etiqueta="Desde" id="agent-times-start" type="date" valor={inicio} onChange={(evento) => setInicio(evento.target.value)} />
          <CampoTexto etiqueta="Hasta" id="agent-times-end" type="date" valor={fin} onChange={(evento) => setFin(evento.target.value)} />
          <Boton variante="secondary" icono="search" onClick={() => void cargar({ inicio, fin })}>
            Consultar
          </Boton>
        </div>
      </Tarjeta>

      {cargando ? (
        <IndicadorCarga etiqueta="Cargando tiempos" />
      ) : (
        <Tarjeta titulo="Mis jornadas" subtitulo={`${filas.length} registros`}>
          <TablaDatos
            etiqueta="Mis jornadas"
            claveFila={(fila) => fila.codigo}
            filas={filas}
            mensajeVacio="No hay jornadas en el rango seleccionado."
            columnas={[
              { clave: "date", encabezado: "Fecha", renderizar: (fila) => formatearFecha(fila.fecha) },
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
