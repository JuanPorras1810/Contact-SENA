// Dependencias del módulo
import { useEffect, useRef, useState, type KeyboardEvent as EventoTeclado, type PointerEvent as EventoPuntero } from "react";
import { calcularRecorte, parsearEncuadre } from "../../lib/formato";
import type { EncuadreAvatar } from "./AvatarEncuadrado";

// Limita un número entre un mínimo y un máximo
const acotar = (valor: number, minimo: number, maximo: number): number => Math.min(maximo, Math.max(minimo, valor));

// Puntos de la máscara que acercan o alejan la foto
const MANGO_ZOOM = ["arriba", "derecha", "abajo", "izquierda"] as const;

// Editor de la foto de perfil con máscara circular y zoom por arrastre
export function EditorFotoPerfil({
  src,
  encuadre,
  alCambiar,
  className,
}: {
  src: string;
  encuadre?: string | null;
  alCambiar: (valor: EncuadreAvatar) => void;
  className?: string;
}) {
  // Dimensiones naturales de la imagen cargada
  const [natural, setNatural] = useState<{ ancho: number; alto: number } | null>(null);
  // Tamaño del escenario para calcular la cobertura
  const [tamano, setTamano] = useState(0);
  const refEscenario = useRef<HTMLDivElement>(null);
  const refImagen = useRef<HTMLImageElement>(null);
  // Gesto activo: mover la foto o arrastrar un punto de zoom
  const gesto = useRef<
    | { modo: "mover"; x: number; y: number; encuadre: EncuadreAvatar }
    | { modo: "zoom"; distancia: number; encuadre: EncuadreAvatar }
    | null
  >(null);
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

  // Mide el escenario al montar y cuando cambia de tamaño
  useEffect(() => {
    const nodo = refEscenario.current;
    if (!nodo) return;
    const medir = (): void => setTamano(nodo.clientWidth);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);

  // Tamaño y desplazamiento de la foto dentro del escenario
  const recorte = natural && tamano ? calcularRecorte(natural, tamano, x, y, zoom) : null;
  const ancho = recorte?.ancho ?? 0;
  const alto = recorte?.alto ?? 0;
  const maxX = recorte?.maxX ?? 0;
  const maxY = recorte?.maxY ?? 0;

  // Centro del escenario, usado por el gesto de zoom
  const centro = (): { x: number; y: number } | null => {
    const caja = refEscenario.current?.getBoundingClientRect();
    return caja ? { x: caja.left + caja.width / 2, y: caja.top + caja.height / 2 } : null;
  };

  // Inicia el arrastre de la foto
  const iniciarMover = (evento: EventoPuntero<HTMLDivElement>): void => {
    if (!recorte) return;
    evento.preventDefault();
    gesto.current = { modo: "mover", x: evento.clientX, y: evento.clientY, encuadre: { x, y, zoom } };
    evento.currentTarget.setPointerCapture(evento.pointerId);
  };

  // Inicia el gesto de zoom desde un punto de la máscara
  const iniciarZoom = (evento: EventoPuntero<HTMLDivElement>): void => {
    if (!recorte) return;
    evento.preventDefault();
    evento.stopPropagation();
    const eje = centro();
    if (!eje) return;
    gesto.current = {
      modo: "zoom",
      distancia: Math.hypot(evento.clientX - eje.x, evento.clientY - eje.y),
      encuadre: { x, y, zoom },
    };
    evento.currentTarget.setPointerCapture(evento.pointerId);
  };

  // Cambia el zoom acotando el desplazamiento a los nuevos límites
  const aplicarZoom = (valor: number): void => {
    if (!natural || !tamano) return;
    const nuevo = acotar(valor, 1, 3);
    const nuevoRecorte = calcularRecorte(natural, tamano, x, y, nuevo);
    alCambiar({
      x: acotar(x, -nuevoRecorte.maxX, nuevoRecorte.maxX),
      y: acotar(y, -nuevoRecorte.maxY, nuevoRecorte.maxY),
      zoom: nuevo,
    });
  };

  // Aplica el movimiento del puntero según el gesto activo
  const moverGesto = (evento: EventoPuntero<HTMLDivElement>): void => {
    const actual = gesto.current;
    if (!actual) return;
    if (actual.modo === "mover") {
      const dx = evento.clientX - actual.x;
      const dy = evento.clientY - actual.y;
      alCambiar({
        x: maxX > 0 && ancho > 0 ? acotar(actual.encuadre.x + (dx / ancho) * 100, -maxX, maxX) : 0,
        y: maxY > 0 && alto > 0 ? acotar(actual.encuadre.y + (dy / alto) * 100, -maxY, maxY) : 0,
        zoom: actual.encuadre.zoom,
      });
      return;
    }
    const eje = centro();
    if (!eje) return;
    const distancia = Math.hypot(evento.clientX - eje.x, evento.clientY - eje.y);
    const factor = actual.distancia > 0 ? distancia / actual.distancia : 1;
    aplicarZoom(actual.encuadre.zoom * factor);
  };

  // Finaliza el gesto activo
  const soltarGesto = (): void => {
    gesto.current = null;
  };

  // Acerca o aleja con el teclado
  const alTeclar = (evento: EventoTeclado<HTMLDivElement>): void => {
    if (evento.key !== "+" && evento.key !== "-") return;
    evento.preventDefault();
    aplicarZoom(zoom * (evento.key === "+" ? 1.1 : 0.9));
  };

  return (
    <div
      ref={refEscenario}
      className={`foto-editor${natural ? " foto-editor--cargado" : ""}${className ? ` ${className}` : ""}`}
      role="group"
      tabIndex={0}
      aria-label="Editor de foto de perfil. Arrastra la foto para encuadrarla y usa los puntos o las teclas más y menos para el zoom."
      onPointerDown={iniciarMover}
      onPointerMove={moverGesto}
      onPointerUp={soltarGesto}
      onPointerCancel={soltarGesto}
      onKeyDown={alTeclar}
    >
      <img
        ref={refImagen}
        className="foto-editor__imagen"
        src={src}
        alt=""
        draggable={false}
        onLoad={(evento) => setNatural({ ancho: evento.currentTarget.naturalWidth, alto: evento.currentTarget.naturalHeight })}
        style={{
          width: ancho,
          height: alto,
          transform: `translate(calc(-50% + ${recorte?.desplazamientoX ?? 0}px), calc(-50% + ${recorte?.desplazamientoY ?? 0}px))`,
        }}
      />
      {/* Máscara circular que oscurece lo que queda fuera del avatar */}
      <div className="foto-editor__mascara" aria-hidden="true" />
      {/* Puntos que acercan o alejan la foto */}
      {MANGO_ZOOM.map((posicion) => (
        <div
          key={posicion}
          className={`foto-editor__mango foto-editor__mango--${posicion}`}
          role="button"
          aria-label="Ajustar zoom"
          onPointerDown={iniciarZoom}
          onPointerMove={moverGesto}
          onPointerUp={soltarGesto}
          onPointerCancel={soltarGesto}
        />
      ))}
    </div>
  );
}
