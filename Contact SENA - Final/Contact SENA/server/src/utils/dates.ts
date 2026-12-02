// Formatea una fecha ISO como DD/MM/YYYY
export const formatearFecha = (valor: string | null | undefined): string | null => {
  if (!valor) return null;
  const [anio, mes, dia] = String(valor).slice(0, 10).split("-");
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : valor;
};

// Formatea una hora como HH:MM:SS
export const formatearHora = (valor: string | null | undefined): string | null => (valor ? String(valor).slice(0, 8) : null);

// Convierte segundos a formato HH:MM:SS
export const formatearDuracion = (segundos: number): string => {
  const seguro = Math.max(0, Math.floor(segundos));
  const horas = String(Math.floor(seguro / 3600)).padStart(2, "0");
  const minutos = String(Math.floor((seguro % 3600) / 60)).padStart(2, "0");
  const resto = String(seguro % 60).padStart(2, "0");
  return `${horas}:${minutos}:${resto}`;
};

// Fecha local actual en formato YYYY-MM-DD
export const fechaActual = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

// Hora local actual en formato HH:MM:SS
export const horaActual = (): string => new Date().toTimeString().slice(0, 8);
