const express = require('express');
const router = express.Router();
const db = require('../config/db');

const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'un_token_secreto_123';

router.get('/', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    if (mode && token) {
        if (mode === 'subscribe' && token === VERIFY_TOKEN) {
            return res.status(200).send(challenge);
        } else {
            return res.sendStatus(403);
        }
    }
});

router.post('/', async (req, res) => {
    // Lógica básica para no romper el servidor
    res.sendStatus(200);
});

module.exports = router;