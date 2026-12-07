const BaseService = require('./baseService');
const { Usuario } = require('../models');
const { hashClave } = require('../utils/clave');
const { ErrorApp } = require('../utils/errorApp');

class UsuarioService extends BaseService {
  constructor() {
    super(Usuario);
  }

  validarClave(clave) {
    if (typeof clave !== 'string' || clave.length < 6) {
      throw new ErrorApp(400, 'La clave debe tener al menos 6 caracteres');
    }
  }

  async prepararCreacion(datos) {
    if (!datos.usuario) throw new ErrorApp(400, 'El nombre de usuario es obligatorio');
    this.validarClave(datos.clave);
    return { ...datos, clave: hashClave(datos.clave) };
  }

  async prepararActualizacion(datos) {
    if (datos.clave !== undefined) {
      this.validarClave(datos.clave);
      datos.clave = hashClave(datos.clave);
    }
    return datos;
  }

  async validarEliminacion(doc, actor) {
    if (actor && actor._id === doc._id) {
      throw new ErrorApp(409, 'No puede eliminar su propio usuario');
    }
  }
}

module.exports = new UsuarioService();
