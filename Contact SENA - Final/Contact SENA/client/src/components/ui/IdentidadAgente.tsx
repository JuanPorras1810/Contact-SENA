// Dependencias del módulo
import { useEffect, useState } from "react";
import { iniciales } from "../../lib/formato";
import { Icono } from "./Icono";

// Identidad de un agente con foto ampliable, nombre y documento
export function IdentidadAgente({
  nombre,
  documento,
  foto,
  className,
}: {
  nombre: string;
  documento?: string | null | undefined;
  foto?: string | null | undefined;
  className?: string | undefined;
}) {
  // Controla la vista ampliada de la foto
  const [ampliada, setAmpliada] = useState(false);

  // Cierra la foto ampliada con la tecla Escape
  useEffect(() => {
    if (!ampliada) return;
    // Escucha la tecla de cierre
    const alTeclar = (evento: KeyboardEvent): void => {
      if (evento.key === "Escape") setAmpliada(false);
    };
    window.addEventListener("keydown", alTeclar);
    return () => window.removeEventListener("keydown", alTeclar);
  }, [ampliada]);

  return (
    <div className={`identity agent-identity${className ? ` ${className}` : ""}`}>
      {foto ? (
        <button
          type="button"
          className="avatar avatar--sm avatar--photo agent-identity__photo"
          onClick={() => setAmpliada(true)}
          aria-label={`Ampliar foto de ${nombre}`}
          title="Ver foto"
        >
          <img src={foto} alt={`Foto de ${nombre}`} width={32} height={32} loading="lazy" />
        </button>
      ) : (
        <span className="avatar avatar--sm" aria-hidden="true">
          {iniciales(nombre)}
        </span>
      )}
      <div className="advisor-identity__copy agent-identity__copy">
        <strong>{nombre}</strong>
        {documento && <small>Doc. {documento}</small>}
      </div>

      {/* Visor circular de la foto ampliada, sin caja alrededor */}
      {ampliada && (
        <div className="photo-lightbox" role="presentation" onMouseDown={() => setAmpliada(false)}>
          <div
            className="photo-lightbox__content"
            role="dialog"
            aria-modal="true"
            aria-label={`Foto de ${nombre}`}
            onMouseDown={(evento) => evento.stopPropagation()}
          >
            <img className="photo-lightbox__image" src={foto ?? ""} alt={`Foto de ${nombre}`} />
            <button
              type="button"
              className="photo-lightbox__close"
              onClick={() => setAmpliada(false)}
              aria-label="Cerrar foto"
            >
              <Icono nombre="close" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
