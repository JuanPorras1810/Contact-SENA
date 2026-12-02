// Dependencias del módulo
import type { ReactNode } from "react";

// Tonos disponibles para las etiquetas de estado
type TonoInsignia = "success" | "warning" | "danger" | "info" | "neutral";

// Etiqueta compacta de estado
export function Insignia({ tono = "neutral", children }: { tono?: TonoInsignia; children: ReactNode }) {
  return <span className={`badge badge--${tono}`}>{children}</span>;
}
