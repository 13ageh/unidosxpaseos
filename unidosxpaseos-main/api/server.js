const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Middlewares
app.use(cors());
app.use(express.json()); // Importante: Meta enviará JSON en el webhook

// Importar rutas
const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');
const ticketRoutes = require('./routes/tickets'); // NUEVA: Rutas de tickets
const whatsappRoutes = require('./routes/whatsapp'); // NUEVA: Webhook de WhatsApp

const app = express();



// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/tickets', ticketRoutes); // NUEVA
app.use('/webhook', whatsappRoutes); // NUEVA: Meta requiere que la ruta sea accesible

// Ruta de prueba
app.get('/', (req, res) => {
    res.send('API de Unidos por Paseos funcionando correctamente 🚀');
});

// Arrancar el servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor backend corriendo en http://localhost:${PORT}`);
});