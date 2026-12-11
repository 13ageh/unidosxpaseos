const express = require('express');
const cors = require('cors');
require('dotenv').config(); // En local te sirve para leer tu archivo .env

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Importar todas las rutas
const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');
const ticketRoutes = require('./routes/tickets'); // <-- NUEVO
const whatsappRoutes = require('./routes/whatsapp'); // <-- NUEVO

// Montar las rutas
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/tickets', ticketRoutes); // <-- NUEVO
app.use('/api/pagos', require('./routes/pagos'));
app.use('/webhook', whatsappRoutes); // <-- NUEVO

// Ruta de prueba
app.get('/', (req, res) => {
    res.send('API de Unidos por Paseos funcionando correctamente 🚀');
});

// Arrancar el servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor backend corriendo en http://localhost:${PORT}`);
});