const BaseService = require('./baseService');
const { Vehiculo, EntradaSalida } = require('../models');
const { ErrorApp } = require('../utils/errorApp');

class VehiculoService extends BaseService {
  constructor() {
    super(Vehiculo);
  }

  async prepararActualizacion(datos, doc) {
    // El tipo debe coincidir con el espacio asignado, así que no cambia mientras el carro está adentro
    if (datos.tipo && datos.tipo !== doc.tipo && await EntradaSalida.exists({ idVehiculo: doc._id, estado: 'Activo' })) {
      throw new ErrorApp(409, 'No se puede cambiar el tipo mientras el vehículo está dentro del parqueo');
    }
    return datos;
  }

  async validarEliminacion(doc) {
    if (await EntradaSalida.exists({ idVehiculo: doc._id })) {
      throw new ErrorApp(409, 'No se puede eliminar: el vehículo tiene historial de entradas y salidas');
    }
  }
}

module.exports = new VehiculoService();
