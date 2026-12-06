// src/models/Vehiculo.js
const mongoose = require('mongoose');
const { TIPOS_VEHICULO } = require('../utils/constantes');

// Quita guiones y espacios y pasa a mayúsculas: "abc-123" -> "ABC123"
const limpiarPlaca = (v) => (typeof v === 'string' ? v.replace(/[-\s]/g, '').toUpperCase() : v);

const VehiculoSchema = new mongoose.Schema({
  // _id numérico: coincide con los documentos que ya existen en la base
  _id: { type: Number, required: true },
  placa: {
    type: String,
    required: [true, 'La placa es obligatoria'],
    trim: true,
    set: limpiarPlaca,
    match: [/^[A-Z0-9]{5,8}$/, 'La placa debe tener entre 5 y 8 letras o números'],
    unique: true
  },
  marca: { type: String, required: [true, 'La marca es obligatoria'], trim: true },
  modelo: { type: String, required: [true, 'El modelo es obligatorio'], trim: true },
  color: { type: String, required: [true, 'El color es obligatorio'], trim: true },
  tipo: {
    type: String,
    required: [true, 'El tipo de vehículo es obligatorio'],
    enum: { values: TIPOS_VEHICULO, message: `{VALUE} no es un tipo válido. Use: ${TIPOS_VEHICULO.join(', ')}` }
  },
  propietario: {
    type: String,
    required: [true, 'El propietario es obligatorio'],
    trim: true,
    match: [/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+$/, 'El propietario solo puede contener letras y espacios']
  }
}, { collection: 'Vehiculos', versionKey: false });

module.exports = mongoose.model('Vehiculo', VehiculoSchema);
