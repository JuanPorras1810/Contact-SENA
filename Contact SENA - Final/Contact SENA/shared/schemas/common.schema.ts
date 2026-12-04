import { z } from "zod";

// Identificador numérico positivo
export const EsquemaId = z.coerce
  .number()
  .int("Selecciona una opción válida")
  .positive("Selecciona una opción válida");

// Fecha en formato ISO corto YYYY-MM-DD
export const EsquemaFecha = z
  .string()
  .trim()
  .min(1, "La fecha es obligatoria")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida");

// Hora en formato HH:MM o HH:MM:SS
export const EsquemaHora = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Hora inválida");

// Texto obligatorio con longitud máxima
export const textoRequerido = (max: number) =>
  z
    .string()
    .trim()
    .min(1, "Este campo es obligatorio")
    .max(max, `No puede superar ${max} caracteres`);

// Texto opcional que convierte cadena vacía en undefined
export const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `No puede superar ${max} caracteres`)
    .optional()
    .transform((valor) => (valor ? valor : undefined));

// Correo electrónico válido y opcional
export const CorreoOpcional = z
  .string()
  .trim()
  .max(100, "No puede superar 100 caracteres")
  .email("Correo inválido")
  .optional()
  .or(z.literal(""))
  .transform((valor) => (valor ? valor : undefined));

// Teléfono de 10 dígitos numéricos
export const EsquemaTelefono = z
  .string()
  .trim()
  .regex(/^\d{10}$/, "El teléfono debe tener 10 dígitos numéricos");

// Teléfono opcional de 10 dígitos numéricos
export const TelefonoOpcional = z
  .string()
  .trim()
  .regex(/^\d{10}$/, "El teléfono debe tener 10 dígitos numéricos")
  .optional()
  .or(z.literal(""))
  .transform((valor) => (valor ? valor : undefined));

// Respuesta estándar de error de la API
export const EsquemaErrorApi = z.object({ error: z.string(), errores: z.array(z.string()).optional() });

// Tipo inferido de error de la API
export type ErrorApi = z.infer<typeof EsquemaErrorApi>;
