// Dependencias del módulo
import type { ReactNode } from "react";

// Encabezado de página con acciones
export function EncabezadoPagina({ titulo, descripcion, acciones }: { titulo: string; descripcion?: string; acciones?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1 className="page-header__title">{titulo}</h1>
        {descripcion && <p className="page-header__description">{descripcion}</p>}
      </div>
      {acciones && <div className="page-header__actions">{acciones}</div>}
    </header>
  );
}
