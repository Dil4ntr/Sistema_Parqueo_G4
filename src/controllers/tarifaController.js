const BaseController = require('./baseController');
const tarifaService = require('../services/tarifaService');

class TarifaController extends BaseController {
  constructor() {
    super(tarifaService, 'Tarifa');
  }
}

module.exports = new TarifaController();
