// Valida datos con un esquema Zod y lanza error HTTP 400 si fallan
export const analizarYValidar = <T>(
  esquema: {
    safeParse: (datos: unknown) =>
      | { success: true; data: T }
      | { success: false; error: { issues: Array<{ message: string }> } };
  },
  datos: unknown,
): T => {
  const resultado = esquema.safeParse(datos);
  if (!resultado.success) {
    const mensaje = resultado.error.issues[0]?.message ?? "Datos inválidos";
    throw Object.assign(new Error(mensaje), { estado: 400 });
  }
  return resultado.data;
};
