const service = require('../services/entradaSalidaService');
const { ErrorApp } = require('../utils/errorApp');

class EntradaSalidaController {
  listar = async (req, res) => {
    res.json(await service.listar(req.query));
  };

  obtener = async (req, res) => {
    const ticket = await service.obtener(req.params.id);
    if (!ticket) throw new ErrorApp(404, 'Ticket no encontrado');
    res.json(ticket);
  };

  cobro = async (req, res) => {
    const { fechaSalida } = req.query;
    if (fechaSalida !== undefined && typeof fechaSalida !== 'string') {
      throw new ErrorApp(400, 'El parámetro fechaSalida solo puede indicarse una vez');
    }
    res.json(await service.calcularCobro(req.params.placa, fechaSalida, req.usuario));
  };

  entrada = async (req, res) => {
    const { placa, idEspacio } = req.body || {};
    const ticket = await service.registrarEntrada({ placa, idEspacio });
    res.status(201).json({ mensaje: 'Entrada registrada', ticket });
  };

  salida = async (req, res) => {
    const { placa, metodoPago, fechaSalida } = req.body || {};
    res.json(await service.registrarSalida({ placa, metodoPago, fechaSalida }, req.usuario));
  };

  anular = async (req, res) => {
    const ticket = await service.anular(req.params.id);
    if (!ticket) throw new ErrorApp(404, 'Ticket no encontrado');
    res.json({ mensaje: 'Ticket anulado y espacio liberado', anulado: ticket });
  };
}

module.exports = new EntradaSalidaController();
