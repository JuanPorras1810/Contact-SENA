// Dependencias del módulo
import type { ButtonHTMLAttributes } from "react";
import { Icono, type NombreIcono } from "./Icono";

// Variantes visuales del botón
type VarianteBoton = "primary" | "secondary" | "ghost" | "danger";

// Propiedades del botón reutilizable
interface PropiedadesBoton extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
  icono?: NombreIcono;
  cargando?: boolean;
}

// Botón con variantes, icono y estado de carga
export function Boton({ variante = "primary", icono, cargando = false, type = "button", children, className, ...resto }: PropiedadesBoton) {
  return (
    <button type={type} className={`button button--${variante}${className ? ` ${className}` : ""}`} disabled={cargando || resto.disabled} {...resto}>
      {cargando ? <span className="spinner spinner--sm" aria-hidden="true" /> : icono ? <Icono nombre={icono} className="button__icon" /> : null}
      {children != null && <span>{children}</span>}
    </button>
  );
}
