// src/models/Espacio.js
const mongoose = require('mongoose');
const { TIPOS_VEHICULO, ESTADOS_ESPACIO } = require('../utils/constantes');

const EspacioSchema = new mongoose.Schema({
  _id: { type: Number, required: true },
  numero: {
    type: String,
    required: [true, 'El número de espacio es obligatorio'],
    trim: true,
    uppercase: true,
    match: [/^[A-Z][0-9]{2}$/, 'El número debe tener una letra y dos dígitos (ej. A01)'],
    unique: true
  },
  tipo: {
    type: String,
    required: [true, 'El tipo de espacio es obligatorio'],
    enum: { values: TIPOS_VEHICULO, message: `{VALUE} no es un tipo válido. Use: ${TIPOS_VEHICULO.join(', ')}` }
  },
  estado: {
    type: String,
    default: 'Disponible',
    enum: { values: ESTADOS_ESPACIO, message: `{VALUE} no es un estado válido. Use: ${ESTADOS_ESPACIO.join(', ')}` }
  },
  idVehiculo: {
    type: Number,
    default: null,
    // Coherencia: ocupado => tiene vehículo; disponible => no tiene vehículo
    validate: {
      validator: function (v) {
        const tiene = v !== null && v !== undefined;
        return this.estado === 'Ocupado' ? tiene : !tiene;
      },
      message: 'Un espacio ocupado debe tener vehículo y uno disponible no'
    }
  }
}, { collection: 'Espacios', versionKey: false });

// Consulta de disponibilidad por estado y tipo
EspacioSchema.index({ estado: 1, tipo: 1 });

module.exports = mongoose.model('Espacio', EspacioSchema);
