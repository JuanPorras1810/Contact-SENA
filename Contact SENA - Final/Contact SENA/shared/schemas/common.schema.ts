import { z } from "zod";

// Identificador numérico positivo
export const EsquemaId = z.coerce.number().int().positive();

// Fecha en formato ISO corto YYYY-MM-DD
export const EsquemaFecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida");

// Hora en formato HH:MM o HH:MM:SS
export const EsquemaHora = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Hora inválida");

// Texto obligatorio con longitud máxima
export const textoRequerido = (max: number) => z.string().trim().min(1).max(max);

// Texto opcional que convierte cadena vacía en undefined
export const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((valor) => (valor ? valor : undefined));

// Correo electrónico válido y opcional
export const CorreoOpcional = z
  .string()
  .trim()
  .max(100)
  .email("Correo inválido")
  .optional()
  .or(z.literal(""))
  .transform((valor) => (valor ? valor : undefined));

// Teléfono de 7 a 10 dígitos
export const EsquemaTelefono = z.string().trim().regex(/^\d{7,10}$/, "Teléfono inválido");

// Teléfono opcional de 7 a 10 dígitos
export const TelefonoOpcional = z
  .string()
  .trim()
  .regex(/^\d{7,10}$/, "Teléfono inválido")
  .optional()
  .or(z.literal(""))
  .transform((valor) => (valor ? valor : undefined));

// Respuesta estándar de error de la API
export const EsquemaErrorApi = z.object({ error: z.string(), errores: z.array(z.string()).optional() });

// Tipo inferido de error de la API
export type ErrorApi = z.infer<typeof EsquemaErrorApi>;
