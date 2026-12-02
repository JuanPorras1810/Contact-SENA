// Esquema mínimo compatible con Zod
export interface EsquemaValidacion<T> {
  safeParse: (
    valor: unknown,
  ) =>
    | { success: true; data: T }
    | { success: false; error: { issues: Array<{ message: string }> } };
}

// Resultado de una validación con Zod
export type ResultadoValidacion<T> = { correcto: true; datos: T } | { correcto: false; errores: string[] };

// Valida datos con un esquema compartido
export const validar = <T>(esquema: EsquemaValidacion<T>, valor: unknown): ResultadoValidacion<T> => {
  const resultado = esquema.safeParse(valor);
  if (resultado.success) return { correcto: true, datos: resultado.data };
  return { correcto: false, errores: resultado.error.issues.map((issue) => issue.message) };
};

// Extrae un mensaje legible de un error desconocido
export const mensajeError = (error: unknown): string =>
  error instanceof Error ? error.message : "Ocurrió un error inesperado";
