// Dependencias del módulo
import { useEffect, useState } from "react";
import { Boton } from "./Boton";

// Formatea un número de segundos como HH:MM:SS
const formatearReloj = (segundos: number): string => {
  const seguro = Math.max(0, Math.floor(segundos));
  const horas = String(Math.floor(seguro / 3600)).padStart(2, "0");
  const minutos = String(Math.floor((seguro % 3600) / 60)).padStart(2, "0");
  const resto = String(seguro % 60).padStart(2, "0");
  return `${horas}:${minutos}:${resto}`;
};

// Superposición a pantalla completa con el reloj de pausa de la sesión
export function SuperposicionPausa({
  pausado,
  pausaIniciadaEn,
  alReanudar,
  reanudando,
}: {
  pausado: boolean;
  pausaIniciadaEn: string | null;
  alReanudar: () => void;
  reanudando: boolean;
}) {
  const [segundos, setSegundos] = useState(0);

  // Actualiza el reloj cada segundo mientras la sesión está en pausa
  useEffect(() => {
    if (!pausado || !pausaIniciadaEn) {
      setSegundos(0);
      return;
    }
    const inicio = new Date(pausaIniciadaEn).getTime();
    const actualizar = (): void => setSegundos((Date.now() - inicio) / 1000);
    actualizar();
    const intervalo = setInterval(actualizar, 1000);
    return () => clearInterval(intervalo);
  }, [pausado, pausaIniciadaEn]);

  if (!pausado) return null;

  return (
    <div className="session-pause-overlay" role="dialog" aria-modal="true" aria-label="Sesión en pausa">
      <div className="session-pause-card">
        <strong>Sesión en pausa</strong>
        <span className="session-pause-clock">{formatearReloj(segundos)}</span>
        <Boton icono="play" onClick={alReanudar} cargando={reanudando}>
          Reanudar sesión
        </Boton>
      </div>
    </div>
  );
}
