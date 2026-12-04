// Esquema mínimo compatible con Zod
export interface EsquemaValidacion<T> {
  safeParse: (
    valor: unknown,
  ) =>
    | { success: true; data: T }
    | { success: false; error: { issues: Array<{ message: string; path: PropertyKey[] }> } };
}

// Resultado de una validación con Zod
export type ResultadoValidacion<T> =
  | { correcto: true; datos: T }
  | { correcto: false; errores: string[]; porCampo: Record<string, string> };

// Valida datos con un esquema compartido
export const validar = <T>(esquema: EsquemaValidacion<T>, valor: unknown): ResultadoValidacion<T> => {
  const resultado = esquema.safeParse(valor);
  if (resultado.success) return { correcto: true, datos: resultado.data };
  // Agrupa el primer error de cada campo para mostrarlo junto al input
  const porCampo: Record<string, string> = {};
  for (const issue of resultado.error.issues) {
    const campo = issue.path.map(String).join(".");
    if (campo && !porCampo[campo]) porCampo[campo] = issue.message;
  }
  return { correcto: false, errores: resultado.error.issues.map((issue) => issue.message), porCampo };
};

// Extrae un mensaje legible de un error desconocido
export const mensajeError = (error: unknown): string =>
  error instanceof Error ? error.message : "Ocurrió un error inesperado";
