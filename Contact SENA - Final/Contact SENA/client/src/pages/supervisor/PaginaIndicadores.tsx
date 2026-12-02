// Dependencias del módulo
import { useCallback, useEffect, useState } from "react";
import type { FilaIndicador } from "shared";
import { Insignia } from "../../components/ui/Insignia";
import { Boton } from "../../components/ui/Boton";
import { Tarjeta } from "../../components/ui/Tarjeta";
import { TablaDatos } from "../../components/ui/TablaDatos";
import { CampoTexto } from "../../components/ui/CampoFormulario";
import { EncabezadoPagina } from "../../components/ui/EncabezadoPagina";
import { IndicadorCarga } from "../../components/ui/IndicadorCarga";
import { api } from "../../lib/api";
import { formatearFecha, formatearSegundos, hoy } from "../../lib/formato";
import { mensajeError } from "../../lib/validacion";

// Resumen de indicadores
interface ResumenIndicador {
  llamadas: number;
  contactos: number;
  efectivas: number;
}

// Página de indicadores del supervisor
export function PaginaIndicadores() {
  const [inicio, setInicio] = useState(hoy());
  const [fin, setFin] = useState(hoy());
  const [filas, setFilas] = useState<FilaIndicador[]>([]);
  const [resumen, setResumen] = useState<ResumenIndicador>({ llamadas: 0, contactos: 0, efectivas: 0 });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Consulta los indicadores del rango seleccionado
  const cargar = useCallback(async (from: string, to: string): Promise<void> => {
    setCargando(true);
    try {
      const carga = await api.get<{ datos: FilaIndicador[]; resumen: ResumenIndicador }>("/api/indicadores", {
        inicio: from,
        fin: to,
      });
      setFilas(carga.datos);
      setResumen(carga.resumen);
      setError(null);
    } catch (fallo) {
      setError(mensajeError(fallo));
    } finally {
      setCargando(false);
    }
  }, []);

  // Carga los indicadores del día
  useEffect(() => {
    void cargar(inicio, fin);
  }, [cargar, inicio, fin]);

  return (
    <>
      <EncabezadoPagina titulo="Indicadores" descripcion="Productividad y adherencia por agente y fecha." />
      {error && <p className="alert alert--error">{error}</p>}
      <Tarjeta>
        <div className="filters">
          <CampoTexto etiqueta="Desde" id="indicators-start" type="date" valor={inicio} onChange={(evento) => setInicio(evento.target.value)} />
          <CampoTexto etiqueta="Hasta" id="indicators-end" type="date" valor={fin} onChange={(evento) => setFin(evento.target.value)} />
          <Boton variante="secondary" icono="search" onClick={() => void cargar(inicio, fin)}>
            Consultar
          </Boton>
        </div>
      </Tarjeta>

      <div className="metric-grid metric-grid--three">
        <article className="metric">
          <div>
            <p className="metric__label">Llamadas</p>
            <p className="metric__value">{resumen.llamadas}</p>
          </div>
        </article>
        <article className="metric">
          <div>
            <p className="metric__label">Contactos</p>
            <p className="metric__value">{resumen.contactos}</p>
          </div>
        </article>
        <article className="metric">
          <div>
            <p className="metric__label">Efectivos</p>
            <p className="metric__value">{resumen.efectivas}</p>
          </div>
        </article>
      </div>

      {cargando ? (
        <IndicadorCarga etiqueta="Calculando indicadores" />
      ) : (
        <Tarjeta titulo="Detalle por agente" subtitulo={`${filas.length} registros`}>
          <TablaDatos
            etiqueta="Indicadores por agente"
            claveFila={(fila) => `${fila.fecha}-${fila.idAgente}`}
            filas={filas}
            mensajeVacio="No hay gestiones registradas en el rango seleccionado."
            columnas={[
              { clave: "date", encabezado: "Fecha", renderizar: (fila) => formatearFecha(fila.fecha) },
              { clave: "agent", encabezado: "Agente", renderizar: (fila) => fila.agente },
              { clave: "calls", encabezado: "Llamadas", renderizar: (fila) => fila.llamadas },
              { clave: "contacts", encabezado: "Contactos", renderizar: (fila) => fila.contactos },
              { clave: "effective", encabezado: "Efectivos", renderizar: (fila) => fila.efectivas },
              { clave: "progress", encabezado: "En proceso", renderizar: (fila) => fila.enProceso },
              { clave: "unmanaged", encabezado: "Sin gestión", renderizar: (fila) => fila.sinGestionar },
              { clave: "tmo", encabezado: "TMO", renderizar: (fila) => formatearSegundos(fila.segundosTmo) },
              { clave: "adherence", encabezado: "Adherencia", renderizar: (fila) => formatearSegundos(fila.segundosAdherencia) },
              { clave: "closed", encabezado: "Casos cerrados", renderizar: (fila) => fila.casosCerrados },
              {
                clave: "typifications",
                encabezado: "Tipificaciones",
                renderizar: (fila) => (
                  <div className="chips">
                    {fila.tipificaciones.length === 0 ? (
                      <span className="muted">—</span>
                    ) : (
                      fila.tipificaciones.map((elemento) => (
                        <Insignia key={elemento.nombre} tono="info">
                          {elemento.nombre}: {Number(elemento.efectivas)}
                        </Insignia>
                      ))
                    )}
                  </div>
                ),
              },
            ]}
          />
        </Tarjeta>
      )}
    </>
  );
}
