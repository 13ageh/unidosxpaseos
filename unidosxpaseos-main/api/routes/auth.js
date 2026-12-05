const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const router = express.Router();

// Ruta POST para iniciar sesión
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    // Validación básica de entrada
    if (!email || !password) {
        return res.status(400).json({ error: 'Por favor, ingresa tu correo y contraseña.' });
    }

    try {
        // 1. Buscar al usuario en la base de datos
        const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        
        if (users.length === 0) {
            // Por seguridad, no decimos si el correo existe o no
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        const user = users[0];

        // 2. Verificar si la cuenta está bloqueada (CU-01 FA2)
        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            return res.status(403).json({ 
                error: 'Cuenta bloqueada temporalmente por seguridad. Reintente en 15 minutos.' 
            });
        }

        // 3. Verificar si la cuenta está activa (CU-01 FA3)
        if (user.status !== 'active') {
            return res.status(403).json({ error: 'Su cuenta no se encuentra activa. Contacte a la administración.' });
        }

        // 4. Comparar la contraseña enviada con el hash de la BD
        const validPassword = await bcrypt.compare(password, user.password_hash);
        
        if (!validPassword) {
            // Lógica de intentos fallidos
            const attempts = user.failed_login_attempts + 1;
            let lockDate = null;
            
            if (attempts >= 5) {
                lockDate = new Date(Date.now() + 15 * 60000); // Bloquear 15 mins
            }
            
            await pool.query(
                'UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?', 
                [attempts, lockDate, user.id]
            );
            
            return res.status(401).json({ error: 'Credenciales inválidas. Intente nuevamente.' });
        }

        // 5. Login exitoso: Resetear intentos fallidos
        await pool.query(
            'UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?', 
            [user.id]
        );

        // 6. Generar el Token JWT
        const token = jwt.sign(
            { id: user.id, role: user.role, name: user.first_name },
            process.env.JWT_SECRET,
            { expiresIn: '2h' } // El token dura 2 horas
        );

        // 7. Responder al frontend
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

const { v4: uuidv4 } = require('uuid'); // <-- Importante: Agrega esto al inicio del archivo

// ==========================================
// RUTA POST: Crear un nuevo usuario (NUEVA RUTA)
// ==========================================
router.post('/register', async (req, res) => {
    const { first_name, last_name, email, password, role, phone } = req.body;

    if (!first_name || !email || !password) {
        return res.status(400).json({ error: 'El nombre, correo y contraseña son obligatorios' });
    }

    try {
        // 1. Verificar si el correo ya existe
        const [existe] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existe.length > 0) {
            return res.status(400).json({ error: 'El correo ya está registrado' });
        }

        // 2. Encriptar la contraseña
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // 3. Generar el UUID para el ID
        const newId = uuidv4();

        // 4. Definir valores por defecto
        const userRole = role || 'vecino';
        const userStatus = 'active';
        const userPhone = phone || null;

        // 5. Insertar en la base de datos
        const query = `
            INSERT INTO users (id, first_name, last_name, email, password_hash, phone, role, status) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        const lastNameValue = last_name || '';

        await pool.query(query, [newId, first_name, lastNameValue, email, hashedPassword, userPhone, userRole, userStatus]);

        res.status(201).json({ message: 'Usuario creado exitosamente' });
    } catch (error) {
        console.error('Error al crear usuario:', error);
        res.status(500).json({ error: 'Error interno del servidor al crear el usuario' });
    }
});

// ==========================================
// RUTA GET: Obtener todos los usuarios (Para el Admin)
// ==========================================
router.get('/users', async (req, res) => {
    try {
        // Por seguridad, NO traemos el password_hash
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
// RUTA PUT: Actualizar estado o rol de un usuario
// ==========================================
router.put('/users/:id', async (req, res) => {
    const { id } = req.params;
    const { role, status } = req.body;

    try {
        // Validaciones básicas
        const rolesValidos = ['vecino', 'staff_admin', 'super_admin'];
        const statusValidos = ['active', 'inactive', 'suspended'];

        if (role && !rolesValidos.includes(role)) {
            return res.status(400).json({ error: 'Rol no válido' });
        }
        if (status && !statusValidos.includes(status)) {
            return res.status(400).json({ error: 'Estado no válido' });
        }

        // Actualizamos solo lo que se envió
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

module.exports = router;