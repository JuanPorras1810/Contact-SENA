// Dependencias del módulo
import { useEffect, useId, useState } from "react";
import { EsquemaActualizarPerfil, type Geografia, type UsuarioSesion } from "shared";
import { useAutenticacion } from "../../context/ContextoAutenticacion";
import { api } from "../../lib/api";
import { iniciales, parsearEncuadre, soloDigitos } from "../../lib/formato";
import { mensajeError, validar } from "../../lib/validacion";
import { AvatarEncuadrado, type EncuadreAvatar } from "../ui/AvatarEncuadrado";
import { EditorFotoPerfil } from "../ui/EditorFotoPerfil";
import { Boton } from "../ui/Boton";
import { Icono } from "../ui/Icono";
import { CampoSeleccion, CampoTexto } from "../ui/CampoFormulario";

// Datos editables del perfil
interface FormularioPerfil {
  nombre: string;
  correo: string;
  direccion: string;
  telefono: string;
  telefonoAlternativo: string;
  idDepartamento: string;
  idMunicipio: string;
  idBarrio: string;
  foto: string;
}

// Construye el formulario desde el usuario autenticado
const aFormulario = (usuario: UsuarioSesion): FormularioPerfil => ({
  nombre: usuario.nombre,
  correo: usuario.correo,
  direccion: usuario.direccion,
  telefono: usuario.telefono,
  telefonoAlternativo: usuario.telefonoAlternativo ?? "",
  idDepartamento: String(usuario.idDepartamento),
  idMunicipio: String(usuario.idMunicipio),
  idBarrio: String(usuario.idBarrio),
  foto: usuario.foto ?? "",
});

// Modal oscuro de consulta y edición del perfil
export function ModalPerfil({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  const { usuario, actualizarPerfil } = useAutenticacion();
  const [formulario, setFormulario] = useState<FormularioPerfil | null>(usuario ? aFormulario(usuario) : null);
  const [geografia, setGeografia] = useState<Geografia | null>(null);
  const [errores, setErrores] = useState<string[]>([]);
  const [erroresCampos, setErroresCampos] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  // Origen de la foto: URL o archivo local
  const [fuenteFoto, setFuenteFoto] = useState<"url" | "local">("url");
  // Borrador de la foto mientras se ajusta antes de confirmarla
  const [borradorFoto, setBorradorFoto] = useState<{ foto: string; encuadre: EncuadreAvatar } | null>(null);
  // Encuadre de la foto: desplazamiento horizontal, vertical y zoom
  const [encuadre, setEncuadre] = useState<EncuadreAvatar>({ x: 0, y: 0, zoom: 1 });
  const idFormulario = useId();

  // Sincroniza el formulario, el encuadre y la geografía al abrir
  useEffect(() => {
    if (!abierto || !usuario) return;
    setFormulario(aFormulario(usuario));
    setErrores([]);
    setErroresCampos({});
    setFuenteFoto("url");
    setBorradorFoto(null);
    const [x, y, z] = parsearEncuadre(usuario.fotoPosicion);
    setEncuadre({ x, y, zoom: z });
    // Evita actualizar el estado tras desmontar
    let activo = true;
    api
      .get<Geografia>("/api/catalogos/geografia")
      .then((datos) => {
        if (activo) setGeografia(datos);
      })
      .catch((error: unknown) => {
        if (activo) setErrores([mensajeError(error)]);
      });
    return () => {
      activo = false;
    };
  }, [abierto, usuario]);

  if (!abierto || !usuario || !formulario) return null;

  // Actualiza un campo del formulario
  // Actualiza un campo del formulario y limpia su error
  const actualizar = (clave: keyof FormularioPerfil, valor: string): void => {
    setFormulario((actual) => (actual ? { ...actual, [clave]: valor } : actual));
    setErroresCampos((actual) => {
      if (!actual[clave]) return actual;
      const copia = { ...actual };
      delete copia[clave];
      return copia;
    });
  };

  // Sube una foto local y la deja en el borrador del editor
  const subirFotoLocal = async (archivo: File): Promise<void> => {
    setSubiendoFoto(true);
    setErrores([]);
    try {
      const datos = new FormData();
      datos.append("file", archivo);
      const carga = await api.subir<{ url: string }>("/api/auth/profile/photo", datos);
      setBorradorFoto({ foto: carga.url, encuadre: { x: 0, y: 0, zoom: 1 } });
    } catch (error) {
      setErrores([mensajeError(error)]);
    } finally {
      setSubiendoFoto(false);
    }
  };

  // Abre el editor con una copia de la foto y el encuadre actuales
  const abrirEditorFoto = (): void => {
    setBorradorFoto({ foto: formulario.foto, encuadre });
    setFuenteFoto("url");
  };

  // Descarta los cambios de la foto y vuelve al formulario
  const cerrarEditorFoto = (): void => setBorradorFoto(null);

  // Confirma la foto ajustada y la deja lista para guardar
  const confirmarFoto = (): void => {
    if (!borradorFoto?.foto) return;
    setFormulario({ ...formulario, foto: borradorFoto.foto });
    setEncuadre(borradorFoto.encuadre);
    setBorradorFoto(null);
  };

  // Restablece el encuadre del editor a su valor por defecto
  const restablecerEncuadre = (): void => setBorradorFoto((actual) => (actual ? { ...actual, encuadre: { x: 0, y: 0, zoom: 1 } } : actual));

  // Quita la foto actual del perfil
  const quitarFoto = (): void => {
    setFormulario({ ...formulario, foto: "" });
    setEncuadre({ x: 0, y: 0, zoom: 1 });
  };

  // Cambia el departamento y limpia municipio y barrio
  const cambiarDepartamento = (valor: string): void => {
    setFormulario({ ...formulario, idDepartamento: valor, idMunicipio: "", idBarrio: "" });
    setErroresCampos((actual) => {
      const copia = { ...actual };
      delete copia.idBarrio;
      return copia;
    });
  };

  // Cambia el municipio y limpia el barrio
  const cambiarMunicipio = (valor: string): void => {
    setFormulario({ ...formulario, idMunicipio: valor, idBarrio: "" });
    setErroresCampos((actual) => {
      const copia = { ...actual };
      delete copia.idBarrio;
      return copia;
    });
  };

  // Envía los cambios del perfil
  const guardar = async (): Promise<void> => {
    const carga = {
      id: usuario.id,
      rol: usuario.rol,
      nombre: formulario.nombre,
      correo: formulario.correo,
      direccion: formulario.direccion,
      telefono: formulario.telefono,
      telefonoAlternativo: formulario.telefonoAlternativo,
      idBarrio: Number(formulario.idBarrio),
      foto: formulario.foto,
      // Redondea el encuadre para mantenerlo corto y estable al guardarlo
      fotoPosicion: `${Math.round(encuadre.x * 100) / 100}|${Math.round(encuadre.y * 100) / 100}|${Math.round(encuadre.zoom * 100) / 100}`,
    };
    // Valida los datos del perfil
    const resultado = validar(EsquemaActualizarPerfil, carga);
    if (!resultado.correcto) {
      setErroresCampos(resultado.porCampo);
      setErrores([]);
      return;
    }
    setGuardando(true);
    setErrores([]);
    setErroresCampos({});
    try {
      await api.patch("/api/auth/profile", resultado.datos);
      await actualizarPerfil();
      alCerrar();
    } catch (error) {
      setErrores([mensajeError(error)]);
    } finally {
      setGuardando(false);
    }
  };

  // Municipios del departamento elegido
  const municipios = (geografia?.municipios ?? []).filter((elemento) => String(elemento.idDepartamento) === formulario.idDepartamento);
  // Barrios del municipio elegido
  const barrios = (geografia?.barrios ?? []).filter((elemento) => String(elemento.idMunicipio) === formulario.idMunicipio);

  return (
    <div className="profile-modal-backdrop" role="presentation" onMouseDown={alCerrar}>
      <div
        className="profile-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Actualizar datos"
        onMouseDown={(evento) => evento.stopPropagation()}
      >
        <header className="profile-modal__header">
          <div className="profile-modal__title">
            <Icono nombre="profile" />
            <h2>Actualizar Datos</h2>
          </div>
          <button type="button" className="icon-button profile-modal__close" onClick={alCerrar} aria-label="Cerrar">
            <Icono nombre="close" />
          </button>
        </header>

        <form
          className="profile-modal__body"
          id={idFormulario}
          inert={borradorFoto ? true : undefined}
          onSubmit={(evento) => {
            evento.preventDefault();
            void guardar();
          }}
        >
          {/* Foto actual del perfil con opción de agregarla o cambiarla */}
          <div className="profile-photo">
            <div className="profile-photo__preview">
              {formulario.foto ? (
                <AvatarEncuadrado src={formulario.foto} encuadre={`${encuadre.x}|${encuadre.y}|${encuadre.zoom}`} />
              ) : (
                <span className="profile-photo__initials" aria-hidden="true">{iniciales(usuario.nombre)}</span>
              )}
            </div>
            <div className="profile-photo__info">
              <p className="profile-photo__title">Foto de perfil</p>
              <p className="profile-photo__hint">
                Puedes cambiar la foto o quitarla de tu perfil. JPG, PNG o WEBP (máx. 2MB).
              </p>
              <div className="profile-photo__actions">
                <Boton
                  type="button"
                  variante="secondary"
                  className="profile-photo__button"
                  icono={formulario.foto ? "edit" : "plus"}
                  onClick={abrirEditorFoto}
                >
                  {formulario.foto ? "Cambiar foto" : "Agregar foto"}
                </Boton>
                {formulario.foto && (
                  <button type="button" className="profile-photo__remove" onClick={quitarFoto}>
                    <Icono nombre="trash" className="profile-photo__remove-icon" />
                    Quitar
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="form-grid">
            <CampoTexto
              etiqueta="Nombre completo"
              id="profile-name"
              valor={formulario.nombre}
              onChange={(evento) => actualizar("nombre", evento.target.value)}
              maxLength={60}
              error={erroresCampos.nombre}
              obligatorio
            />
            <CampoTexto
              etiqueta="Correo electrónico"
              id="profile-email"
              type="email"
              valor={formulario.correo}
              onChange={(evento) => actualizar("correo", evento.target.value)}
              maxLength={100}
              error={erroresCampos.correo}
              obligatorio
            />
            <CampoTexto
              etiqueta="Dirección"
              id="profile-address"
              valor={formulario.direccion}
              onChange={(evento) => actualizar("direccion", evento.target.value)}
              maxLength={60}
              error={erroresCampos.direccion}
              obligatorio
            />
            <CampoTexto
              etiqueta="Teléfono principal"
              id="profile-phone"
              valor={formulario.telefono}
              onChange={(evento) => actualizar("telefono", soloDigitos(evento.target.value))}
              inputMode="numeric"
              pattern="\d{10}"
              minLength={10}
              maxLength={10}
              title="Debe tener 10 dígitos numéricos"
              ayuda="10 dígitos numéricos."
              error={erroresCampos.telefono}
              obligatorio
            />
            <CampoTexto
              etiqueta="Teléfono alternativo"
              id="profile-phone-alt"
              valor={formulario.telefonoAlternativo}
              onChange={(evento) => actualizar("telefonoAlternativo", soloDigitos(evento.target.value))}
              inputMode="numeric"
              pattern="\d{10}"
              minLength={10}
              maxLength={10}
              title="Debe tener 10 dígitos numéricos"
              ayuda="10 dígitos numéricos."
              error={erroresCampos.telefonoAlternativo}
            />
            <CampoSeleccion
              etiqueta="Departamento"
              id="profile-department"
              valor={formulario.idDepartamento}
              onChange={(evento) => cambiarDepartamento(evento.target.value)}
              opciones={(geografia?.departamentos ?? []).map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
              marcador="Selecciona un departamento"
              obligatorio
            />
            <CampoSeleccion
              etiqueta="Municipio"
              id="profile-city"
              valor={formulario.idMunicipio}
              onChange={(evento) => cambiarMunicipio(evento.target.value)}
              opciones={municipios.map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
              marcador={formulario.idDepartamento ? "Selecciona un municipio" : "Primero elige un departamento"}
              obligatorio
              disabled={!formulario.idDepartamento}
            />
            <CampoSeleccion
              etiqueta="Barrio"
              id="profile-neighborhood"
              valor={formulario.idBarrio}
              onChange={(evento) => actualizar("idBarrio", evento.target.value)}
              opciones={barrios.map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
              marcador={formulario.idMunicipio ? "Selecciona un barrio" : "Primero elige un municipio"}
              error={erroresCampos.idBarrio}
              obligatorio
              disabled={!formulario.idMunicipio}
            />
          </div>

          {errores.length > 0 && (
            <ul className="form-errors" role="alert">
              {errores.map((mensaje) => (
                <li key={mensaje}>{mensaje}</li>
              ))}
            </ul>
          )}
        </form>

        {!borradorFoto && (
          <footer className="profile-modal__footer">
            <Boton variante="secondary" onClick={alCerrar}>
              Cancelar
            </Boton>
            <Boton type="submit" form={idFormulario} cargando={guardando} icono="check">
              Guardar
            </Boton>
          </footer>
        )}

        {/* Pantalla de ajuste de la foto con máscara circular */}
        {borradorFoto && (
          <div className="profile-crop" role="group" aria-label="Ajusta tu foto de perfil">
            <header className="profile-crop__header">
              <div>
                <h3 className="profile-crop__title">Ajusta tu foto de perfil</h3>
                <p className="profile-crop__subtitle">Encuadra tu foto para que se vea bien en tu perfil</p>
              </div>
              <button type="button" className="icon-button profile-modal__close" onClick={cerrarEditorFoto} aria-label="Cerrar ajuste de foto">
                <Icono nombre="close" />
              </button>
            </header>

            <div className="profile-crop__body">
              {/* Selector del origen de la foto */}
              <div className="photo-source" role="tablist" aria-label="Origen de la foto">
                <button
                  type="button"
                  role="tab"
                  aria-selected={fuenteFoto === "url"}
                  className={`photo-source__option${fuenteFoto === "url" ? " photo-source__option--active" : ""}`}
                  onClick={() => setFuenteFoto("url")}
                >
                  URL
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={fuenteFoto === "local"}
                  className={`photo-source__option${fuenteFoto === "local" ? " photo-source__option--active" : ""}`}
                  onClick={() => setFuenteFoto("local")}
                >
                  Archivo local
                </button>
              </div>

              {fuenteFoto === "url" ? (
                <CampoTexto
                  etiqueta="Foto de perfil (URL)"
                  id="profile-photo-url"
                  valor={borradorFoto.foto}
                  onChange={(evento) => setBorradorFoto({ foto: evento.target.value, encuadre: { x: 0, y: 0, zoom: 1 } })}
                  marcador="https://…"
                  maxLength={500}
                />
              ) : (
                <div className="field">
                  <label className="field__label" htmlFor="profile-photo-file">
                    Foto desde tu equipo
                  </label>
                  <input
                    id="profile-photo-file"
                    className="input input--file"
                    type="file"
                    accept="image/*"
                    onChange={(evento) => {
                      const archivo = evento.target.files?.[0];
                      if (archivo) void subirFotoLocal(archivo);
                    }}
                  />
                  {subiendoFoto && <p className="field__hint">Subiendo foto…</p>}
                </div>
              )}

              {borradorFoto.foto ? (
                <EditorFotoPerfil
                  className="foto-editor--crop"
                  src={borradorFoto.foto}
                  encuadre={`${borradorFoto.encuadre.x}|${borradorFoto.encuadre.y}|${borradorFoto.encuadre.zoom}`}
                  alCambiar={(valor) => setBorradorFoto((actual) => (actual ? { ...actual, encuadre: valor } : actual))}
                />
              ) : (
                <div className="foto-editor foto-editor--vacio foto-editor--crop">
                  <span className="foto-editor__iniciales" aria-hidden="true">{iniciales(usuario.nombre)}</span>
                  <p className="foto-editor__vacio">Escribe una URL o sube una imagen para empezar</p>
                </div>
              )}

              <div className="foto-editor__acciones">
                <p className="foto-editor__ayuda">
                  {borradorFoto.foto ? "Arrastra la foto y usa los puntos para acercar o alejar" : "Así se verá tu foto de perfil"}
                </p>
                <Boton
                  variante="secondary"
                  className="foto-editor__reiniciar"
                  onClick={restablecerEncuadre}
                  disabled={!borradorFoto.foto}
                >
                  Restablecer
                </Boton>
              </div>

              {errores.length > 0 && (
                <ul className="form-errors" role="alert">
                  {errores.map((mensaje) => (
                    <li key={mensaje}>{mensaje}</li>
                  ))}
                </ul>
              )}
            </div>

            <footer className="profile-crop__footer">
              <Boton variante="secondary" onClick={cerrarEditorFoto}>
                Cancelar
              </Boton>
              <Boton onClick={confirmarFoto} icono="check" disabled={!borradorFoto.foto}>
                Confirmar
              </Boton>
            </footer>
          </div>
        )}
      </div>
    </div>
  );
}
