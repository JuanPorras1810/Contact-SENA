// Dependencias del módulo
import type { ReactNode } from "react";

// Tarjeta contenedora con encabezado opcional
export function Tarjeta({
  titulo,
  subtitulo,
  acciones,
  children,
  className,
}: {
  titulo?: string;
  subtitulo?: string;
  acciones?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card${className ? ` ${className}` : ""}`}>
      {(titulo || acciones) && (
        <header className="card__header">
          <div>
            {titulo && <h2 className="card__title">{titulo}</h2>}
            {subtitulo && <p className="card__subtitle">{subtitulo}</p>}
          </div>
          {acciones && <div className="card__actions">{acciones}</div>}
        </header>
      )}
      <div className="card__body">{children}</div>
    </section>
  );
}
