const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { efectivos } = require('../config/permisos');

async function buscarUsuario(id) {
    try {
        const [filas] = await pool.query('SELECT id, role, status, permissions FROM users WHERE id = ?', [id]);
        return filas[0];
    } catch (error) {
        // Si todavía no se ejecuta la migración de permisos, todo sigue funcionando como antes
        if (error.code !== 'ER_BAD_FIELD_ERROR') throw error;
        const [filas] = await pool.query('SELECT id, role, status FROM users WHERE id = ?', [id]);
        return filas[0];
    }
}

function verificar(comprobar) {
    return async (req, res, next) => {
        const token = req.headers.authorization?.split(' ')[1];
        let datos;
        try {
            datos = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
        } catch {
            return res.status(401).json({ error: 'Sesión no válida. Inicia sesión de nuevo.' });
        }

        try {
            // Se consulta la base para que una cuenta suspendida o con permisos nuevos tenga efecto de inmediato
            const user = await buscarUsuario(datos.id);
            if (!user || user.status !== 'active') {
                return res.status(401).json({ error: 'Cuenta no activa' });
            }
            const actual = { id: user.id, role: user.role, status: user.status, permisos: efectivos(user.role, user.permissions) };
            if (comprobar && !comprobar(actual)) {
                return res.status(403).json({ error: 'No tienes permiso para esta acción' });
            }
            req.user = actual;
            next();
        } catch (error) {
            console.error('Error al validar sesión:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    };
}

// permitir()                      -> cualquier persona con sesión activa
// permitir('super_admin')         -> solo esos roles
// permitir.permiso('tickets')     -> super admin, o staff con ese permiso
module.exports = (...roles) => verificar(roles.length ? u => roles.includes(u.role) : null);
module.exports.permiso = clave => verificar(u => u.permisos.includes(clave));
