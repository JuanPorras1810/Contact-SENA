// Dependencias del módulo
import { useEffect, useRef, useState } from "react";
import { calcularRecorte, parsearEncuadre } from "../../lib/formato";

// Valores de encuadre de la foto
export interface EncuadreAvatar {
  x: number;
  y: number;
  zoom: number;
}

// Muestra una foto recortada en círculo con el encuadre guardado
export function AvatarEncuadrado({ src, encuadre }: { src: string; encuadre?: string | null }) {
  // Dimensiones naturales de la imagen cargada
  const [natural, setNatural] = useState<{ ancho: number; alto: number } | null>(null);
  // Tamaño del contenedor para calcular la cobertura
  const [tamano, setTamano] = useState(0);
  const refContenedor = useRef<HTMLDivElement>(null);
  const refImagen = useRef<HTMLImageElement>(null);
  const [x, y, zoom] = parsearEncuadre(encuadre);

  // Sincroniza la medida cuando cambia la foto, incluso si ya estaba en caché
  useEffect(() => {
    const imagen = refImagen.current;
    if (!imagen) return;
    setNatural(
      imagen.complete && imagen.naturalWidth > 0
        ? { ancho: imagen.naturalWidth, alto: imagen.naturalHeight }
        : null,
    );
  }, [src]);

  // Mide el contenedor al montar y cuando cambia de tamaño
  useEffect(() => {
    const nodo = refContenedor.current;
    if (!nodo) return;
    const medir = (): void => setTamano(nodo.clientWidth);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);

  // Tamaño y desplazamiento de la foto dentro del contenedor
  const recorte = natural && tamano ? calcularRecorte(natural, tamano, x, y, zoom) : null;

  return (
    <div ref={refContenedor} className={`avatar-encuadrado${natural ? " avatar-encuadrado--cargada" : ""}`}>
      <img
        ref={refImagen}
        src={src}
        alt=""
        draggable={false}
        onLoad={(evento) => setNatural({ ancho: evento.currentTarget.naturalWidth, alto: evento.currentTarget.naturalHeight })}
        style={{
          width: recorte?.ancho ?? 0,
          height: recorte?.alto ?? 0,
          transform: `translate(calc(-50% + ${recorte?.desplazamientoX ?? 0}px), calc(-50% + ${recorte?.desplazamientoY ?? 0}px))`,
        }}
      />
    </div>
  );
}
