const express = require('express');
const pool = require('../config/db');
const permitir = require('../middleware/auth');
const router = express.Router();
const admin = permitir('staff_admin', 'super_admin');

router.get('/', async (req, res) => {
    try {
        const [events] = await pool.query("SELECT *, DATE_FORMAT(payment_deadline, '%Y-%m-%d') AS payment_deadline FROM events ORDER BY created_at DESC");
        res.json(events);
    } catch (error) { res.status(500).json({ error: 'Error al obtener eventos' }); }
});

router.post('/', admin, async (req, res) => {
    const { id, title, tag, dateDay, dateMonth, location, time, desc, image, featured, fee, paymentDeadline } = req.body;
    try {
        await pool.query(
            'INSERT INTO events (id, title, tag, dateDay, dateMonth, location, time, description, image_url, is_featured, fee, payment_deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [id, title, tag, dateDay, dateMonth, location, time, desc, image, featured, fee || null, paymentDeadline || null]
        );
        res.status(201).json({ message: 'Evento creado' });
    } catch (error) { res.status(500).json({ error: 'Error al crear evento' }); }
});

router.put('/:id', admin, async (req, res) => {
    const { id } = req.params;
    const { title, tag, dateDay, dateMonth, location, time, desc, image, featured, fee, paymentDeadline } = req.body;
    try {
        await pool.query(
            'UPDATE events SET title = ?, tag = ?, dateDay = ?, dateMonth = ?, location = ?, time = ?, description = ?, image_url = ?, is_featured = ?, fee = ?, payment_deadline = ? WHERE id = ?',
            [title, tag, dateDay, dateMonth, location, time, desc, image, featured, fee || null, paymentDeadline || null, id]
        );
        res.json({ message: 'Evento actualizado' });
    } catch (error) { res.status(500).json({ error: 'Error al actualizar evento' }); }
});

router.delete('/:id', admin, async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM events WHERE id = ?', [id]);
        res.json({ message: 'Evento eliminado' });
    } catch (error) { res.status(500).json({ error: 'Error al eliminar evento' }); }
});

module.exports = router;