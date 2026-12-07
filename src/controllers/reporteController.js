const reporteService = require('../services/reporteService');
const { ErrorApp } = require('../utils/errorApp');

// Cada parámetro de la URL debe venir una sola vez y como texto (?desde=2026-10-01)
function parametros(query, permitidos) {
  const limpio = {};
  for (const nombre of permitidos) {
    const valor = query[nombre];
    if (valor === undefined || valor === '') continue;
    if (typeof valor !== 'string') throw new ErrorApp(400, `El parámetro ${nombre} solo puede indicarse una vez`);
    limpio[nombre] = valor.trim();
  }
  return limpio;
}

class ReporteController {
  resumen = async (req, res) => {
    res.json(await reporteService.resumen(req.usuario));
  };

  ocupacion = async (req, res) => {
    res.json(await reporteService.ocupacion());
  };

  ingresos = async (req, res) => {
    res.json(await reporteService.ingresos(parametros(req.query, ['desde', 'hasta', 'agrupar'])));
  };

  ingresosPorMetodo = async (req, res) => {
    res.json(await reporteService.ingresosPorMetodo(parametros(req.query, ['desde', 'hasta'])));
  };

  porTipo = async (req, res) => {
    res.json(await reporteService.porTipo(parametros(req.query, ['desde', 'hasta'])));
  };

  vehiculosFrecuentes = async (req, res) => {
    res.json(await reporteService.vehiculosFrecuentes(parametros(req.query, ['desde', 'hasta', 'limite'])));
  };
}

module.exports = new ReporteController();
