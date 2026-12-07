// src/app.js
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const conectarDB = require('./config/db');
const { autenticar } = require('./middleware/auth');
const { rutaNoEncontrada, manejarErrores } = require('./middleware/errores');

const authRoutes = require('./routes/authRoutes');
const vehiculoRoutes = require('./routes/vehiculoRoutes');
const espacioRoutes = require('./routes/espacioRoutes');
const entradaSalidaRoutes = require('./routes/entradaSalidaRoutes');
const pagoRoutes = require('./routes/pagoRoutes');
const tarifaRoutes = require('./routes/tarifaRoutes');
const usuarioRoutes = require('./routes/usuarioRoutes');
const reporteRoutes = require('./routes/reporteRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Bootstrap, iconos y Chart.js se instalan con npm y se sirven desde aquí (la página funciona sin internet)
const modulos = path.join(__dirname, '..', 'node_modules');
app.use('/vendor/bootstrap', express.static(path.join(modulos, 'bootstrap', 'dist')));
app.use('/vendor/bootstrap-icons', express.static(path.join(modulos, 'bootstrap-icons', 'font')));
app.use('/vendor/chart.js', express.static(path.join(modulos, 'chart.js', 'dist')));

// Rutas públicas
app.get('/api/salud', (req, res) => res.json({ estado: 'ok' }));
app.use('/api/auth', authRoutes);

// Todo lo demás exige iniciar sesión
app.use('/api', autenticar);
app.use('/api/vehiculos', vehiculoRoutes);
app.use('/api/espacios', espacioRoutes);
app.use('/api/entradas-salidas', entradaSalidaRoutes);
app.use('/api/pagos', pagoRoutes);
app.use('/api/tarifas', tarifaRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/reportes', reporteRoutes);

// Errores (siempre al final)
app.use('/api', rutaNoEncontrada);
app.use(manejarErrores);

const PORT = process.env.PORT || 3000;

conectarDB()
  .then(() => app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('No se pudo iniciar:', err.message);
    process.exit(1);
  });
