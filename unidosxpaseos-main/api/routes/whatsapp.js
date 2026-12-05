const express = require('express');
const router = express.Router();
const db = require('../config/db'); 

const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'un_token_secreto_inventado';

// 1. Verificación del Webhook (Meta hace un GET al configurar)
router.get('/', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode && token) {
        if (mode === 'subscribe' && token === VERIFY_TOKEN) {
            console.log('✅ Webhook verificado por Meta');
            return res.status(200).send(challenge);
        } else {
            return res.sendStatus(403);
        }
    }
});

// 2. Recepción de mensajes (Meta hace un POST cuando alguien escribe al bot)
router.post('/', async (req, res) => {
    const body = req.body;

    // Verificar que sea un evento de WhatsApp
    if (body.object === 'whatsapp_business_account') {
        // Aquí puedes procesar el mensaje
        const entry = body.entry?.[0];
        const changes = entry?.changes?.[0];
        const value = changes?.value;
        const message = value?.messages?.[0];
        
        if (message) {
            const telefono = message.from;
            const texto = message.text?.body;
            
            console.log(`📩 Mensaje de ${telefono}: ${texto}`);

            // Lógica del Bot: Si el vecino escribe algo, creamos un ticket automáticamente
            try {
                const query = 'INSERT INTO tickets (asunto, descripcion, telefono, origen) VALUES (?, ?, ?, "whatsapp")';
                await db.query(query, ['Reporte vía WhatsApp', texto, telefono]);
                console.log('✅ Ticket creado automáticamente desde WhatsApp');
                
                // NOTA: Para responderle al usuario, aquí deberías llamar a la API de Meta 
                // (enviar mensaje de vuelta). Eso lo haremos en un siguiente paso.
                
            } catch (error) {
                console.error('Error al guardar ticket de WhatsApp:', error);
            }
        }
        
        // Siempre debes responder 200 a Meta para que no reintente enviar el mensaje
        return res.sendStatus(200); 
    }

    res.sendStatus(404);
});

module.exports = router;