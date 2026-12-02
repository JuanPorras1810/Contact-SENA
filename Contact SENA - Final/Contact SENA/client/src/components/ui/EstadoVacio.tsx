// Dependencias del módulo
import type { ReactNode } from "react";

// Mensaje vacío con acción opcional
export function EstadoVacio({ titulo, descripcion, accion }: { titulo: string; descripcion?: string; accion?: ReactNode }) {
  return (
    <div className="empty-state">
      <p className="empty-state__title">{titulo}</p>
      {descripcion && <p className="empty-state__description">{descripcion}</p>}
      {accion && <div className="empty-state__action">{accion}</div>}
    </div>
  );
}
