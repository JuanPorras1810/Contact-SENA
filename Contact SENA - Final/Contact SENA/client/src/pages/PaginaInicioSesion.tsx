// Dependencias del módulo
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { EsquemaInicioSesion, type Rol } from "shared";
import { useAutenticacion } from "../context/ContextoAutenticacion";
import { limpiarDocumento } from "../lib/formato";
import { mensajeError, validar } from "../lib/validacion";
import { Boton } from "../components/ui/Boton";
import { CampoTexto } from "../components/ui/CampoFormulario";
import { IndicadorCarga } from "../components/ui/IndicadorCarga";

// Pantalla de inicio de sesión
export function PaginaInicioSesion() {
  const { usuario, cargando, iniciarSesion, rutaInicio } = useAutenticacion();
  const [rol, setRol] = useState<Rol>("supervisor");
  const [documento, setDocumento] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [errores, setErrores] = useState<string[]>([]);
  const [erroresCampos, setErroresCampos] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);

  if (cargando) return <IndicadorCarga etiqueta="Verificando sesión" />;
  if (usuario) return <Navigate to={rutaInicio} replace />;

  // Valida las credenciales y solicita el inicio de sesión
  const enviarFormulario = async (evento: React.FormEvent<HTMLFormElement>): Promise<void> => {
    evento.preventDefault();
    // Valida las credenciales antes de enviar
    const resultado = validar(EsquemaInicioSesion, { id: documento.trim(), contrasena, rol });
    if (!resultado.correcto) {
      setErroresCampos(resultado.porCampo);
      setErrores([]);
      return;
    }
    setEnviando(true);
    setErrores([]);
    setErroresCampos({});
    try {
      await iniciarSesion(resultado.datos);
    } catch (error) {
      setErrores([mensajeError(error)]);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-aside" aria-label="Presentación">
        <span className="login-aside__logo">CS</span>
        <h1>Contact SENA</h1>
        <p>Centraliza la gestión de contactos, campañas, tipificaciones y seguimiento de casos en una sola plataforma.</p>
        <ul className="login-aside__list">
          <li>Panel operativo en tiempo real</li>
          <li>Asignación equilibrada de contactos</li>
          <li>Trazabilidad completa de cada gestión</li>
        </ul>
      </section>
      <section className="login-card" aria-labelledby="login-title">
        <header className="login-card__header">
          <h2 id="login-title">Iniciar sesión</h2>
          <p>Selecciona tu rol e ingresa tus credenciales.</p>
        </header>
        <form className="login-form" onSubmit={(evento) => void enviarFormulario(evento)} noValidate>
          <fieldset className="role-switch">
            <legend>Rol</legend>
            <label className={`role-switch__option${rol === "supervisor" ? " role-switch__option--active" : ""}`}>
              <input type="radio" name="role" value="supervisor" checked={rol === "supervisor"} onChange={() => setRol("supervisor")} />
              <span>Supervisor</span>
            </label>
            <label className={`role-switch__option${rol === "agente" ? " role-switch__option--active" : ""}`}>
              <input type="radio" name="role" value="agente" checked={rol === "agente"} onChange={() => setRol("agente")} />
              <span>Agente</span>
            </label>
          </fieldset>
          <CampoTexto
            etiqueta="Documento de identidad"
            id="login-id"
            valor={documento}
            onChange={(evento) => {
              setDocumento(limpiarDocumento(evento.target.value));
              setErroresCampos((actual) => {
                const copia = { ...actual };
                delete copia.id;
                return copia;
              });
            }}
            autoComplete="username"
            maxLength={11}
            error={erroresCampos.id}
            obligatorio
          />
          <CampoTexto
            etiqueta="Contraseña"
            id="login-password"
            type="password"
            valor={contrasena}
            onChange={(evento) => {
              setContrasena(evento.target.value);
              setErroresCampos((actual) => {
                const copia = { ...actual };
                delete copia.contrasena;
                return copia;
              });
            }}
            autoComplete="current-password"
            maxLength={200}
            error={erroresCampos.contrasena}
            obligatorio
          />
          {errores.length > 0 && (
            <ul className="form-errors" role="alert">
              {errores.map((mensaje) => (
                <li key={mensaje}>{mensaje}</li>
              ))}
            </ul>
          )}
          <Boton type="submit" cargando={enviando} className="button--block">
            Ingresar
          </Boton>
        </form>
        <p className="login-card__footer">Uso exclusivo del personal autorizado de Contact SENA.</p>
      </section>
    </main>
  );
}
