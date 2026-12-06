// src/models/Tarifa.js
const mongoose = require('mongoose');
const { TIPOS_VEHICULO } = require('../utils/constantes');

const TarifaSchema = new mongoose.Schema({
  _id: { type: Number, required: true },
  tipo: {
    type: String,
    required: [true, 'El tipo de vehículo es obligatorio'],
    enum: { values: TIPOS_VEHICULO, message: `{VALUE} no es un tipo válido. Use: ${TIPOS_VEHICULO.join(', ')}` },
    unique: true
  },
  precioHora: {
    type: Number,
    required: [true, 'El precio por hora es obligatorio'],
    min: [0, 'El precio por hora no puede ser negativo']
  }
}, { collection: 'Tarifas', versionKey: false });

module.exports = mongoose.model('Tarifa', TarifaSchema);
