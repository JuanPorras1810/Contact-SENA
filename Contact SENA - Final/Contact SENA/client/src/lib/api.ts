// Error de la API con mensajes de validación opcionales
export class ErrorApi extends Error {
  public readonly errores: string[];

  constructor(mensaje: string, errores: string[] = []) {
    super(mensaje);
    this.name = "ApiError";
    this.errores = errores;
  }
}

// Construye una URL con parámetros opcionales
const construirUrl = (path: string, params?: Record<string, string | number | undefined | null>): string => {
  if (!params) return path;
  // Acumula los parámetros definidos
  const busqueda = new URLSearchParams();
  Object.entries(params).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== "") busqueda.set(clave, String(valor));
  });
  // Serializa la consulta si hay parámetros
  const query = busqueda.toString();
  return query ? `${path}?${query}` : path;
};

// Ejecuta una petición y normaliza los errores del servidor
const solicitud = async <T>(path: string, opciones: RequestInit = {}): Promise<T> => {
  const respuesta = await fetch(path, { credentials: "include", ...opciones });
  const carga = (await respuesta.json().catch(() => ({}))) as {
    error?: string;
    errores?: string[];
  };
  if (!respuesta.ok) {
    throw new ErrorApi(carga.error ?? "No fue posible completar la solicitud", carga.errores ?? []);
  }
  return carga as T;
};

// Envía un cuerpo JSON con el método indicado
const enviar = <T>(path: string, method: string, body?: unknown): Promise<T> =>
  solicitud<T>(path, {
    method,
    ...(body === undefined
      ? {}
      : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });

// Cliente HTTP de la aplicación
export const api = {
  get: <T>(path: string, params?: Record<string, string | number | undefined | null>) =>
    solicitud<T>(construirUrl(path, params)),
  post: <T>(path: string, body?: unknown) => enviar<T>(path, "POST", body),
  put: <T>(path: string, body?: unknown) => enviar<T>(path, "PUT", body),
  patch: <T>(path: string, body?: unknown) => enviar<T>(path, "PATCH", body),
  delete: <T>(path: string) => enviar<T>(path, "DELETE"),
  subir: <T>(path: string, formulario: FormData, method: "POST" | "PATCH" = "POST") =>
    solicitud<T>(path, { method, body: formulario }),
};
