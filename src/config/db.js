// src/config/db.js
// Módulo dedicado exclusivamente a la conexión con MongoDB.
const mongoose = require('mongoose');

async function conectarDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('Falta la variable MONGO_URI en el archivo .env');
  }
  await mongoose.connect(uri);
  console.log(`MongoDB conectado: base "${mongoose.connection.name}"`);
}

module.exports = conectarDB;
