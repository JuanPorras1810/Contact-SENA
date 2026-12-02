// Convierte segundos a formato HH:MM:SS
export const formatearSegundos = (segundos: number): string => {
  const seguro = Math.max(0, Math.floor(segundos));
  const horas = String(Math.floor(seguro / 3600)).padStart(2, "0");
  const minutos = String(Math.floor((seguro % 3600) / 60)).padStart(2, "0");
  const resto = String(seguro % 60).padStart(2, "0");
  return `${horas}:${minutos}:${resto}`;
};

// Normaliza horas y duraciones a HH:MM:SS
export const formatearDuracion = (valor: string | null | undefined): string => {
  if (!valor) return "--:--:--";
  const [horas = "00", minutos = "00", segundos = "00"] = String(valor).split(":");
  return `${horas.padStart(2, "0")}:${minutos.padStart(2, "0")}:${segundos.slice(0, 2).padStart(2, "0")}`;
};

// Formatea una fecha ISO como DD/MM/YYYY
export const formatearFecha = (valor: string | null | undefined): string => {
  if (!valor) return "—";
  const [anio, mes, dia] = String(valor).slice(0, 10).split("-");
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : String(valor);
};

// Formatea fecha y hora para las tablas
export const formatearFechaHora = (valor: string | null | undefined): string => {
  if (!valor) return "—";
  // Separa la fecha y la hora del valor
  const fecha = formatearFecha(valor);
  const hora = String(valor).slice(11, 16);
  return hora ? `${fecha} ${hora}` : fecha;
};

// Fecha local actual en formato YYYY-MM-DD
export const hoy = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

// Hora local actual en formato HH:MM:SS
export const horaActual = (): string => new Date().toTimeString().slice(0, 8);

// Tono visual según el estado del caso
export const tonoEstado = (estado: string | null | undefined): "success" | "warning" | "danger" | "neutral" => {
  const valor = (estado ?? "").toLowerCase();
  if (valor.includes("efectiv")) return "success";
  if (valor.includes("proceso")) return "warning";
  if (valor.includes("sin")) return "danger";
  return "neutral";
};

// Iniciales de un nombre para avatares
export const iniciales = (nombre: string | null | undefined): string =>
  (nombre ?? "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() ?? "")
    .join("");
