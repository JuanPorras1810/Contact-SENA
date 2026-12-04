export type Rol = "supervisor" | "agente";
export interface UsuarioSesion {
    id: string;
    rol: Rol;
    idTipoDocumento: number;
    idBarrio: number;
    idMunicipio: number;
    idDepartamento: number;
    nombre: string;
    correo: string;
    direccion: string;
    telefono: string;
    telefonoAlternativo: string | null;
    foto: string | null;
    fotoPosicion: string | null;
}
export interface FilaCliente {
    id: number;
    idTipoDocumento: number | null;
    idBarrio: number | null;
    idMunicipio: number | null;
    idDepartamento: number | null;
    documento: string | null;
    nombre: string | null;
    correo: string | null;
    idCampana: number;
    telefono: string;
    telefonoAlternativo: string | null;
    direccion: string | null;
    observacion: string | null;
    campana: string;
}
export interface ClienteAsignado {
    idAsignacion: number;
    id: number;
    idExternoCliente: string | null;
    nombre: string | null;
    telefono: string;
    telefonoAlternativo: string | null;
    correo: string | null;
    direccion: string | null;
    barrio: string | null;
    municipio: string | null;
    departamento: string | null;
    observacion: string | null;
    campana: string;
    idCampana: number;
    pdfCampana: string | null;
    atendido: boolean;
    fechaAsignacion: string;
    tipificacion: string | null;
    duracion: string | null;
    ultimaObservacionInteraccion: string | null;
}
export interface FilaCampana {
    id: number;
    nombre: string;
    fechaInicio: string;
    fechaFin: string;
    urlArchivo: string | null;
    conteoTipificaciones: number;
}
export interface TipificacionCampana {
    id: number;
    nombre: string;
    idEstado: number;
    estado: string;
}
export interface FilaAsesor {
    id: string;
    idTipoDocumento: number;
    idBarrio: number;
    idMunicipio: number | null;
    idDepartamento: number | null;
    nombre: string;
    correo: string;
    telefono: string;
    telefonoAlternativo: string | null;
    direccion: string;
    foto: string | null;
    idAsignacion: number | null;
    idCampana: number | null;
    campana: string | null;
}
export interface FilaTipificacion {
    id: number;
    nombre: string;
    idEstado: number;
    estado: string;
    conteoUso: number;
}
export interface CasoAgente {
    id: number;
    observacion: string;
    fechaRellamada: string | null;
    cerrado: boolean;
    idCliente: number;
    idExternoCliente: string | null;
    nombreCliente: string | null;
    telefono: string;
    telefonoAlternativo: string | null;
    correo: string | null;
    direccion: string | null;
    barrio: string | null;
    municipio: string | null;
    departamento: string | null;
    observacionCliente: string | null;
    idCampana: number;
    campana: string;
    pdfCampana: string | null;
}
export interface InteraccionHoy {
    id: number;
    idCliente: number;
    nombreCliente: string | null;
    idCampana: number;
    campana: string;
    canal: string;
    tipificacion: string;
    observacion: string;
    duracion: string;
    estado: string;
}
export interface FilaTrazabilidad {
    id: number;
    fecha: string;
    horaInicio: string;
    horaFin: string;
    duracion: string;
    tipificacion: string;
    estado: string;
    observacion: string;
    agente: string;
    documentoAgente?: string;
    fotoAgente?: string | null;
}
export interface ContactoHistorial {
    id: number;
    fecha: string;
    motivo: string;
    campana: string;
    observacion: string;
    duracion: string;
    idCliente: number;
    nombreCliente: string | null;
    idCampana: number;
    tipificacion: string;
    estado: string;
    idAgente: string;
    agente: string;
    fotoAgente?: string | null;
}
export interface CasoHistorial {
    id: number;
    fechaInicio: string;
    fechaFin: string | null;
    casoCerrado: boolean;
    ultimaObservacion: string | null;
    tipificacion: string | null;
    campana: string;
    idAgente: string;
    agente: string;
    fotoAgente?: string | null;
    idCliente: number;
    nombreCliente: string | null;
    idCampana: number;
}
export interface FilaIndicador {
    fecha: string;
    idAgente: string;
    agente: string;
    fotoAgente?: string | null;
    llamadas: number;
    contactos: number;
    efectivas: number;
    enProceso: number;
    sinGestionar: number;
    segundosConversacion: number;
    segundosTmo: number;
    segundosAdherencia: number;
    casosCerrados: number;
    casosSeguimiento: number;
    tipificaciones: Array<{
        fecha: string;
        idAgente: string;
        nombre: string;
        efectivas: number;
        enProceso: number;
        sinGestionar: number;
    }>;
}
export interface FilaTiempo {
    codigo: number;
    idUsuario: string;
    nombre: string;
    foto: string | null;
    iniciadoEn: string;
    finalizadoEn: string | null;
    tiempoTotal: string | null;
    tiempoPausa: string | null;
    fecha: string | null;
    horaInicio: string | null;
    horaFin: string | null;
    activo: boolean;
}
export type EstadoAgentePanel = "En línea" | "En pausa" | "Desconectado";
export interface FilaAgentePanel {
    id: string;
    nombre: string;
    foto: string | null;
    fotoPosicion: string | null;
    iniciadoEn: string | null;
    tiempoPausa: string;
    pausado: boolean;
    pausaIniciadaEn: string | null;
    estado: EstadoAgentePanel;
}
export interface FilaSesionAgente {
    codigo: number;
    iniciadoEn: string;
    finalizadoEn: string | null;
    tiempoTotal: string | null;
    tiempoPausa: string;
}
export interface DatosPanel {
    agentes: FilaAgentePanel[];
    casos: Array<{
        id: number;
        creadoEn: string;
        idInteraccion: number;
        agente: string;
        documentoAgente: string;
        fotoAgente: string | null;
        idCliente: number;
        nombreCliente: string | null;
        tipificacion: string;
    }>;
    actividades: Array<{
        id: number;
        agente: string;
        documentoAgente: string;
        fotoAgente: string | null;
        idCliente: number;
        nombreCliente: string | null;
        campana: string;
        tipificacion: string;
    }>;
    metricas: {
        totalAgentes: number;
        agentesConectados: number;
        casosAbiertos: number;
        actividadesHoy: number;
    };
}
//# sourceMappingURL=entities.d.ts.map