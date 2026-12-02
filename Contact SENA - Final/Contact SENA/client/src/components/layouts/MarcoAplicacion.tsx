// Dependencias del módulo
import { useState } from "react";
import { Navigate, Outlet, useNavigate } from "react-router-dom";
import type { Rol } from "shared";
import { useAutenticacion } from "../../context/ContextoAutenticacion";
import { Icono } from "../ui/Icono";
import { IndicadorCarga } from "../ui/IndicadorCarga";
import { ModalPerfil } from "./ModalPerfil";
import { BarraLateral, type ElementoNavegacion } from "./BarraLateral";

// Menús disponibles por rol
const elementosSupervisor: ElementoNavegacion[] = [
  { to: "/supervisor", etiqueta: "Panel Supervisor", icono: "dashboard", fin: true },
  { to: "/supervisor/asesores", etiqueta: "Asesores", icono: "users" },
  { to: "/supervisor/clientes", etiqueta: "Contactos", icono: "phone" },
  { to: "/supervisor/tipificaciones", etiqueta: "Tipificaciones", icono: "tag" },
  { to: "/supervisor/campanas", etiqueta: "Campañas", icono: "folder" },
  { to: "/supervisor/indicadores", etiqueta: "Indicadores", icono: "chart" },
  { to: "/supervisor/tiempos", etiqueta: "Registro de Tiempos", icono: "clock" },
  { to: "/supervisor/historial", etiqueta: "Historial Gestiones", icono: "history" },
];

// Navegación del rol agente
const elementosAgente: ElementoNavegacion[] = [
  { to: "/agente", etiqueta: "Contactos", icono: "phone", fin: true },
  { to: "/agente/tiempos", etiqueta: "Registro de Tiempos", icono: "clock" },
  { to: "/agente/historial", etiqueta: "Historial Gestiones", icono: "history" },
];

// Marco principal con barra lateral, cabecera y contenido
export function MarcoAplicacion({ rol }: { rol: Rol }) {
  const { usuario, cargando, pausa, alternarPausa, cerrarSesion, rutaInicio } = useAutenticacion();
  const navigate = useNavigate();
  const [barraLateralAbierta, setBarraLateralAbierta] = useState(false);
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const [pausando, setPausando] = useState(false);

  if (cargando) return <IndicadorCarga etiqueta="Validando sesión" />;
  if (!usuario) return <Navigate to="/" replace />;
  if (usuario.rol !== rol) return <Navigate to={rutaInicio} replace />;

  // Cierra la sesión y vuelve al inicio
  const salirSesion = async (): Promise<void> => {
    await cerrarSesion();
    navigate("/", { replace: true });
  };

  // Cambia el estado de pausa y conserva los errores en la consola
  const cambiarPausa = async (): Promise<void> => {
    setPausando(true);
    try {
      await alternarPausa();
    } catch (error) {
      console.error(error);
    } finally {
      setPausando(false);
    }
  };

  return (
    <div className="app-shell">
      <BarraLateral
        rol={rol}
        elementos={rol === "supervisor" ? elementosSupervisor : elementosAgente}
        abierto={barraLateralAbierta}
        alNavegar={() => setBarraLateralAbierta(false)}
        nombreUsuario={usuario.nombre}
        fotoUsuario={usuario.foto}
        pausado={pausa.pausado}
        tiempoPausa={pausa.tiempoPausa}
        pausando={pausando}
        alAlternarPausa={() => void cambiarPausa()}
        alAbrirPerfil={() => setPerfilAbierto(true)}
        alSalir={() => void salirSesion()}
      />
      <div className="app-main">
        {/* Barra móvil con acceso al menú y a la pausa */}
        <header className="topbar">
          <button type="button" className="icon-button topbar__menu" onClick={() => setBarraLateralAbierta(true)} aria-label="Abrir menú">
            <Icono nombre="menu" />
          </button>
          <span className="topbar__role">{rol === "supervisor" ? "Supervisor" : "Agente"}</span>
          <div className="topbar__spacer" />
          <button
            type="button"
            className={`pause-button${pausa.pausado ? " pause-button--active" : ""}`}
            onClick={() => void cambiarPausa()}
            disabled={pausando}
          >
            <Icono nombre={pausa.pausado ? "play" : "pause"} />
            <span>{pausa.pausado ? "Reanudar" : "Pausa"}</span>
            {pausa.pausado && <small>{pausa.tiempoPausa}</small>}
          </button>
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
      <ModalPerfil abierto={perfilAbierto} alCerrar={() => setPerfilAbierto(false)} />
    </div>
  );
}
