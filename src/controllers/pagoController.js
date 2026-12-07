const BaseController = require('./baseController');
const pagoService = require('../services/pagoService');

class PagoController extends BaseController {
  constructor() {
    super(pagoService, 'Pago');
  }
}

module.exports = new PagoController();
