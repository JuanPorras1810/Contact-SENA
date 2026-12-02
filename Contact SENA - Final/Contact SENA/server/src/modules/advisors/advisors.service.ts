import type { FilaAsesor, EntradaCrearAsesor, EntradaActualizarAsesor } from "shared";
import { grupoConexiones, consultarFilas } from "../../config/database";
import { ErrorHttp } from "../../middlewares/error";
import { cifrarContrasenaAgente } from "../auth/auth.service";

// Lista los asesores con su asignación de campaña
export const listarAsesores = async (): Promise<FilaAsesor[]> =>
  consultarFilas<FilaAsesor>(
    `SELECT a.idAge AS id, a.idTipDocAge AS idTipoDocumento, a.idBarAge AS idBarrio,
            b.idMunBar AS idMunicipio, m.idDepMun AS idDepartamento, a.nomAge AS nombre,
            a.emaAge AS correo, a.telAge AS telefono, a.telAltAge AS telefonoAlternativo, a.dirAge AS direccion, a.fotAge AS foto,
            ba.conAse AS idAsignacion, c.codCam AS idCampana, c.nomCam AS campana
     FROM agente a
     LEFT JOIN barrio b ON b.idBar = a.idBarAge
     LEFT JOIN municipio m ON m.idMun = b.idMunBar
     LEFT JOIN baseDatosAsesor ba ON ba.idAgeAse = a.idAge
     LEFT JOIN campana c ON c.codCam = ba.codCamAse
     ORDER BY CAST(a.idAge AS UNSIGNED) DESC, a.idAge DESC, ba.conAse IS NULL, ba.conAse`,
  );

// Crea un asesor con contraseña cifrada
export const crearAsesor = async (entrada: EntradaCrearAsesor): Promise<EntradaCrearAsesor> => {
  const existente = await consultarFilas<{ idAge: string }>("SELECT idAge FROM agente WHERE idAge = ?", [entrada.id]);
  if (existente.length) throw new ErrorHttp(409, "Ya existe un asesor con ese documento");
  await grupoConexiones.query(
    `INSERT INTO agente
       (idAge, idTipDocAge, idBarAge, nomAge, emaAge, dirAge, telAge, telAltAge, conAge, fotAge)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      entrada.id,
      entrada.idTipoDocumento,
      entrada.idBarrio,
      entrada.nombre,
      entrada.correo,
      entrada.direccion,
      entrada.telefono,
      entrada.telefonoAlternativo ?? null,
      await cifrarContrasenaAgente(entrada.contrasena),
      entrada.foto ?? null,
    ],
  );
  return entrada;
};

// Actualiza los datos de un asesor existente
export const actualizarAsesor = async (id: string, entrada: EntradaActualizarAsesor): Promise<EntradaActualizarAsesor & { id: string }> => {
  const columnas: Record<string, string> = {
    idTipoDocumento: "idTipDocAge",
    idBarrio: "idBarAge",
    nombre: "nomAge",
    correo: "emaAge",
    direccion: "dirAge",
    telefono: "telAge",
    telefonoAlternativo: "telAltAge",
    foto: "fotAge",
  };
  // Acumula los campos y valores a actualizar
  const actualizaciones: string[] = [];
  const valores: unknown[] = [];
  for (const [clave, columna] of Object.entries(columnas)) {
    const valor = entrada[clave as keyof EntradaActualizarAsesor];
    if (valor !== undefined && valor !== "") {
      actualizaciones.push(`${columna} = ?`);
      valores.push(valor ?? null);
    }
  }
  if (entrada.contrasena) {
    actualizaciones.push("conAge = ?");
    valores.push(await cifrarContrasenaAgente(entrada.contrasena));
  }
  if (actualizaciones.length) {
    valores.push(id);
    const [resultado] = await grupoConexiones.query(`UPDATE agente SET ${actualizaciones.join(", ")} WHERE idAge = ?`, valores);
    if (!(resultado as { affectedRows: number }).affectedRows) throw new ErrorHttp(404, "El asesor no existe");
  }
  return { id, ...entrada };
};
