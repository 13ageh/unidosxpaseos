const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../config/db');

const permitir = require('../middleware/auth');
const { CATALOGO, CLAVES, efectivos } = require('../config/permisos');
const router = express.Router();

// ==========================================
// RUTA POST: Iniciar sesión (Tu código original)
// ==========================================
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Por favor, ingresa tu correo y contraseña.' });
    }

    try {
        const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        
        if (users.length === 0) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        const user = users[0];

        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            return res.status(403).json({ 
                error: 'Cuenta bloqueada temporalmente por seguridad. Reintente en 15 minutos.' 
            });
        }

        if (user.status !== 'active') {
            return res.status(403).json({ error: 'Su cuenta no se encuentra activa. Contacte a la administración.' });
        }

        const validPassword = await bcrypt.compare(password, user.password_hash);
        
        if (!validPassword) {
            const attempts = user.failed_login_attempts + 1;
            let lockDate = null;
            
            if (attempts >= 5) {
                lockDate = new Date(Date.now() + 15 * 60000);
            }
            
            await pool.query(
                'UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?', 
                [attempts, lockDate, user.id]
            );
            
            return res.status(401).json({ error: 'Credenciales inválidas. Intente nuevamente.' });
        }

        await pool.query(
            'UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?', 
            [user.id]
        );

        const token = jwt.sign(
            { id: user.id, role: user.role, name: user.first_name },
            process.env.JWT_SECRET,
            { expiresIn: '2h' }
        );

        res.json({
            message: 'Login exitoso',
            token,
            user: {
                id: user.id,
                name: user.first_name,
                last_name: user.last_name,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// ==========================================
// RUTA POST: Crear un nuevo usuario (AGREGADO)
// ==========================================
router.post('/register', permitir.permiso('users_create'), async (req, res) => {
    const { first_name, last_name, email, password, role, phone, permisos } = req.body;

    if (!first_name || !email || !password) {
        return res.status(400).json({ error: 'El nombre, correo y contraseña son obligatorios' });
    }

    if (role && !['colono', 'expositor', 'staff_admin', 'super_admin'].includes(role)) {
        return res.status(400).json({ error: 'Rol no válido' });
    }
    if (role && !['colono', 'expositor'].includes(role) && req.user.role !== 'super_admin') {
        return res.status(403).json({ error: 'Solo un super admin puede crear cuentas de staff o super admin' });
    }
    if (String(password).length < 8) {
        return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres' });
    }
    // Los permisos solo aplican a cuentas de staff; sin lista, el staff queda con todos (como hasta ahora)
    const conPermisos = role === 'staff_admin' && permisos !== undefined;
    if (conPermisos && (!Array.isArray(permisos) || permisos.some(c => !CLAVES.includes(c)))) {
        return res.status(400).json({ error: 'Lista de permisos no válida' });
    }

    try {
        const [existe] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existe.length > 0) {
            return res.status(400).json({ error: 'El correo ya está registrado' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const newId = crypto.randomUUID();
        const userRole = role || 'colono';
        const userStatus = 'active';
        const userPhone = phone || null;
        const lastNameValue = last_name || '';

        const columnas = ['id', 'first_name', 'last_name', 'email', 'password_hash', 'phone', 'role', 'status'];
        const valores = [newId, first_name, lastNameValue, email, hashedPassword, userPhone, userRole, userStatus];
        if (conPermisos) {
            columnas.push('permissions');
            valores.push([...new Set(permisos)].join(','));
        }
        await pool.query(
            `INSERT INTO users (${columnas.join(', ')}) VALUES (${columnas.map(() => '?').join(', ')})`, valores);

        res.status(201).json({ message: 'Usuario creado exitosamente' });
    } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR') {
            return res.status(500).json({ error: 'Falta ejecutar la migración de permisos en la base de datos' });
        }
        console.error('Error al crear usuario:', error);
        res.status(500).json({ error: 'Error interno del servidor al crear el usuario' });
    }
});

// ==========================================
// RUTA GET: Obtener todos los usuarios (AGREGADO)
// ==========================================
router.get('/users', permitir.permiso('users_view'), async (req, res) => {
    try {
        let filas;
        try {
            [filas] = await pool.query(
                'SELECT id, first_name, last_name, email, phone, role, status, permissions, created_at FROM users ORDER BY created_at DESC'
            );
        } catch (error) {
            if (error.code !== 'ER_BAD_FIELD_ERROR') throw error;
            [filas] = await pool.query(
                'SELECT id, first_name, last_name, email, phone, role, status, created_at FROM users ORDER BY created_at DESC'
            );
        }
        res.json(filas.map(({ permissions, ...u }) => ({ ...u, permisos: efectivos(u.role, permissions) })));
    } catch (error) {
        console.error('Error al obtener usuarios:', error);
        res.status(500).json({ error: 'Error al obtener la lista de usuarios' });
    }
});

// ==========================================
// RUTA PUT: Actualizar estado o rol de un usuario (AGREGADO)
// ==========================================
router.put('/users/:id', permitir('super_admin'), async (req, res) => {
    const { id } = req.params;
    const { role, status } = req.body;

    try {
        if (id === req.user.id) {
            return res.status(400).json({ error: 'No puedes modificar tu propia cuenta' });
        }

        const rolesValidos = ['colono', 'expositor', 'staff_admin', 'super_admin'];
        const statusValidos = ['active', 'inactive', 'pending', 'suspended'];

        if (role && !rolesValidos.includes(role)) {
            return res.status(400).json({ error: 'Rol no válido' });
        }
        if (status && !statusValidos.includes(status)) {
            return res.status(400).json({ error: 'Estado no válido' });
        }

        const query = `
            UPDATE users 
            SET role = COALESCE(?, role), 
                status = COALESCE(?, status) 
            WHERE id = ?
        `;
        
        const [resultado] = await pool.query(query, [role || null, status || null, id]);

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        res.json({ message: 'Usuario actualizado correctamente' });
    } catch (error) {
        console.error('Error al actualizar usuario:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Eliminar usuario: solo super_admin
router.delete('/users/:id', permitir('super_admin'), async (req, res) => {
    if (req.params.id === req.user.id) {
        return res.status(400).json({ error: 'No puedes eliminar tu propia cuenta' });
    }
    try {
        const [resultado] = await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }
        res.json({ message: 'Usuario eliminado' });
    } catch (error) {
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({ error: 'El usuario tiene registros asociados. Suspéndelo en su lugar.' });
        }
        console.error('Error al eliminar usuario:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// ==========================================
// PERFIL: cada persona ve y edita sus propios datos
// ==========================================
async function datosDePerfil(id) {
    const [filas] = await pool.query(
        'SELECT id, first_name, last_name, email, phone, role FROM users WHERE id = ?', [id]);
    const u = filas[0];
    return { id: u.id, name: u.first_name, first_name: u.first_name, last_name: u.last_name, email: u.email, phone: u.phone, role: u.role };
}

router.get('/me', permitir(), async (req, res) => {
    try {
        res.json({ ...(await datosDePerfil(req.user.id)), permisos: req.user.permisos });
    } catch (error) {
        console.error('Error al obtener perfil:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

router.put('/me', permitir(), async (req, res) => {
    const limpiar = v => String(v ?? '').trim();
    const nombre = limpiar(req.body?.first_name);
    const apellidos = limpiar(req.body?.last_name);
    const telefono = limpiar(req.body?.phone);

    if (!nombre || nombre.length > 100 || apellidos.length > 100) {
        return res.status(400).json({ error: 'Escribe tu nombre (máximo 100 caracteres)' });
    }
    if (telefono && !/^[0-9+()\-\s]{7,20}$/.test(telefono)) {
        return res.status(400).json({ error: 'El teléfono no es válido' });
    }
    try {
        await pool.query('UPDATE users SET first_name = ?, last_name = ?, phone = ? WHERE id = ?',
            [nombre, apellidos, telefono || null, req.user.id]);
        res.json({ ...(await datosDePerfil(req.user.id)), permisos: req.user.permisos });
    } catch (error) {
        console.error('Error al actualizar perfil:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

router.put('/me/password', permitir(), async (req, res) => {
    const actual = String(req.body?.current_password ?? '');
    const nueva = String(req.body?.new_password ?? '');

    if (nueva.length < 8 || nueva.length > 72) {
        return res.status(400).json({ error: 'La nueva contraseña debe tener entre 8 y 72 caracteres' });
    }
    if (nueva === actual) {
        return res.status(400).json({ error: 'La nueva contraseña debe ser distinta a la actual' });
    }
    try {
        const [filas] = await pool.query(
            'SELECT password_hash, failed_login_attempts, locked_until FROM users WHERE id = ?', [req.user.id]);
        const u = filas[0];

        if (u.locked_until && new Date(u.locked_until) > new Date()) {
            return res.status(429).json({ error: 'Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.' });
        }
        if (!(await bcrypt.compare(actual, u.password_hash))) {
            const intentos = (u.failed_login_attempts || 0) + 1;
            await pool.query('UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?',
                [intentos, intentos >= 5 ? new Date(Date.now() + 15 * 60000) : null, req.user.id]);
            return res.status(401).json({ error: 'La contraseña actual no es correcta' });
        }
        await pool.query('UPDATE users SET password_hash = ?, failed_login_attempts = 0, locked_until = NULL WHERE id = ?',
            [await bcrypt.hash(nueva, 10), req.user.id]);
        res.json({ message: 'Contraseña actualizada' });
    } catch (error) {
        console.error('Error al cambiar contraseña:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// ==========================================
// PERMISOS DEL STAFF (solo super_admin)
// ==========================================
router.get('/permisos', permitir('super_admin'), (req, res) => res.json(CATALOGO));

router.put('/users/:id/permisos', permitir('super_admin'), async (req, res) => {
    const lista = req.body?.permisos;
    if (!Array.isArray(lista) || lista.some(c => !CLAVES.includes(c))) {
        return res.status(400).json({ error: 'Lista de permisos no válida' });
    }
    try {
        const [filas] = await pool.query('SELECT role FROM users WHERE id = ?', [req.params.id]);
        if (!filas[0]) return res.status(404).json({ error: 'Usuario no encontrado' });
        if (filas[0].role !== 'staff_admin') {
            return res.status(400).json({ error: 'Solo se asignan permisos a cuentas de staff' });
        }
        await pool.query('UPDATE users SET permissions = ? WHERE id = ?', [[...new Set(lista)].join(','), req.params.id]);
        res.json({ message: 'Permisos actualizados' });
    } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR') {
            return res.status(500).json({ error: 'Falta ejecutar la migración de permisos en la base de datos' });
        }
        console.error('Error al guardar permisos:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

module.exports = router;