const BaseService = require('./baseService');
const { Tarifa, Vehiculo } = require('../models');
const { ErrorApp } = require('../utils/errorApp');

class TarifaService extends BaseService {
  constructor() {
    super(Tarifa);
  }

  async validarEliminacion(doc) {
    if (await Vehiculo.exists({ tipo: doc.tipo })) {
      throw new ErrorApp(409, `No se puede eliminar: hay vehículos de tipo ${doc.tipo} que necesitan esta tarifa`);
    }
  }
}

module.exports = new TarifaService();
