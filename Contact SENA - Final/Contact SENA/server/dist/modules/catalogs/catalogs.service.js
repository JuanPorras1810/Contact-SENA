import { consultarFilas } from "../../config/database";
// Obtiene departamentos, municipios y barrios
export const obtenerGeografia = async () => {
    const departamentos = await consultarFilas("SELECT idDep AS id, nomDep AS nombre FROM departamento ORDER BY nomDep");
    // Consulta los municipios
    const municipios = await consultarFilas("SELECT idMun AS id, idDepMun AS idDepartamento, nomMun AS nombre FROM municipio ORDER BY nomMun");
    // Consulta los barrios
    const barrios = await consultarFilas("SELECT idBar AS id, idMunBar AS idMunicipio, nomBar AS nombre FROM barrio ORDER BY nomBar");
    return { departamentos, municipios, barrios };
};
// Obtiene tipos de documento y campañas operativas
export const obtenerCatalogosOperativos = async () => {
    const tiposDocumento = await consultarFilas("SELECT idTipDoc AS id, nomTipDoc AS nombre FROM tipoDocumento ORDER BY idTipDoc");
    // Consulta las campañas disponibles
    const campanas = await consultarFilas("SELECT codCam AS id, nomCam AS nombre FROM campana ORDER BY nomCam");
    return { tiposDocumento, campanas };
};
//# sourceMappingURL=catalogs.service.js.map