import { grupoConexiones, consultarFilas, conTransaccion } from "../../config/database";
import { ErrorHttp } from "../../middlewares/error";
// Ejecuta una consulta dentro de una conexión transaccional
const filasConexion = async (conexion, consulta, params = []) => {
    const [filas] = await conexion.query(consulta, params);
    return filas;
};
// Valida que el agente y la campaña existan
const validarAsignacion = async (entrada) => {
    const agentes = await consultarFilas("SELECT idAge FROM agente WHERE idAge = ?", [entrada.idAgente]);
    const campanas = await consultarFilas("SELECT codCam FROM campana WHERE codCam = ?", [entrada.idCampana]);
    if (!agentes.length || !campanas.length)
        throw new ErrorHttp(400, "El agente o la campaña no existen");
};
// Crea una asignación agente-campaña
export const crearAsignacion = async (entrada) => {
    await validarAsignacion(entrada);
    // Verifica si la asignación ya existe
    const existente = await consultarFilas("SELECT conAse FROM baseDatosAsesor WHERE idAgeAse = ? AND codCamAse = ?", [entrada.idAgente, entrada.idCampana]);
    if (existente.length)
        throw new ErrorHttp(409, "La asignación de ese agente y campaña ya está registrada");
    const [resultado] = await grupoConexiones.query("INSERT INTO baseDatosAsesor (idAgeAse, codCamAse) VALUES (?, ?)", [
        entrada.idAgente,
        entrada.idCampana,
    ]);
    return { id: resultado.insertId, ...entrada };
};
// Actualiza una asignación existente
export const actualizarAsignacion = async (id, entrada) => {
    await validarAsignacion(entrada);
    // Verifica duplicados al actualizar
    const duplicado = await consultarFilas("SELECT conAse FROM baseDatosAsesor WHERE idAgeAse = ? AND codCamAse = ? AND conAse <> ?", [entrada.idAgente, entrada.idCampana, id]);
    if (duplicado.length)
        throw new ErrorHttp(409, "El agente ya tiene asignada esa campaña");
    const [resultado] = await grupoConexiones.query("UPDATE baseDatosAsesor SET idAgeAse = ?, codCamAse = ? WHERE conAse = ?", [
        entrada.idAgente,
        entrada.idCampana,
        id,
    ]);
    if (!resultado.affectedRows)
        throw new ErrorHttp(404, "La asignación no existe");
    return { id, ...entrada };
};
// Reequilibra los clientes pendientes entre agentes conectados
export const reequilibrarClientesPendientes = async () => {
    await conTransaccion(async (conexion) => {
        const conectados = await filasConexion(conexion, `SELECT ba.conAse, ba.idAgeAse, ba.codCamAse
       FROM baseDatosAsesor ba INNER JOIN registroAgente r ON r.idAgeRegAge = ba.idAgeAse
       WHERE r.fecHoraCieRegAge IS NULL
       GROUP BY ba.conAse, ba.idAgeAse, ba.codCamAse`);
        // Obtiene los clientes pendientes con su asignación
        const clientes = await filasConexion(conexion, `SELECT c.conCli, c.codCamCli, al.codAsi, al.conAseAsi
       FROM baseDatosCliente c
       LEFT JOIN asignacionLlamada al ON al.conCliAsi = c.conCli AND (al.conAteAsi = 0 OR al.conAteAsi IS NULL)
       WHERE ((al.codAsi IS NULL AND NOT EXISTS (
                SELECT 1 FROM asignacionLlamada done WHERE done.conCliAsi = c.conCli AND done.conAteAsi = 1))
              OR (al.codAsi IS NOT NULL AND NOT EXISTS (
                SELECT 1 FROM baseDatosAsesor ba2 INNER JOIN registroAgente r2 ON r2.idAgeRegAge = ba2.idAgeAse
                WHERE ba2.conAse = al.conAseAsi AND r2.fecHoraCieRegAge IS NULL)))`);
        // Agrupa los asesores conectados por campaña
        const porCampana = new Map();
        for (const agente of conectados) {
            const lista = porCampana.get(agente.codCamAse) ?? [];
            lista.push({ conAse: agente.conAse, cargar: 0 });
            porCampana.set(agente.codCamAse, lista);
        }
        // Cuenta las asignaciones activas por asesor
        const cargas = await filasConexion(conexion, `SELECT al.conAseAsi AS idAsignacion, COUNT(*) AS total
       FROM asignacionLlamada al
       INNER JOIN baseDatosAsesor ba ON ba.conAse = al.conAseAsi
       INNER JOIN registroAgente r ON r.idAgeRegAge = ba.idAgeAse AND r.fecHoraCieRegAge IS NULL
       WHERE al.conAteAsi = 0 OR al.conAteAsi IS NULL GROUP BY al.conAseAsi`);
        for (const elemento of cargas) {
            for (const agente of conectados) {
                if (agente.conAse === elemento.idAsignacion) {
                    const lista = porCampana.get(agente.codCamAse) ?? [];
                    const objetivo = lista.find((registro) => registro.conAse === agente.conAse);
                    if (objetivo)
                        objetivo.cargar = Number(elemento.total);
                }
            }
        }
        for (const cliente of clientes) {
            const candidatos = porCampana.get(cliente.codCamCli) ?? [];
            if (!candidatos.length)
                continue;
            // Elige al asesor con menor carga
            const objetivo = candidatos.reduce((menor, elemento) => (elemento.cargar < menor.cargar ? elemento : menor), candidatos[0]);
            if (cliente.codAsi) {
                await conexion.query("UPDATE asignacionLlamada SET conAseAsi = ?, fecAsi = CURDATE() WHERE codAsi = ?", [
                    objetivo.conAse,
                    cliente.codAsi,
                ]);
            }
            else {
                await conexion.query("INSERT INTO asignacionLlamada (conAseAsi, conCliAsi, fecAsi, conAteAsi) VALUES (?, ?, CURDATE(), 0)", [
                    objetivo.conAse,
                    cliente.conCli,
                ]);
            }
            objetivo.cargar += 1;
        }
    });
};
//# sourceMappingURL=assignments.service.js.map