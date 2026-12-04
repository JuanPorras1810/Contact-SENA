import mysql, { type PoolConnection } from "mysql2/promise";
import { env } from "./env";

// Permite recuperar la clave RSA solo para conexiones locales de desarrollo
const permitirClavePublicaLocal =
  env.entornoEjecucion === "development" &&
  ["localhost", "127.0.0.1", "::1"].includes(env.db.servidor.trim().toLowerCase());

// Pool de conexiones MySQL reutilizable
export const grupoConexiones = mysql.createPool({
  host: env.db.servidor,
  port: env.db.puerto,
  database: env.db.baseDatos,
  user: env.db.usuario,
  password: env.db.contrasena,
  // Mantiene bloqueada la recuperación de clave en producción y hosts remotos
  allowPublicKeyRetrieval: permitirClavePublicaLocal,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
});

// Verifica que la base de datos esté disponible
export const verificarBaseDatos = async (): Promise<void> => {
  const conexion = await grupoConexiones.getConnection();
  conexion.release();
};

// Ejecuta una consulta y devuelve filas tipadas
export const consultarFilas = async <T>(consulta: string, params: unknown[] = []): Promise<T[]> => {
  const [filas] = await grupoConexiones.query(consulta, params);
  return filas as T[];
};

// Ejecuta una operación dentro de una transacción
export const conTransaccion = async <T>(operacion: (conexion: PoolConnection) => Promise<T>): Promise<T> => {
  const conexion = await grupoConexiones.getConnection();
  try {
    await conexion.beginTransaction();
    // Ejecuta la operación dentro de la transacción
    const resultado = await operacion(conexion);
    await conexion.commit();
    return resultado;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
};

// Columnas existentes de una tabla del esquema actual
const columnasTabla = async (tabla: string): Promise<Set<string>> => {
  const filas = await consultarFilas<{ nombreColumna: string }>(
    `SELECT COLUMN_NAME AS nombreColumna FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = ?`,
    [tabla],
  );
  return new Set(filas.map((fila) => String(fila.nombreColumna).toLowerCase()));
};

// Tipificaciones predeterminadas del sistema
const tipificacionesPredeterminadas = [
  { nombre: "Contacto efectivo", idEstado: 1 },
  { nombre: "Volver a llamar", idEstado: 2 },
  { nombre: "Buzón de mensajes", idEstado: 3 },
  { nombre: "Número equivocado", idEstado: 3 },
];

// Aplica migraciones operativas pendientes sobre la base de datos
export const asegurarEsquemaOperativo = async (): Promise<void> => {
  const columnasCaso = await columnasTabla("caso");
  if (!columnasCaso.has("fecsegcas")) await grupoConexiones.query("ALTER TABLE caso ADD COLUMN fecSegCas DATETIME NULL");
  if (!columnasCaso.has("cercas")) await grupoConexiones.query("ALTER TABLE caso ADD COLUMN cerCas BOOLEAN NOT NULL DEFAULT FALSE");
  if (columnasCaso.has("comintcas")) await grupoConexiones.query("ALTER TABLE caso DROP COLUMN comIntCas");

  for (const [tabla, columnaPausa] of [
    ["registroSupervisor", "tiempoPausaRegSup"],
    ["registroAgente", "tiempoPausaRegAge"],
  ] as const) {
    const columnas = await columnasTabla(tabla);
    if (!columnas.has(columnaPausa.toLowerCase())) {
      try {
        await grupoConexiones.query(`ALTER TABLE ${tabla} ADD COLUMN ${columnaPausa} TIME NOT NULL DEFAULT '00:00:00'`);
      } catch (error) {
        if ((error as { codigo?: string }).codigo !== "ER_DUP_FIELDNAME") throw error;
      }
      if (columnas.has("tiempopausa")) {
        await grupoConexiones.query(`UPDATE ${tabla} SET ${columnaPausa} = COALESCE(tiempoPausa, '00:00:00')`);
      }
    }
    if (columnas.has("tiempopausa")) await grupoConexiones.query(`ALTER TABLE ${tabla} DROP COLUMN tiempoPausa`);
    if (columnas.has("iniciopausa")) await grupoConexiones.query(`ALTER TABLE ${tabla} DROP COLUMN inicioPausa`);
  }

  await grupoConexiones.query(
    "UPDATE estadoCaso SET nomEstCas = CASE idEstCas WHEN 1 THEN 'Efectivo' WHEN 2 THEN 'En proceso' WHEN 3 THEN 'Sin gestión' ELSE nomEstCas END WHERE idEstCas IN (1, 2, 3)",
  );
  await grupoConexiones.query("UPDATE canalContacto SET nomCanInt = 'Llamada' WHERE idCanInt = 1");

  // Revisa las columnas de tipificación
  const tipificationColumns = await columnasTabla("tipificacion");
  if (!tipificationColumns.has("idestcastip")) {
    await grupoConexiones.query("ALTER TABLE tipificacion ADD COLUMN idEstCasTip int NULL");
    await grupoConexiones.query(`UPDATE tipificacion SET idEstCasTip = CASE
      WHEN LOWER(nomTip) LIKE '%efectivo%' OR LOWER(nomTip) LIKE '%venta cerrada%' THEN 1
      WHEN LOWER(nomTip) LIKE '%volver%' OR LOWER(nomTip) LIKE '%reintentar%' OR LOWER(nomTip) LIKE '%agend%' OR LOWER(nomTip) LIKE '%interesado%' THEN 2
      ELSE 3 END`);
  }

  await grupoConexiones.query(`CREATE TABLE IF NOT EXISTS campanaTipificacion (
    codCamTip int auto_increment,
    codCam int NOT NULL,
    codTip int NOT NULL,
    primary key(codCamTip),
    unique key uqCampanaTipificacion (codCam, codTip),
    foreign key(codCam) references campana(codCam) on delete cascade,
    foreign key(codTip) references tipificacion(codTip) on delete cascade
  )`);

  if (tipificationColumns.has("codcamtip")) {
    const filasLegado = await consultarFilas<{ codTip: number; codCamTip: number; nomTip: string; idEstCasTip: number }>(
      "SELECT codTip, codCamTip, nomTip, idEstCasTip FROM tipificacion ORDER BY codTip",
    );
    // Mapa de tipificaciones canónicas
    const canonico = new Map<string, { codTip: number }>();
    for (const fila of filasLegado) {
      const clave = `${String(fila.nomTip).trim().toLowerCase()}|${fila.idEstCasTip}`;
      if (!canonico.has(clave)) canonico.set(clave, fila);
    }
    for (const fila of filasLegado) {
      const clave = `${String(fila.nomTip).trim().toLowerCase()}|${fila.idEstCasTip}`;
      const maestro = canonico.get(clave);
      if (!maestro) continue;
      await grupoConexiones.query(
        `INSERT INTO campanaTipificacion (codCam, codTip) SELECT ?, ?
         WHERE NOT EXISTS (SELECT 1 FROM campanaTipificacion WHERE codCam = ? AND codTip = ?)`,
        [fila.codCamTip, maestro.codTip, fila.codCamTip, maestro.codTip],
      );
      if (maestro.codTip !== fila.codTip) {
        await grupoConexiones.query("UPDATE interaccion SET codTipInt = ? WHERE codTipInt = ?", [maestro.codTip, fila.codTip]);
        await grupoConexiones.query("DELETE FROM tipificacion WHERE codTip = ?", [fila.codTip]);
      }
    }
    // Busca llaves foráneas de tipificación por campaña
    const clavesForaneas = await consultarFilas<{ nombre: string }>(
      `SELECT DISTINCT CONSTRAINT_NAME AS nombre FROM information_schema.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tipificacion' AND COLUMN_NAME = 'codCamTip' AND REFERENCED_TABLE_NAME IS NOT NULL`,
    );
    for (const claveForanea of clavesForaneas) {
      await grupoConexiones.query(`ALTER TABLE tipificacion DROP FOREIGN KEY \`${String(claveForanea.nombre).replace(/`/g, "")}\``);
    }
    await grupoConexiones.query("ALTER TABLE tipificacion DROP COLUMN codCamTip");
  }

  await grupoConexiones.query("UPDATE tipificacion SET idEstCasTip = 3 WHERE idEstCasTip IS NULL");
  // Busca llaves foráneas del estado de tipificación
  const clavesEstado = await consultarFilas<{ nombre: string }>(
    `SELECT DISTINCT CONSTRAINT_NAME AS nombre FROM information_schema.KEY_COLUMN_USAGE
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tipificacion' AND COLUMN_NAME = 'idEstCasTip' AND REFERENCED_TABLE_NAME = 'estadoCaso'`,
  );
  if (!clavesEstado.length) {
    await grupoConexiones.query(
      "ALTER TABLE tipificacion MODIFY COLUMN idEstCasTip int NOT NULL, ADD CONSTRAINT fk_tipificacion_estado FOREIGN KEY (idEstCasTip) REFERENCES estadoCaso(idEstCas)",
    );
  }

  // Revisa las columnas de la tabla interacción
  const columnasInteraccion = await columnasTabla("interaccion");
  if (columnasInteraccion.has("idestcasint")) {
    const clavesForaneas = await consultarFilas<{ nombre: string }>(
      `SELECT DISTINCT CONSTRAINT_NAME AS nombre FROM information_schema.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'interaccion' AND COLUMN_NAME = 'idEstCasInt' AND REFERENCED_TABLE_NAME IS NOT NULL`,
    );
    for (const claveForanea of clavesForaneas) {
      await grupoConexiones.query(`ALTER TABLE interaccion DROP FOREIGN KEY \`${String(claveForanea.nombre).replace(/`/g, "")}\``);
    }
    await grupoConexiones.query("ALTER TABLE interaccion DROP COLUMN idEstCasInt");
  }

  for (const elemento of tipificacionesPredeterminadas) {
    await grupoConexiones.query(
      `INSERT INTO tipificacion (nomTip, idEstCasTip) SELECT ?, ?
       WHERE NOT EXISTS (SELECT 1 FROM tipificacion WHERE LOWER(nomTip) = LOWER(?) AND idEstCasTip = ?)`,
      [elemento.nombre, elemento.idEstado, elemento.nombre, elemento.idEstado],
    );
  }

  // Obtiene las campañas para asignar tipificaciones
  const campanas = await consultarFilas<{ codCam: number }>("SELECT codCam FROM campana");
  const predeterminados = await consultarFilas<{ codTip: number }>(
    "SELECT codTip FROM tipificacion WHERE LOWER(nomTip) IN (?, ?, ?, ?)",
    tipificacionesPredeterminadas.map((elemento) => elemento.nombre.toLowerCase()),
  );
  for (const campana of campanas) {
    const uso = await consultarFilas<{ total: number }>(
      "SELECT COUNT(*) AS total FROM campanaTipificacion WHERE codCam = ?",
      [campana.codCam],
    );
    if (Number(uso[0]?.total ?? 0) > 0) continue;
    for (const tipification of predeterminados) {
      await grupoConexiones.query(
        `INSERT INTO campanaTipificacion (codCam, codTip) SELECT ?, ?
         WHERE NOT EXISTS (SELECT 1 FROM campanaTipificacion WHERE codCam = ? AND codTip = ?)`,
        [campana.codCam, tipification.codTip, campana.codCam, tipification.codTip],
      );
    }
  }

  if ((await columnasTabla("campana")).has("estadocam")) await grupoConexiones.query("ALTER TABLE campana DROP COLUMN estadoCam");
  // Asegura la columna de encuadre de la foto en supervisor y agente
  for (const [tabla, columnaPosicion] of [["supervisor", "fotPosSup"], ["agente", "fotPosAge"]] as const) {
    if (!(await columnasTabla(tabla)).has(columnaPosicion.toLowerCase())) {
      await grupoConexiones.query(`ALTER TABLE ${tabla} ADD COLUMN ${columnaPosicion} VARCHAR(40) NULL`);
    } else {
      await grupoConexiones.query(`ALTER TABLE ${tabla} MODIFY COLUMN ${columnaPosicion} VARCHAR(40) NULL`);
    }
  }
  await grupoConexiones.query("ALTER TABLE baseDatosCliente MODIFY COLUMN idCli varchar(11) NULL");
  await grupoConexiones.query("ALTER TABLE baseDatosCliente MODIFY COLUMN idTipDoCli int NULL");
  // Elimina índices únicos duplicados de documentos
  const documentosUnicosCliente = await consultarFilas<{ nombreIndice: string }>(
    `SELECT DISTINCT index_name AS nombreIndice FROM information_schema.statistics
     WHERE table_schema = DATABASE() AND table_name = 'baseDatosCliente' AND column_name = 'idCli'
       AND non_unique = 0 AND index_name <> 'PRIMARY'`,
  );
  for (const indice of documentosUnicosCliente) {
    await grupoConexiones.query(`ALTER TABLE baseDatosCliente DROP INDEX \`${String(indice.nombreIndice).replace(/`/g, "")}\``);
  }
  await grupoConexiones.query("ALTER TABLE agente MODIFY COLUMN conAge varchar(200) NOT NULL");
  await grupoConexiones.query("ALTER TABLE supervisor MODIFY COLUMN conSup varchar(200) NOT NULL");
};
