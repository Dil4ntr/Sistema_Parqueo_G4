// src/app.js
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const conectarDB = require('./config/db');
const { Vehiculo, Espacio, EntradaSalida, Pago, Usuario, Tarifa } = require('./models');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Verificación de que el servidor y la base responden (se reemplaza en fases siguientes)
app.get('/api/salud', async (req, res) => {
  try {
    const [vehiculos, espacios, entradasSalidas, pagos, usuarios, tarifas] = await Promise.all([
      Vehiculo.countDocuments(), Espacio.countDocuments(), EntradaSalida.countDocuments(),
      Pago.countDocuments(), Usuario.countDocuments(), Tarifa.countDocuments()
    ]);
    res.json({ estado: 'ok', documentos: { vehiculos, espacios, entradasSalidas, pagos, usuarios, tarifas } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;

conectarDB()
  .then(() => app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('No se pudo iniciar:', err.message);
    process.exit(1);
  });
