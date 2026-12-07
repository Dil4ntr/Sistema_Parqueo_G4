const BaseController = require('./baseController');
const vehiculoService = require('../services/vehiculoService');

class VehiculoController extends BaseController {
  constructor() {
    super(vehiculoService, 'Vehículo');
  }
}

module.exports = new VehiculoController();
