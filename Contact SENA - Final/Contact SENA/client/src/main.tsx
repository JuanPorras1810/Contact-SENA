// Punto de entrada del cliente React
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import Aplicacion from "./Aplicacion";
import { ProveedorAutenticacion } from "./context/ContextoAutenticacion";
import "./styles/global.css";
import "./styles/layout.css";
import "./styles/components.css";
import "./styles/pages.css";

// Contenedor raíz de la aplicación
const raiz = document.getElementById("root");

if (raiz) {
  createRoot(raiz).render(
    <BrowserRouter>
      <ProveedorAutenticacion>
        <Aplicacion />
      </ProveedorAutenticacion>
    </BrowserRouter>,
  );
}
