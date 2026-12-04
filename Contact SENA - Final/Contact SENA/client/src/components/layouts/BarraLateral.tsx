// Dependencias del módulo
import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import type { Rol } from "shared";
import { iniciales } from "../../lib/formato";
import { AvatarEncuadrado } from "../ui/AvatarEncuadrado";
import { Icono, type NombreIcono } from "../ui/Icono";

// Elemento de navegación del menú lateral
export interface ElementoNavegacion {
  to: string;
  etiqueta: string;
  icono: NombreIcono;
  fin?: boolean;
}

// Menú lateral con marca, módulos y sesión del usuario
export function BarraLateral({
  rol,
  elementos,
  abierto,
  alNavegar,
  nombreUsuario,
  fotoUsuario,
  fotoPosicion,
  pausado,
  tiempoPausa,
  pausando,
  alAlternarPausa,
  alAbrirPerfil,
  alSalir,
}: {
  rol: Rol;
  elementos: ElementoNavegacion[];
  abierto: boolean;
  alNavegar: () => void;
  nombreUsuario: string;
  fotoUsuario?: string | null;
  fotoPosicion?: string | null;
  pausado: boolean;
  tiempoPausa: string;
  pausando: boolean;
  alAlternarPausa: () => void;
  alAbrirPerfil: () => void;
  alSalir: () => void;
}) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const contenedorUsuario = useRef<HTMLDivElement>(null);

  // Cierra el menú con Escape o al hacer clic fuera
  useEffect(() => {
    if (!menuAbierto) return;
    // Cierra al pulsar fuera del bloque del usuario
    const alPulsar = (evento: MouseEvent): void => {
      if (contenedorUsuario.current && !contenedorUsuario.current.contains(evento.target as Node)) {
        setMenuAbierto(false);
      }
    };
    // Cierra con la tecla Escape
    const alTeclar = (evento: KeyboardEvent): void => {
      if (evento.key === "Escape") setMenuAbierto(false);
    };
    document.addEventListener("mousedown", alPulsar);
    document.addEventListener("keydown", alTeclar);
    return () => {
      document.removeEventListener("mousedown", alPulsar);
      document.removeEventListener("keydown", alTeclar);
    };
  }, [menuAbierto]);

  // Cierra el menú y ejecuta la acción seleccionada
  const ejecutar = (accion: () => void): void => {
    setMenuAbierto(false);
    accion();
  };

  return (
    <>
      <button
        type="button"
        className={`sidebar-overlay${abierto ? " sidebar-overlay--visible" : ""}`}
        onClick={alNavegar}
        aria-label="Cerrar menú"
        aria-hidden={!abierto}
        tabIndex={abierto ? 0 : -1}
      />
      <aside className={`sidebar${abierto ? " sidebar--open" : ""}`} aria-label="Menú principal">
        {/* Marca de la aplicación */}
        <div className="sidebar__brand">
          <span className="sidebar__logo" aria-hidden="true">
            <Icono nombre="shield" />
          </span>
          <div className="sidebar__brand-text">
            <p className="sidebar__name">Contact Center</p>
            <p className="sidebar__role">{rol === "supervisor" ? "Panel Supervisor" : "Panel Agente"}</p>
          </div>
        </div>
        {/* Módulos disponibles según el rol */}
        <nav className="sidebar__nav">
          <p className="sidebar__title">MÓDULOS OPERATIVOS</p>
          {elementos.map((elemento) => (
            <NavLink
              key={elemento.to}
              to={elemento.to}
              end={elemento.fin ?? false}
              className={({ isActive }) => `sidebar__link${isActive ? " sidebar__link--active" : ""}`}
              onClick={alNavegar}
            >
              <Icono nombre={elemento.icono} className="sidebar__icon" />
              <span>{elemento.etiqueta}</span>
            </NavLink>
          ))}
        </nav>
        {/* Usuario actual con menú desplegable de sesión */}
        <div className="sidebar__user-container" ref={contenedorUsuario}>
          {menuAbierto && (
            <div className="sidebar__popover" role="menu" aria-label="Opciones de sesión">
              <button type="button" role="menuitem" className="sidebar__popover-item" onClick={() => ejecutar(alAbrirPerfil)}>
                <Icono nombre="gear" />
                <span>Actualizar Datos</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={`sidebar__popover-item${pausado ? " sidebar__popover-item--active" : ""}`}
                onClick={() => ejecutar(alAlternarPausa)}
                disabled={pausando}
              >
                <Icono nombre={pausado ? "play" : "pause"} />
                <span>{pausado ? "Reanudar Sesión" : "Pausar Sesión"}</span>
                {pausado && <small>{tiempoPausa}</small>}
              </button>
              <button type="button" role="menuitem" className="sidebar__popover-item sidebar__popover-item--logout" onClick={() => ejecutar(alSalir)}>
                <Icono nombre="logout" />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          )}
          <button
            type="button"
            className="sidebar__user"
            onClick={() => setMenuAbierto((valor) => !valor)}
            aria-expanded={menuAbierto}
            aria-haspopup="menu"
          >
            <span className="avatar sidebar__avatar" aria-hidden="true">
              {fotoUsuario ? <AvatarEncuadrado src={fotoUsuario} encuadre={fotoPosicion ?? null} /> : iniciales(nombreUsuario)}
            </span>
            <span className="sidebar__user-info">
              <span className="sidebar__user-role">USUARIO ACTUAL</span>
              <span className="sidebar__user-name">{nombreUsuario}</span>
            </span>
            <Icono nombre="chevron" className="sidebar__user-arrow" />
          </button>
        </div>
      </aside>
    </>
  );
}
