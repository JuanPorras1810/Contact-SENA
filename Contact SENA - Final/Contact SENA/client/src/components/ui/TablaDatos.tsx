// Dependencias del módulo
import type { ReactNode } from "react";

// Columna de una tabla de datos
export interface Columna<T> {
  clave: string;
  encabezado: string;
  renderizar: (fila: T) => ReactNode;
  className?: string;
}

// Tabla genérica con estado vacío
export function TablaDatos<T>({
  columnas,
  filas,
  claveFila,
  mensajeVacio = "No hay registros para mostrar.",
  etiqueta,
  className,
}: {
  columnas: Array<Columna<T>>;
  filas: T[];
  claveFila: (fila: T) => string | number;
  mensajeVacio?: string;
  etiqueta: string;
  className?: string;
}) {
  return (
    <div className={`table-wrapper${className ? ` ${className}` : ""}`}>
      <table className="data-table" aria-label={etiqueta}>
        <thead>
          <tr>
            {columnas.map((columna) => (
              <th key={columna.clave} scope="col" className={columna.className}>
                {columna.encabezado}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.length === 0 ? (
            <tr>
              <td colSpan={columnas.length} className="data-table__empty">
                {mensajeVacio}
              </td>
            </tr>
          ) : (
            filas.map((fila) => (
              <tr key={claveFila(fila)}>
                {columnas.map((columna) => (
                  <td key={columna.clave} className={columna.className}>
                    {columna.renderizar(fila)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
