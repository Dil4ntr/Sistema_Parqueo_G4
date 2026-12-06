// src/models/Pago.js
const mongoose = require('mongoose');
const { METODOS_PAGO, ESTADOS_PAGO } = require('../utils/constantes');

// Estos campos solo son obligatorios cuando el pago ya fue realizado
const estaPagado = function () { return this.estado === 'Pagado'; };

const PagoSchema = new mongoose.Schema({
  _id: { type: Number, required: true },
  idEntradaSalida: { type: Number, required: [true, 'El ticket es obligatorio'] },
  idVehiculo: { type: Number, required: [true, 'El vehículo es obligatorio'] },
  monto: {
    type: Number,
    default: null,
    min: [0, 'El monto no puede ser negativo'],
    required: [estaPagado, 'Un pago realizado debe tener monto']
  },
  metodoPago: {
    type: String,
    default: null,
    // null se permite porque los pagos pendientes aún no tienen método
    enum: { values: [...METODOS_PAGO, null], message: `{VALUE} no es un método válido. Use: ${METODOS_PAGO.join(', ')}` },
    required: [estaPagado, 'Un pago realizado debe tener método de pago']
  },
  estado: {
    type: String,
    default: 'Pendiente',
    enum: { values: ESTADOS_PAGO, message: `{VALUE} no es un estado válido. Use: ${ESTADOS_PAGO.join(', ')}` }
  },
  fechaPago: {
    type: Date,
    default: null,
    required: [estaPagado, 'Un pago realizado debe tener fecha de pago']
  }
}, { collection: 'Pagos', versionKey: false });

// Un ticket tiene un solo pago
PagoSchema.index({ idEntradaSalida: 1 }, { unique: true });
// Reportes de ingresos por estado y fecha
PagoSchema.index({ estado: 1, fechaPago: -1 });
PagoSchema.index({ idVehiculo: 1 });

module.exports = mongoose.model('Pago', PagoSchema);
