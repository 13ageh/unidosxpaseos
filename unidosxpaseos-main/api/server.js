const express = require('express');
const cors = require('cors');

// ELIMINA O COMENTA ESTA LÍNEA EN PRODUCCIÓN
// require('dotenv').config(); 

const app = express();

app.use(cors());
app.use(express.json());

// Importar rutas
const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');
const ticketRoutes = require('./routes/tickets');
const whatsappRoutes = require('./routes/whatsapp');

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/webhook', whatsappRoutes);

// Ruta de prueba
app.get('/', (req, res) => {
    res.send('API de Unidos por Paseos funcionando correctamente 🚀');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor backend corriendo en http://localhost:${PORT}`);
});