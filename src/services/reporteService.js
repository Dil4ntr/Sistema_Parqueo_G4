// Reportes del parqueo. Todos usan el framework de agregación de MongoDB:
// $match, $group, $lookup, $unwind, $project, $sort, $limit, $facet y operadores de fecha.
const { Vehiculo, Espacio, EntradaSalida, Pago } = require('../models');
const { ErrorApp } = require('../utils/errorApp');
const { PERMISOS } = require('../utils/constantes');
const fechas = require('../utils/fechas');

const FORMATOS = { dia: '%Y-%m-%d', mes: '%Y-%m' };
const redondear = (expr, decimales = 2) => ({ $round: [expr, decimales] });
const contarSi = (condicion) => ({ $sum: { $cond: [condicion, 1, 0] } });

class ReporteService {

  // Ocupacion de actual de los espacios, con totales y por tipo de espacio. Lo usamos para el panel de control
  // $facet ejecuta dos agrupaciones sobre los mismos datos en una sola consulta
  async ocupacion() {
    const resumenPor = (idGrupo) => [
      { $group: { _id: idGrupo, total: { $sum: 1 }, ocupados: contarSi({ $eq: ['$estado', 'Ocupado'] }) } },
      {
        $project: {
          _id: 0,
          tipo: '$_id',
          total: 1,
          ocupados: 1,
          disponibles: { $subtract: ['$total', '$ocupados'] },
          porcentajeOcupacion: redondear({ $multiply: [{ $divide: ['$ocupados', '$total'] }, 100] }, 1)
        }
      }
    ];
    const [r] = await Espacio.aggregate([
      { $facet: { general: resumenPor(null), porTipo: [...resumenPor('$tipo'), { $sort: { tipo: 1 } }] } }
    ]);
    const general = r.general[0] || { total: 0, ocupados: 0, disponibles: 0, porcentajeOcupacion: 0 };
    delete general.tipo;
    return { ...general, porTipo: r.porTipo };
  }

  // ---------- Ingresos ----------
  filtroPagos(desde, hasta) {
    const match = { estado: 'Pagado' };
    const r = fechas.rango(desde, hasta);
    if (r) match.fechaPago = r;
    return match;
  }

  async totalIngresos(match) {
    const [r] = await Pago.aggregate([
      { $match: match },
      { $group: { _id: null, pagos: { $sum: 1 }, total: { $sum: '$monto' } } }
    ]);
    return { pagos: r ? r.pagos : 0, total: r ? r.total : 0 };
  }

  // Ingresos agrupados por día o por mes (en hora de Costa Rica)
  async ingresos({ desde, hasta, agrupar = 'dia' }) {
    const formato = FORMATOS[agrupar];
    if (!formato) throw new ErrorApp(400, 'El parámetro agrupar debe ser "dia" o "mes"');

    const periodos = await Pago.aggregate([
      { $match: this.filtroPagos(desde, hasta) },
      {
        $group: {
          _id: { $dateToString: { format: formato, date: '$fechaPago', timezone: fechas.TZ } },
          pagos: { $sum: 1 },
          total: { $sum: '$monto' },
          promedio: { $avg: '$monto' }
        }
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, periodo: '$_id', pagos: 1, total: 1, promedio: redondear('$promedio') } }
    ]);

    const totalPagos = periodos.reduce((s, p) => s + p.pagos, 0);
    const totalIngresos = periodos.reduce((s, p) => s + p.total, 0);
    return { agrupar, desde: desde || null, hasta: hasta || null, periodos, totalPagos, totalIngresos };
  }

  // Ingresos por método de pago
  async ingresosPorMetodo({ desde, hasta }) {
    const metodos = await Pago.aggregate([
      { $match: this.filtroPagos(desde, hasta) },
      { $group: { _id: '$metodoPago', pagos: { $sum: 1 }, total: { $sum: '$monto' } } },
      { $sort: { total: -1, _id: 1 } },
      { $project: { _id: 0, metodoPago: '$_id', pagos: 1, total: 1 } }
    ]);
    const totalIngresos = metodos.reduce((s, m) => s + m.total, 0);
    metodos.forEach((m) => {
      m.porcentaje = totalIngresos ? Math.round((m.total / totalIngresos) * 1000) / 10 : 0;
    });
    return { desde: desde || null, hasta: hasta || null, metodos, totalIngresos };
  }

  // ---------- Rendimiento por tipo de vehículo ----------
  // Une tickets con vehículos y pagos ($lookup) para ver cuánto se usa y se recauda por tipo
  async porTipo({ desde, hasta }) {
    const match = {};
    const r = fechas.rango(desde, hasta);
    if (r) match.fechaEntrada = r;

    const tipos = await EntradaSalida.aggregate([
      { $match: match },
      { $lookup: { from: Vehiculo.collection.name, localField: 'idVehiculo', foreignField: '_id', as: 'vehiculo' } },
      { $unwind: '$vehiculo' },
      { $lookup: { from: Pago.collection.name, localField: '_id', foreignField: 'idEntradaSalida', as: 'pago' } },
      { $unwind: { path: '$pago', preserveNullAndEmptyArrays: true } },
      // Milisegundos de permanencia; en tickets activos fechaSalida es null y el resultado también
      { $addFields: { permanenciaMs: { $subtract: ['$fechaSalida', '$fechaEntrada'] } } },
      {
        $group: {
          _id: '$vehiculo.tipo',
          tickets: { $sum: 1 },
          activos: contarSi({ $eq: ['$estado', 'Activo'] }),
          finalizados: contarSi({ $eq: ['$estado', 'Finalizado'] }),
          ingresos: { $sum: { $cond: [{ $eq: ['$pago.estado', 'Pagado'] }, '$pago.monto', 0] } },
          permanenciaPromedioMs: { $avg: '$permanenciaMs' } // $avg ignora los null
        }
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          tipo: '$_id',
          tickets: 1,
          activos: 1,
          finalizados: 1,
          ingresos: 1,
          permanenciaPromedioHoras: {
            $cond: [{ $eq: ['$permanenciaPromedioMs', null] }, null, redondear({ $divide: ['$permanenciaPromedioMs', 3600000] })]
          }
        }
      }
    ]);
    return { desde: desde || null, hasta: hasta || null, tipos };
  }

  // ---------- Vehículos más frecuentes ----------
  async vehiculosFrecuentes({ desde, hasta, limite }) {
    let top = 5;
    if (limite !== undefined) {
      top = Number(limite);
      if (!Number.isInteger(top) || top < 1 || top > 50) throw new ErrorApp(400, 'El límite debe ser un entero entre 1 y 50');
    }
    const match = {};
    const r = fechas.rango(desde, hasta);
    if (r) match.fechaEntrada = r;

    const vehiculos = await EntradaSalida.aggregate([
      { $match: match },
      { $group: { _id: '$idVehiculo', visitas: { $sum: 1 }, ultimaVisita: { $max: '$fechaEntrada' } } },
      { $sort: { visitas: -1, ultimaVisita: -1, _id: 1 } },
      { $limit: top },
      { $lookup: { from: Vehiculo.collection.name, localField: '_id', foreignField: '_id', as: 'vehiculo' } },
      { $unwind: '$vehiculo' },
      {
        $project: {
          _id: 0,
          idVehiculo: '$_id',
          placa: '$vehiculo.placa',
          propietario: '$vehiculo.propietario',
          tipo: '$vehiculo.tipo',
          visitas: 1,
          ultimaVisita: 1
        }
      }
    ]);
    return { desde: desde || null, hasta: hasta || null, limite: top, vehiculos };
  }

  // ---------- Resumen para el panel ----------
  // Los ingresos solo se incluyen para Administrador y Supervisor
  async resumen(actor) {
    const hoy = fechas.hoy();
    const { inicio, siguiente } = fechas.limitesDelMes(hoy);
    const resultado = {
      fecha: hoy,
      ocupacion: await this.ocupacion(),
      ticketsActivos: await EntradaSalida.countDocuments({ estado: 'Activo' })
    };
    if (PERMISOS.GESTION.includes(actor.rol)) {
      resultado.ingresosHoy = await this.totalIngresos(this.filtroPagos(hoy, hoy));
      resultado.ingresosMes = await this.totalIngresos(this.filtroPagos(inicio, fechas.sumarDias(siguiente, -1)));
    }
    return resultado;
  }
}

module.exports = new ReporteService();
