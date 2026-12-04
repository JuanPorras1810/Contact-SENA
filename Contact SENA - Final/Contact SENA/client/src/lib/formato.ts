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

// Convierte una duración HH:MM:SS a segundos
export const duracionSegundos = (valor: string | null | undefined): number => {
  if (!valor) return 0;
  const [horas = "0", minutos = "0", segundos = "0"] = String(valor).split(":");
  return Number(horas) * 3600 + Number(minutos) * 60 + Number(segundos);
};

// Formatea una fecha ISO como hora local HH:MM
export const formatearHora = (valor: string | null | undefined): string => {
  if (!valor) return "—";
  const fecha = new Date(String(valor).replace(" ", "T"));
  if (Number.isNaN(fecha.getTime())) return String(valor).slice(11, 16);
  return fecha.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit", hour12: false });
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

// Deja solo dígitos y limita el largo del valor
export const soloDigitos = (valor: string, maximo = 10): string => valor.replace(/\D/g, "").slice(0, maximo);

// Limpia un documento de espacios y caracteres no admitidos
export const limpiarDocumento = (valor: string): string => valor.replace(/[^0-9A-Za-z-]/g, "").slice(0, 11);

// Calcula el tamaño y el desplazamiento de la foto dentro de un contenedor cuadrado
export const calcularRecorte = (
  natural: { ancho: number; alto: number },
  tamano: number,
  x: number,
  y: number,
  zoom: number,
): { ancho: number; alto: number; maxX: number; maxY: number; desplazamientoX: number; desplazamientoY: number } => {
  // Escala mínima que hace que la foto cubra todo el contenedor
  const escala = tamano > 0 ? Math.max(tamano / natural.ancho, tamano / natural.alto) : 0;
  const ancho = natural.ancho * escala * zoom;
  const alto = natural.alto * escala * zoom;
  // Límites de desplazamiento como porcentaje del tamaño de la foto
  const maxX = ancho > 0 ? ((ancho - tamano) / (2 * ancho)) * 100 : 0;
  const maxY = alto > 0 ? ((alto - tamano) / (2 * alto)) * 100 : 0;
  const acotar = (valor: number, maximo: number): number => Math.min(maximo, Math.max(-maximo, valor));
  return {
    ancho,
    alto,
    maxX,
    maxY,
    desplazamientoX: (acotar(x, maxX) / 100) * ancho,
    desplazamientoY: (acotar(y, maxY) / 100) * alto,
  };
};

// Extrae y normaliza los valores de encuadre horizontal, vertical y zoom
export const parsearEncuadre = (valor: string | null | undefined): [number, number, number] => {
  // Ignora el formato antiguo "x% y%" y centra el encuadre
  if (valor?.includes("%")) return [0, 0, 1];
  const partes = (valor ?? "0|0|1").split("|");
  const x = Number.parseFloat(partes[0] ?? "0");
  const y = Number.parseFloat(partes[1] ?? "0");
  const zoom = Number.parseFloat(partes[2] ?? "1");
  // Limita el encuadre y el zoom a los rangos permitidos
  const acotar = (numero: number, minimo: number, maximo: number): number => Math.min(maximo, Math.max(minimo, numero));
  return [
    Number.isFinite(x) ? acotar(x, -50, 50) : 0,
    Number.isFinite(y) ? acotar(y, -50, 50) : 0,
    Number.isFinite(zoom) ? acotar(zoom, 1, 3) : 1,
  ];
};
