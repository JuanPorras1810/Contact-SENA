// Dependencias del módulo
import type { ComponentProps, ReactNode } from "react";

// Contenedor de campo con etiqueta y mensaje de error
export function CampoFormulario({
  etiqueta,
  htmlFor,
  error,
  ayuda,
  children,
  className,
}: {
  etiqueta: string;
  htmlFor: string;
  error?: string | undefined;
  ayuda?: string | undefined;
  children: ReactNode;
  className?: string | undefined;
}) {
  return (
    <div className={`field${className ? ` ${className}` : ""}`}>
      <label className="field__label" htmlFor={htmlFor}>
        {etiqueta}
      </label>
      {children}
      {ayuda && <p className="field__hint">{ayuda}</p>}
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// Valor admitido por los campos controlados
type ValorCampo = string | number | readonly string[];

// Campo de texto con etiqueta integrada
export function CampoTexto({
  etiqueta,
  id,
  error,
  ayuda,
  className,
  valor,
  marcador,
  obligatorio,
  nombre,
  ...resto
}: {
  etiqueta: string;
  id: string;
  error?: string | undefined;
  ayuda?: string | undefined;
  className?: string | undefined;
  valor?: ValorCampo;
  marcador?: string;
  obligatorio?: boolean;
  nombre?: string;
} & Omit<ComponentProps<"input">, "value" | "placeholder" | "required" | "name">) {
  return (
    <CampoFormulario etiqueta={etiqueta} htmlFor={id} error={error} ayuda={ayuda} className={className}>
      <input
        id={id}
        className="input"
        aria-invalid={error ? true : undefined}
        value={valor}
        placeholder={marcador}
        required={obligatorio}
        name={nombre}
        {...resto}
      />
    </CampoFormulario>
  );
}

// Campo de área de texto con etiqueta integrada
export function CampoAreaTexto({
  etiqueta,
  id,
  error,
  ayuda,
  className,
  valor,
  marcador,
  obligatorio,
  nombre,
  ...resto
}: {
  etiqueta: string;
  id: string;
  error?: string | undefined;
  ayuda?: string | undefined;
  className?: string | undefined;
  valor?: ValorCampo;
  marcador?: string;
  obligatorio?: boolean;
  nombre?: string;
} & Omit<ComponentProps<"textarea">, "value" | "placeholder" | "required" | "name">) {
  return (
    <CampoFormulario etiqueta={etiqueta} htmlFor={id} error={error} ayuda={ayuda} className={className}>
      <textarea
        id={id}
        className="input input--textarea"
        aria-invalid={error ? true : undefined}
        value={valor}
        placeholder={marcador}
        required={obligatorio}
        name={nombre}
        {...resto}
      />
    </CampoFormulario>
  );
}

// Opción de un campo de selección
export interface OpcionSeleccion {
  valor: string;
  etiqueta: string;
}

// Campo de selección con etiqueta integrada
export function CampoSeleccion({
  etiqueta,
  id,
  error,
  ayuda,
  opciones,
  marcador,
  className,
  valor,
  obligatorio,
  nombre,
  ...resto
}: {
  etiqueta: string;
  id: string;
  error?: string | undefined;
  ayuda?: string | undefined;
  opciones: OpcionSeleccion[];
  marcador?: string;
  className?: string | undefined;
  valor?: ValorCampo;
  obligatorio?: boolean;
  nombre?: string;
} & Omit<ComponentProps<"select">, "value" | "required" | "name">) {
  return (
    <CampoFormulario etiqueta={etiqueta} htmlFor={id} error={error} ayuda={ayuda} className={className}>
      <select
        id={id}
        className="input input--select"
        aria-invalid={error ? true : undefined}
        value={valor}
        required={obligatorio}
        name={nombre}
        {...resto}
      >
        {marcador && <option value="">{marcador}</option>}
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.etiqueta}
          </option>
        ))}
      </select>
    </CampoFormulario>
  );
}
