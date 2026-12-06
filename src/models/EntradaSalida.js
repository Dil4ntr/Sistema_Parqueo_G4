// src/models/EntradaSalida.js  (el "ticket" del parqueo)
const mongoose = require('mongoose');
const { ESTADOS_TICKET } = require('../utils/constantes');

const EntradaSalidaSchema = new mongoose.Schema({
  _id: { type: Number, required: true },
  idVehiculo: { type: Number, required: [true, 'El vehículo es obligatorio'] },
  idEspacio: { type: Number, required: [true, 'El espacio es obligatorio'] },
  fechaEntrada: { type: Date, required: true, default: Date.now },
  fechaSalida: {
    type: Date,
    default: null,
    required: [function () { return this.estado === 'Finalizado'; }, 'Un ticket finalizado debe tener fecha de salida'],
    validate: {
      validator: function (v) { return v === null || v === undefined || v >= this.fechaEntrada; },
      message: 'La fecha de salida no puede ser anterior a la de entrada'
    }
  },
  estado: {
    type: String,
    default: 'Activo',
    enum: { values: ESTADOS_TICKET, message: `{VALUE} no es un estado válido. Use: ${ESTADOS_TICKET.join(', ')}` }
  }
}, { collection: 'EntradasSalidas', versionKey: false });

// Índices únicos PARCIALES: solo aplican a tickets activos.
// La base de datos misma impide asignar un espacio a dos carros
// o tener dos tickets activos para el mismo vehículo.
EntradaSalidaSchema.index(
  { idEspacio: 1 },
  { unique: true, partialFilterExpression: { estado: 'Activo' }, name: 'espacio_con_ticket_activo_unico' }
);
EntradaSalidaSchema.index(
  { idVehiculo: 1 },
  { unique: true, partialFilterExpression: { estado: 'Activo' }, name: 'vehiculo_con_ticket_activo_unico' }
);
// Reportes: ocupación actual e ingresos por fechas
EntradaSalidaSchema.index({ estado: 1, fechaEntrada: -1 });
EntradaSalidaSchema.index({ fechaSalida: -1 });

module.exports = mongoose.model('EntradaSalida', EntradaSalidaSchema);
