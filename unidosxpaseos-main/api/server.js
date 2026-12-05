const express = require('express');
const cors = require('cors');
require('dotenv').config();

// 1. PRIMERO creamos la aplicación
const app = express();

// 2. DESPUÉS configuramos los middlewares
app.use(cors());
app.use(express.json()); // Importante: Meta enviará JSON en el webhook

// 3. Importar rutas (pueden ir aquí o arriba, no afecta)
const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');
const ticketRoutes = require('./routes/tickets');
const whatsappRoutes = require('./routes/whatsapp');

// 4. Montar las rutas
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/webhook', whatsappRoutes);

// Ruta de prueba
app.get('/', (req, res) => {
    res.send('API de Unidos por Paseos funcionando correctamente 🚀');
});

// Arrancar el servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor backend corriendo en http://localhost:${PORT}`);
});