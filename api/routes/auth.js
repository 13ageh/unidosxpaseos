const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../config/db');

const permitir = require('../middleware/auth');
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
router.post('/register', permitir('staff_admin', 'super_admin'), async (req, res) => {
    const { first_name, last_name, email, password, role, phone } = req.body;

    if (!first_name || !email || !password) {
        return res.status(400).json({ error: 'El nombre, correo y contraseña son obligatorios' });
    }

    if (role && !['colono', 'expositor', 'staff_admin', 'super_admin'].includes(role)) {
        return res.status(400).json({ error: 'Rol no válido' });
    }
    if (role === 'super_admin' && req.user.role !== 'super_admin') {
        return res.status(403).json({ error: 'Solo un super admin puede crear otro super admin' });
    }
    if (String(password).length < 8) {
        return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres' });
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

        const query = `
            INSERT INTO users (id, first_name, last_name, email, password_hash, phone, role, status) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        await pool.query(query, [newId, first_name, lastNameValue, email, hashedPassword, userPhone, userRole, userStatus]);

        res.status(201).json({ message: 'Usuario creado exitosamente' });
    } catch (error) {
        console.error('Error al crear usuario:', error);
        res.status(500).json({ error: 'Error interno del servidor al crear el usuario' });
    }
});

// ==========================================
// RUTA GET: Obtener todos los usuarios (AGREGADO)
// ==========================================
router.get('/users', permitir('staff_admin', 'super_admin'), async (req, res) => {
    try {
        const [users] = await pool.query(
            'SELECT id, first_name, last_name, email, phone, role, status, created_at FROM users ORDER BY created_at DESC'
        );
        res.json(users);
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

module.exports = router;