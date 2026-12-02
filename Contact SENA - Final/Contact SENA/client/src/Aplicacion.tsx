// Dependencias del módulo
import { Navigate, Route, Routes } from "react-router-dom";
import { MarcoAplicacion } from "./components/layouts/MarcoAplicacion";
import { PaginaInicioSesion } from "./pages/PaginaInicioSesion";
import { PaginaCampanas } from "./pages/supervisor/PaginaCampanas";
import { PaginaAsesores } from "./pages/supervisor/PaginaAsesores";
import { PaginaClientes } from "./pages/supervisor/PaginaClientes";
import { PaginaHistorial as PaginaHistorialSupervisor } from "./pages/supervisor/PaginaHistorial";
import { PaginaIndicadores } from "./pages/supervisor/PaginaIndicadores";
import { PaginaPanel } from "./pages/supervisor/PaginaPanel";
import { PaginaTiempos as PaginaTiemposSupervisor } from "./pages/supervisor/PaginaTiempos";
import { PaginaTipificaciones } from "./pages/supervisor/PaginaTipificaciones";
import { PaginaContactos } from "./pages/agent/PaginaContactos";
import { PaginaHistorial as PaginaHistorialAgente } from "./pages/agent/PaginaHistorial";
import { PaginaTiempos as PaginaTiemposAgente } from "./pages/agent/PaginaTiempos";

// Rutas de la aplicación con protección por rol
export default function Aplicacion() {
  return (
    <Routes>
      <Route path="/" element={<PaginaInicioSesion />} />
      <Route path="/supervisor" element={<MarcoAplicacion rol="supervisor" />}>
        <Route index element={<PaginaPanel />} />
        <Route path="asesores" element={<PaginaAsesores />} />
        <Route path="clientes" element={<PaginaClientes />} />
        <Route path="campanas" element={<PaginaCampanas />} />
        <Route path="tipificaciones" element={<PaginaTipificaciones />} />
        <Route path="indicadores" element={<PaginaIndicadores />} />
        <Route path="tiempos" element={<PaginaTiemposSupervisor />} />
        <Route path="historial" element={<PaginaHistorialSupervisor />} />
      </Route>
      <Route path="/agente" element={<MarcoAplicacion rol="agente" />}>
        <Route index element={<PaginaContactos />} />
        <Route path="tiempos" element={<PaginaTiemposAgente />} />
        <Route path="historial" element={<PaginaHistorialAgente />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
