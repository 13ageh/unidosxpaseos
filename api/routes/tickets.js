const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET: Obtener todos los tickets
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM requests ORDER BY created_at DESC');
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener los tickets:', error);
        res.status(500).json({ error: 'Error al obtener los tickets' });
    }
});

// POST: Crear un nuevo ticket
router.post('/', async (req, res) => {
    const { asunto, descripcion, telefono, categoria } = req.body;
    if (!asunto || !descripcion) return res.status(400).json({ error: 'Asunto y descripción obligatorios' });

    try {
        const query = `INSERT INTO requests (title, description, category, status, telefono) VALUES (?, ?, ?, 'Abierto', ?)`;
        await db.query(query, [asunto, descripcion, categoria || 'General', telefono || null]);
        res.status(201).json({ mensaje: 'Ticket guardado' });
    } catch (error) {
        console.error('Error al guardar ticket:', error);
        res.status(500).json({ error: 'Error interno' });
    }
});

// PUT: Actualizar estado
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { estado } = req.body;
    try {
        await db.query('UPDATE requests SET status = ? WHERE id = ?', [estado, id]);
        res.json({ mensaje: 'Estado actualizado' });
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar' });
    }
});

module.exports = router;