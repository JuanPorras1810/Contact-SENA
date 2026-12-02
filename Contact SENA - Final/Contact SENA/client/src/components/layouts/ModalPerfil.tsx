// Dependencias del módulo
import { useEffect, useId, useState } from "react";
import { EsquemaActualizarPerfil, type Geografia, type UsuarioSesion } from "shared";
import { useAutenticacion } from "../../context/ContextoAutenticacion";
import { api } from "../../lib/api";
import { mensajeError, validar } from "../../lib/validacion";
import { Boton } from "../ui/Boton";
import { Modal } from "../ui/Modal";
import { CampoSeleccion, CampoTexto } from "../ui/CampoFormulario";

// Datos editables del perfil
interface FormularioPerfil {
  nombre: string;
  correo: string;
  direccion: string;
  telefono: string;
  telefonoAlternativo: string;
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
  idBarrio: String(usuario.idBarrio),
  foto: usuario.foto ?? "",
});

// Modal de consulta y edición del perfil
export function ModalPerfil({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  const { usuario, actualizarPerfil } = useAutenticacion();
  const [formulario, setFormulario] = useState<FormularioPerfil | null>(usuario ? aFormulario(usuario) : null);
  const [geografia, setGeografia] = useState<Geografia | null>(null);
  const [errores, setErrores] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);
  const idFormulario = useId();

  // Sincroniza el formulario y carga la geografía al abrir
  useEffect(() => {
    if (!abierto || !usuario) return;
    setFormulario(aFormulario(usuario));
    setErrores([]);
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

  if (!usuario || !formulario) return null;

  // Actualiza un campo del formulario
  const actualizar = (clave: keyof FormularioPerfil, valor: string): void => setFormulario({ ...formulario, [clave]: valor });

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
    };
    // Valida los datos del perfil
    const resultado = validar(EsquemaActualizarPerfil, carga);
    if (!resultado.correcto) {
      setErrores(resultado.errores);
      return;
    }
    setGuardando(true);
    setErrores([]);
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

  // Filtra los barrios del municipio del usuario
  const barrios = (geografia?.barrios ?? []).filter(
    (elemento) => elemento.idMunicipio === usuario.idMunicipio,
  );

  return (
    <Modal
      abierto={abierto}
      titulo="Mi perfil"
      alCerrar={alCerrar}
      pie={
        <>
          <Boton variante="secondary" onClick={alCerrar}>
            Cancelar
          </Boton>
          <Boton type="submit" form={idFormulario} cargando={guardando} icono="check">
            Guardar cambios
          </Boton>
        </>
      }
    >
      <form
        className="form-grid"
        id={idFormulario}
        onSubmit={(evento) => {
          evento.preventDefault();
          void guardar();
        }}
      >
        <CampoTexto
          etiqueta="Nombre completo"
          id="profile-name"
          valor={formulario.nombre}
          onChange={(evento) => actualizar("nombre", evento.target.value)}
          maxLength={60}
          obligatorio
        />
        <CampoTexto
          etiqueta="Correo electrónico"
          id="profile-email"
          type="email"
          valor={formulario.correo}
          onChange={(evento) => actualizar("correo", evento.target.value)}
          maxLength={100}
          obligatorio
        />
        <CampoTexto
          etiqueta="Dirección"
          id="profile-address"
          valor={formulario.direccion}
          onChange={(evento) => actualizar("direccion", evento.target.value)}
          maxLength={60}
          obligatorio
        />
        <CampoTexto
          etiqueta="Teléfono principal"
          id="profile-phone"
          valor={formulario.telefono}
          onChange={(evento) => actualizar("telefono", evento.target.value)}
          inputMode="numeric"
          maxLength={10}
          obligatorio
        />
        <CampoTexto
          etiqueta="Teléfono alternativo"
          id="profile-phone-alt"
          valor={formulario.telefonoAlternativo}
          onChange={(evento) => actualizar("telefonoAlternativo", evento.target.value)}
          inputMode="numeric"
          maxLength={10}
        />
        <CampoSeleccion
          etiqueta="Barrio"
          id="profile-neighborhood"
          valor={formulario.idBarrio}
          onChange={(evento) => actualizar("idBarrio", evento.target.value)}
          opciones={barrios.map((elemento) => ({ valor: String(elemento.id), etiqueta: elemento.nombre }))}
          marcador="Selecciona un barrio"
          obligatorio
        />
        <CampoTexto
          etiqueta="Foto de perfil (URL)"
          id="profile-photo"
          valor={formulario.foto}
          onChange={(evento) => actualizar("foto", evento.target.value)}
          maxLength={500}
          className="field--full"
        />
        {errores.length > 0 && (
          <ul className="form-errors" role="alert">
            {errores.map((mensaje) => (
              <li key={mensaje}>{mensaje}</li>
            ))}
          </ul>
        )}
      </form>
    </Modal>
  );
}
