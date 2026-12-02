// Dependencias del módulo
import { useEffect, useId, type ReactNode } from "react";
import { Icono } from "./Icono";

// Ventana modal accesible reutilizable
export function Modal({
  abierto,
  titulo,
  alCerrar,
  children,
  pie,
  ancho = false,
}: {
  abierto: boolean;
  titulo: string;
  alCerrar: () => void;
  children: ReactNode;
  pie?: ReactNode;
  ancho?: boolean;
}) {
  const idTitulo = useId();

  // Cierra con la tecla Escape mientras la modal está abierta
  useEffect(() => {
    if (!abierto) return;
    // Maneja el cierre con la tecla Escape
    const manejador = (evento: KeyboardEvent): void => {
      if (evento.key === "Escape") alCerrar();
    };
    window.addEventListener("keydown", manejador);
    return () => window.removeEventListener("keydown", manejador);
  }, [abierto, alCerrar]);

  if (!abierto) return null;

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={alCerrar}>
      <div
        className={`modal${ancho ? " modal--wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        onMouseDown={(evento) => evento.stopPropagation()}
      >
        <header className="modal__header">
          <h2 id={idTitulo} className="modal__title">
            {titulo}
          </h2>
          <button type="button" className="icon-button" onClick={alCerrar} aria-label="Cerrar ventana">
            <Icono nombre="close" />
          </button>
        </header>
        <div className="modal__body">{children}</div>
        {pie && <footer className="modal__footer">{pie}</footer>}
      </div>
    </div>
  );
}
