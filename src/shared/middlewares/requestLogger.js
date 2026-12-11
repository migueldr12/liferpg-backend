const crypto = require('node:crypto');
const { sanitizePath, recordRequest } = require('../../modules/m13-sincronizacion-red/infrastructure/requestEvents');

// Bitácora de la API: una línea por petición con CUÁNDO, QUIÉN, QUÉ, EN QUÉ MÓDULO y RESULTADO.
// - Consola (Render › Logs) y colección request_logs (MongoDB), sin cuerpos, tokens ni parámetros.
// - QUIÉN sale de la sesión (req.user lo pone el M00 al validar el token); sin sesión = "anónimo".
// - Traza: usa el encabezado X-Request-Id si llega (las pruebas automáticas lo mandan) o genera uno.
// Nunca debe romper una petición: todo se hace después de responder y cualquier error se ignora.

const MODULOS = {
  usuarios: 'M01', tamagotchi: 'M01', vestidor: 'M01', 'tamagotchi-perfil': 'M01',
  habitos: 'M02', misiones: 'M03', sesiones: 'M03', tienda: 'M04', inventario: 'M04',
  logros: 'M05', progreso: 'M05', animo: 'M06', 'visualizador-usuarios': 'M07', botin: 'M08',
  diario: 'M09', notificaciones: 'M10', 'resumen-progreso': 'M11', retos: 'M12',
  economia: 'M14', catalogo: 'M14', push: 'M14', estado: 'Servidor', health: 'Servidor',
};

// Acciones con nombre propio (el resto se describe como "MÉTODO /ruta")
const ACCIONES = {
  'GET /usuarios/me/sesion': 'Inicio de sesión (la app valida su sesión)',
  'POST /usuarios/me/sesion/cierre': 'Cierre de sesión',
};

function moduloDe(ruta) {
  const [primero, segundo, tercero] = ruta.split('/').filter(Boolean);
  if (primero === 'usuarios' && segundo === 'me' && ['sesion', 'cuenta', 'mascota'].includes(tercero)) return 'M00';
  if (primero === 'admin') return segundo === 'data' ? 'M15' : 'M13';
  return MODULOS[primero] || 'Otro';
}

// Ruta legible sin identificadores: los ids y códigos largos se cambian por ":id"
function rutaLegible(path) {
  return path
    .replace(/^\/api\/v1/, '')
    .split('/')
    .map((p) => (/^[0-9a-f]{24}$/i.test(p) || /^\d+$/.test(p) || /^[0-9a-f-]{32,36}$/i.test(p) || p.length > 24 ? ':id' : p))
    .join('/') || '/';
}

// "oziel.pavon@outlook.com" → "oz***@outlook.com"
function enmascarar(email) {
  const [u, d] = String(email || '').split('@');
  return d ? `${u.slice(0, 2)}***@${d}` : null;
}

function guardarEnBitacora(doc) {
  if (process.env.NODE_ENV === 'test') return;
  try {
    // Mismo cliente de Prisma que usa la API (DATABASE_URL o MONGODB_URI); si falla, solo queda la consola
    const { getPrisma } = require('../infrastructure/database/prisma');
    getPrisma().requestLog.create({ data: doc }).catch(() => {});
  } catch {
    // sin base de datos: la línea de consola sigue saliendo
  }
}

function requestLogger(req, res, next) {
  const startedAt = process.hrtime.bigint();
  const path = sanitizePath(req.path);
  // Se toma al llegar: dentro de los routers Express recorta req.path (/api/v1/usuarios/... → /me/...)
  let ruta = '/';
  try { ruta = rutaLegible(String(req.originalUrl || req.url || '/').split('?')[0]); } catch { /* ruta por defecto */ }
  const traceId = String(req.get('x-request-id') || crypto.randomUUID()).slice(0, 64);
  res.setHeader('X-Request-Id', traceId);

  res.on('finish', () => {
    try {
      const durationMs = Math.round(Number(process.hrtime.bigint() - startedAt) / 1e6);
      recordRequest({ time: new Date().toISOString(), method: req.method, path, statusCode: res.statusCode, durationMs });

      const modulo = moduloDe(ruta);
      const accion = ACCIONES[`${req.method} ${ruta}`] || `${req.method} ${ruta}`;
      const userId = req.user?.id || null;
      const email = enmascarar(req.user?.email);
      const quien = userId ? `${email || 'usuario'} (id …${String(userId).slice(-6)})` : 'anónimo';
      const resultado = res.statusCode < 400 ? 'OK' : res.statusCode < 500 ? 'RECHAZADA' : 'ERROR';

      console.log(`[HTTP] ${new Date().toISOString()} | quién: ${quien} | módulo: ${modulo} | qué: ${accion} | resultado: ${res.statusCode} ${resultado} | ${durationMs} ms | traza: ${traceId}`);

      // A la base de datos solo lo que hace la gente; los chequeos de salud y CORS se quedan en consola
      if (req.method !== 'OPTIONS' && modulo !== 'Servidor') {
        guardarEnBitacora({
          userId: /^[0-9a-f]{24}$/i.test(String(userId)) ? String(userId) : null,
          userEmail: email,
          module: modulo,
          action: accion,
          method: req.method,
          path: ruta,
          statusCode: res.statusCode,
          result: resultado,
          durationMs,
          traceId,
        });
      }
    } catch {
      // el registro nunca debe tumbar la API
    }
  });

  next();
}

module.exports = { requestLogger, moduloDe, rutaLegible };
