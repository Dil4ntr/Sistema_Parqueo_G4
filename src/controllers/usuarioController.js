const BaseController = require('./baseController');
const usuarioService = require('../services/usuarioService');

class UsuarioController extends BaseController {
  constructor() {
    super(usuarioService, 'Usuario');
  }
}

module.exports = new UsuarioController();
