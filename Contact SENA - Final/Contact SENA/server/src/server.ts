import { aplicacion } from "./app";
import { verificarBaseDatos, asegurarEsquemaOperativo } from "./config/database";
import { env } from "./config/env";

// Inicia el servidor después de validar la base de datos
const inicio = async (): Promise<void> => {
  await verificarBaseDatos();
  await asegurarEsquemaOperativo();
  aplicacion.listen(env.puerto, () => {
    console.log(`Contact SENA escuchando en http://localhost:${env.puerto}`);
  });
};

// Arranque controlado con salida en caso de error
inicio().catch((error: unknown) => {
  console.error("No se pudo inicializar el servidor:", error);
  process.exitCode = 1;
});
