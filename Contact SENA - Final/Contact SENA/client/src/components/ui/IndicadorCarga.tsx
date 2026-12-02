// Indicador de carga circular
export function IndicadorCarga({ etiqueta = "Cargando información" }: { etiqueta?: string }) {
  return (
    <div className="loading" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{etiqueta}</span>
    </div>
  );
}
