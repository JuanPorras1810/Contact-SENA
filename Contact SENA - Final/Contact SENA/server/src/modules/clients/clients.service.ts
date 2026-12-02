import type { ClienteAsignado, FilaCliente, EntradaCrearCliente, FilaCsvCliente } from "shared";
import { grupoConexiones, consultarFilas, conTransaccion } from "../../config/database";
import { ErrorHttp } from "../../middlewares/error";

// Lista todos los clientes con su campaña
export const listarClientes = async (): Promise<FilaCliente[]> =>
  consultarFilas<FilaCliente>(
    `SELECT c.conCli AS id, c.idTipDoCli AS idTipoDocumento, c.idBarCli AS idBarrio,
            b.idMunBar AS idMunicipio, m.idDepMun AS idDepartamento, c.idCli AS documento,
            c.nomCli AS nombre, c.emaCli AS correo, c.codCamCli AS idCampana,
            c.telCli AS telefono, c.telAltCli AS telefonoAlternativo, c.dirCli AS direccion,
            c.obsCli AS observacion, ca.nomCam AS campana
     FROM baseDatosCliente c
     INNER JOIN campana ca ON ca.codCam = c.codCamCli
     LEFT JOIN barrio b ON b.idBar = c.idBarCli
     LEFT JOIN municipio m ON m.idMun = b.idMunBar
     ORDER BY c.conCli DESC`,
  );

// Lista los clientes pendientes asignados a un agente
export const listarClientesAsignados = async (idAgente: string): Promise<ClienteAsignado[]> =>
  consultarFilas<ClienteAsignado>(
    `SELECT al.codAsi AS idAsignacion, c.conCli AS id, c.idCli AS idExternoCliente, c.nomCli AS nombre,
            c.telCli AS telefono, c.telAltCli AS telefonoAlternativo, c.emaCli AS correo, c.dirCli AS direccion,
            b.nomBar AS barrio, m.nomMun AS municipio, d.nomDep AS departamento, c.obsCli AS observacion,
            ca.nomCam AS campana, c.codCamCli AS idCampana, ca.proCam AS pdfCampana,
            al.conAteAsi AS atendido, al.fecAsi AS fechaAsignacion, t.nomTip AS tipificacion,
            i.tieProInt AS duracion, i.obsInt AS ultimaObservacionInteraccion
     FROM asignacionLlamada al
     INNER JOIN baseDatosAsesor ba ON ba.conAse = al.conAseAsi
     INNER JOIN baseDatosCliente c ON c.conCli = al.conCliAsi
     INNER JOIN campana ca ON ca.codCam = c.codCamCli
     LEFT JOIN interaccion i ON i.codInt = (
       SELECT latest.codInt FROM interaccion latest
       WHERE latest.conAseInt = al.conAseAsi AND latest.conCliInt = al.conCliAsi AND latest.fecInt = CURDATE()
       ORDER BY latest.codInt DESC LIMIT 1
     )
     LEFT JOIN tipificacion t ON t.codTip = i.codTipInt
     LEFT JOIN barrio b ON c.idBarCli = b.idBar
     LEFT JOIN municipio m ON b.idMunBar = m.idMun
     LEFT JOIN departamento d ON m.idDepMun = d.idDep
     WHERE ba.idAgeAse = ? AND (al.conAteAsi = 0 OR al.conAteAsi IS NULL)
     ORDER BY al.fecAsi ASC, al.codAsi ASC`,
    [idAgente],
  );

// Crea un cliente individual
export const crearCliente = async (entrada: EntradaCrearCliente): Promise<EntradaCrearCliente & { id: number }> => {
  const [resultado] = await grupoConexiones.query(
    `INSERT INTO baseDatosCliente
       (idTipDoCli, idBarCli, codCamCli, idCli, nomCli, emaCli, dirCli, telCli, telAltCli, obsCli)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      entrada.idTipoDocumento ?? null,
      entrada.idBarrio ?? null,
      entrada.idCampana,
      entrada.documento ?? null,
      entrada.nombre ?? null,
      entrada.correo ?? null,
      entrada.direccion ?? null,
      entrada.telefono,
      entrada.telefonoAlternativo ?? null,
      entrada.observacion ?? null,
    ],
  );
  return { id: (resultado as { insertId: number }).insertId, ...entrada };
};

// Inserta varios clientes dentro de una transacción
export const crearClientesMasivo = async (clientes: FilaCsvCliente[]): Promise<number> =>
  conTransaccion(async (conexion) => {
    for (const cliente of clientes) {
      await conexion.query(
        `INSERT INTO baseDatosCliente
           (idTipDoCli, idBarCli, codCamCli, idCli, nomCli, emaCli, dirCli, telCli, telAltCli, obsCli)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          cliente.idTipoDocumento,
          null,
          cliente.idCampana,
          cliente.documento,
          cliente.nombre,
          cliente.correo,
          cliente.direccion,
          cliente.telefono,
          cliente.telefonoAlternativo,
          cliente.observacion,
        ],
      );
    }
    return clientes.length;
  });

// Actualiza un cliente existente
export const actualizarCliente = async (id: number, entrada: EntradaCrearCliente): Promise<EntradaCrearCliente & { id: number }> => {
  const [resultado] = await grupoConexiones.query(
    `UPDATE baseDatosCliente SET idTipDoCli = ?, idBarCli = ?, idCli = ?, nomCli = ?, emaCli = ?,
       dirCli = ?, telCli = ?, telAltCli = ?, obsCli = ? WHERE conCli = ?`,
    [
      entrada.idTipoDocumento ?? null,
      entrada.idBarrio ?? null,
      entrada.documento ?? null,
      entrada.nombre ?? null,
      entrada.correo ?? null,
      entrada.direccion ?? null,
      entrada.telefono,
      entrada.telefonoAlternativo ?? null,
      entrada.observacion ?? null,
      id,
    ],
  );
  if (!(resultado as { affectedRows: number }).affectedRows) throw new ErrorHttp(404, "El cliente no existe");
  return { id, ...entrada };
};

// Busca una campaña por nombre exacto
export const buscarCampanaPorNombre = async (nombre: string): Promise<number | null> => {
  const filas = await consultarFilas<{ codCam: number }>("SELECT codCam FROM campana WHERE nomCam = ? LIMIT 1", [nombre]);
  return filas[0]?.codCam ?? null;
};

// Busca un tipo de documento por nombre exacto
export const buscarTipoDocumentoPorNombre = async (nombre: string): Promise<number | null> => {
  const filas = await consultarFilas<{ idTipDoc: number }>("SELECT idTipDoc FROM tipoDocumento WHERE nomTipDoc = ? LIMIT 1", [
    nombre,
  ]);
  return filas[0]?.idTipDoc ?? null;
};
