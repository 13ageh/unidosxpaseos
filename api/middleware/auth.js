const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// Uso: router.get('/ruta', permitir('super_admin'), handler)
module.exports = (...roles) => async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    let datos;
    try {
        datos = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch {
        return res.status(401).json({ error: 'Sesión no válida. Inicia sesión de nuevo.' });
    }

    try {
        // Se consulta la base para que una cuenta suspendida pierda el acceso de inmediato
        const [users] = await pool.query('SELECT id, role, status FROM users WHERE id = ?', [datos.id]);
        const user = users[0];
        if (!user || user.status !== 'active') {
            return res.status(401).json({ error: 'Cuenta no activa' });
        }
        if (!roles.includes(user.role)) {
            return res.status(403).json({ error: 'No tienes permiso para esta acción' });
        }
        req.user = user;
        next();
    } catch (error) {
        console.error('Error al validar sesión:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
};
