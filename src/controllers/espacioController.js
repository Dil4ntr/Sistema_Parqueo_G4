const BaseController = require('./baseController');
const espacioService = require('../services/espacioService');

class EspacioController extends BaseController {
  constructor() {
    super(espacioService, 'Espacio');
  }
}

module.exports = new EspacioController();
