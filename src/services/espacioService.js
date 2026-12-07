const BaseService = require('./baseService');
const { Espacio, EntradaSalida } = require('../models');
const { ErrorApp } = require('../utils/errorApp');

class EspacioService extends BaseService {
  constructor() {
    super(Espacio);
  }

  // El estado y el vehículo del espacio los controla el flujo de entrada y salida, no el cliente
  async prepararCreacion(datos) {
    const { estado, idVehiculo, ...resto } = datos;
    return { ...resto, estado: 'Disponible', idVehiculo: null };
  }

  async prepararActualizacion(datos, doc) {
    const { estado, idVehiculo, ...resto } = datos;
    if (resto.tipo && resto.tipo !== doc.tipo && doc.estado === 'Ocupado') {
      throw new ErrorApp(409, 'No se puede cambiar el tipo de un espacio ocupado');
    }
    return resto;
  }

  async validarEliminacion(doc) {
    if (doc.estado === 'Ocupado') {
      throw new ErrorApp(409, 'No se puede eliminar un espacio ocupado');
    }
    if (await EntradaSalida.exists({ idEspacio: doc._id })) {
      throw new ErrorApp(409, 'No se puede eliminar: el espacio tiene historial de tickets');
    }
  }
}

module.exports = new EspacioService();
