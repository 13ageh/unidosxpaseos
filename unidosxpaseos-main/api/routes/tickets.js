const express = require('express');
const router = express.Router();
const db = require('../config/db'); // Asegúrate de que esta ruta a tu conexión sea la correcta

console.log('✅ Archivo tickets.js cargado correctamente'); // <-- MENSAJE DE PRUEBA

// RUTA GET: Obtener todos los tickets
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM requests ORDER BY created_at DESC');
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener los tickets:', error);
        res.status(500).json({ error: 'Error al obtener los tickets', detalle: error.message });
    }
});

// RUTA POST: Crear un nuevo ticket
router.post('/', async (req, res) => {
    const { asunto, descripcion, telefono, categoria } = req.body;
    
    if (!asunto || !descripcion) {
        return res.status(400).json({ error: 'El asunto y la descripción son obligatorios' });
    }

    try {
        const query = `
            INSERT INTO requests (title, description, category, status, telefono) 
            VALUES (?, ?, ?, 'Abierto', ?)
        `;
        const cat = categoria || 'General';
        const tel = telefono || null;

        await db.query(query, [asunto, descripcion, cat, tel]);
        
        res.status(201).json({ mensaje: 'Ticket recibido y guardado correctamente' });
    } catch (error) {
        console.error('Error al guardar ticket:', error);
        res.status(500).json({ error: 'Error interno al guardar el ticket', detalle: error.message });
    }
});

// RUTA PUT: Actualizar el estado de un ticket
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { estado } = req.body;

    // OJO: Asegúrate de que estos estados coincidan con lo que acepta tu base de datos
    const estadosValidos = ['Abierto', 'En Proceso', 'Cerrado'];
    if (!estadosValidos.includes(estado)) {
        return res.status(400).json({ error: 'Estado no válido' });
    }

    try {
        const query = 'UPDATE requests SET status = ? WHERE id = ?';
        const [resultado] = await db.query(query, [estado, id]);

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ error: 'Ticket no encontrado' });
        }

        res.json({ mensaje: 'Estado actualizado correctamente' });
    } catch (error) {
        console.error('Error al actualizar ticket:', error);
        res.status(500).json({ error: 'Error interno al actualizar el ticket', detalle: error.message });
    }
});

module.exports = router;