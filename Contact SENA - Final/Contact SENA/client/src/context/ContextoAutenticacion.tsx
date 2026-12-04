// Dependencias del módulo
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { EntradaInicioSesion, UsuarioSesion } from "shared";
import { api } from "../lib/api";

// Estado de pausa reportado por el servidor
export interface EstadoPausa {
  pausado: boolean;
  tiempoPausa: string;
  pausaIniciadaEn: string | null;
}

// Contrato del contexto de autenticación
interface ValorContextoAutenticacion {
  usuario: UsuarioSesion | null;
  cargando: boolean;
  pausa: EstadoPausa;
  iniciarSesion: (entrada: EntradaInicioSesion) => Promise<void>;
  cerrarSesion: () => Promise<void>;
  actualizarPerfil: () => Promise<void>;
  alternarPausa: () => Promise<void>;
  rutaInicio: string;
}

// Contexto compartido por toda la aplicación
const ContextoAutenticacion = createContext<ValorContextoAutenticacion | null>(null);

// Estado inicial de pausa
const pausaInicial: EstadoPausa = { pausado: false, tiempoPausa: "00:00:00", pausaIniciadaEn: null };

// Proveedor de sesión, perfil y pausa
export function ProveedorAutenticacion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [pausa, setPausa] = useState<EstadoPausa>(pausaInicial);

  // Consulta el estado de pausa del usuario autenticado
  const cargarPausa = useCallback(async (): Promise<void> => {
    try {
      const estado = await api.get<EstadoPausa>("/api/auth/pause");
      setPausa(estado);
    } catch {
      setPausa(pausaInicial);
    }
  }, []);

  // Restaura la sesión al recargar la aplicación
  useEffect(() => {
    let activo = true;
    const restaurar = async (): Promise<void> => {
      try {
        const carga = await api.get<{ usuario: UsuarioSesion }>("/api/auth/session");
        if (!activo) return;
        setUsuario(carga.usuario);
        await cargarPausa();
      } catch {
        if (activo) setUsuario(null);
      } finally {
        if (activo) setCargando(false);
      }
    };
    void restaurar();
    return () => {
      activo = false;
    };
  }, [cargarPausa]);

  // Inicia sesión y carga el estado de pausa
  const iniciarSesion = useCallback(
    async (entrada: EntradaInicioSesion): Promise<void> => {
      const carga = await api.post<{ usuario: UsuarioSesion }>("/api/auth/login", entrada);
      setUsuario(carga.usuario);
      await cargarPausa();
    },
    [cargarPausa],
  );

  // Mantiene viva la sesión para que el servidor cierre jornadas abandonadas
  useEffect(() => {
    if (!usuario) return;
    let activo = true;
    // Envía la señal de actividad al servidor
    const enviarLatido = (): void => {
      if (!activo) return;
      void api.post("/api/auth/heartbeat").catch(() => {});
    };
    enviarLatido();
    const temporizador = window.setInterval(enviarLatido, 60_000);
    // Renueva la actividad al volver a la pestaña
    const alVolver = (): void => {
      if (document.visibilityState === "visible") enviarLatido();
    };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("focus", enviarLatido);
    return () => {
      activo = false;
      window.clearInterval(temporizador);
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("focus", enviarLatido);
    };
  }, [usuario]);

  // Cierra la sesión activa
  const cerrarSesion = useCallback(async (): Promise<void> => {
    if (usuario) await api.post("/api/auth/logout", { id: usuario.id, rol: usuario.rol });
    setUsuario(null);
    setPausa(pausaInicial);
  }, [usuario]);

  // Refresca los datos del perfil autenticado
  const actualizarPerfil = useCallback(async (): Promise<void> => {
    const carga = await api.get<{ usuario: UsuarioSesion }>("/api/auth/session");
    setUsuario(carga.usuario);
  }, []);

  // Alterna el estado de pausa de la jornada
  const alternarPausa = useCallback(async (): Promise<void> => {
    const estado = await api.post<EstadoPausa>("/api/auth/pause", { pausado: !pausa.pausado });
    setPausa(estado);
  }, [pausa.pausado]);

  // Ruta inicial según el rol autenticado
  const rutaInicio = usuario?.rol === "supervisor" ? "/supervisor" : "/agente";

  // Valor memoizado del contexto
  const valor = useMemo<ValorContextoAutenticacion>(
    () => ({ usuario, cargando, pausa, iniciarSesion, cerrarSesion, actualizarPerfil, alternarPausa, rutaInicio }),
    [usuario, cargando, pausa, iniciarSesion, cerrarSesion, actualizarPerfil, alternarPausa, rutaInicio],
  );

  return <ContextoAutenticacion.Provider value={valor}>{children}</ContextoAutenticacion.Provider>;
}

// Hook de acceso al contexto de autenticación
export function useAutenticacion(): ValorContextoAutenticacion {
  const contexto = useContext(ContextoAutenticacion);
  if (!contexto) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return contexto;
}
