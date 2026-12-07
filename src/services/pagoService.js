// Los pagos se crean al registrar la entrada y se completan al registrar la salida.
// Por control contable no se eliminan; solo se puede corregir el método de pago.
const BaseService = require('./baseService');
const { Pago } = require('../models');
const { ErrorApp } = require('../utils/errorApp');

class PagoService extends BaseService {
  constructor() {
    super(Pago);
  }

  async actualizar(id, datos) {
    const doc = await Pago.findById(id);
    if (!doc) return null;
    if (doc.estado !== 'Pagado') {
      throw new ErrorApp(409, 'Solo se puede corregir el método de pagos ya realizados');
    }
    if (datos.metodoPago === undefined) {
      throw new ErrorApp(400, 'Indique el campo metodoPago');
    }
    doc.metodoPago = datos.metodoPago;
    await doc.save();
    return doc;
  }
}

module.exports = new PagoService();
